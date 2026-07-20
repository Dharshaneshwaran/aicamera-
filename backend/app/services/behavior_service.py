from __future__ import annotations

from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.behavior import BehaviorEvent, BehaviorRiskLevel, BehaviorType
from app.models.camera import Camera
from app.schemas.behavior import BehaviorEventCreate

METRICS = {
    "walking_speed": BehaviorEvent.walking_speed,
    "body_sway": BehaviorEvent.body_sway,
    "balance_score": BehaviorEvent.balance_score,
    "step_length": BehaviorEvent.step_length,
    "arm_swing": BehaviorEvent.arm_swing,
    "movement_stability": BehaviorEvent.movement_stability,
    "fall_detection": BehaviorEvent.fall_probability,
    "sitting_time": BehaviorEvent.sitting_time_seconds,
    "standing_time": BehaviorEvent.standing_time_seconds,
    "running_detection": BehaviorEvent.running_probability,
    "crowd_density": BehaviorEvent.crowd_density,
}


class BehaviorService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create(self, payload: BehaviorEventCreate) -> BehaviorEvent:
        event = BehaviorEvent(**payload.model_dump(exclude_none=True))
        self.db.add(event)
        await self.db.flush()
        await self.db.refresh(event, attribute_names=["camera"])
        return event

    async def list_events(
        self, page: int, page_size: int, camera_id: int | None = None,
        behavior: BehaviorType | None = None, risk_level: BehaviorRiskLevel | None = None,
        since: datetime | None = None,
    ) -> tuple[list[BehaviorEvent], int]:
        query = select(BehaviorEvent).order_by(BehaviorEvent.detected_at.desc())
        if camera_id is not None:
            query = query.where(BehaviorEvent.camera_id == camera_id)
        if behavior is not None:
            query = query.where(BehaviorEvent.behavior == behavior)
        if risk_level is not None:
            query = query.where(BehaviorEvent.risk_level == risk_level)
        if since is not None:
            query = query.where(BehaviorEvent.detected_at >= since)
        total = (await self.db.execute(select(func.count()).select_from(query.subquery()))).scalar() or 0
        rows = await self.db.execute(query.offset((page - 1) * page_size).limit(page_size))
        return list(rows.scalars().all()), total

    async def overview(self, hours: int) -> dict:
        since = datetime.now(timezone.utc) - timedelta(hours=hours)
        condition = BehaviorEvent.detected_at >= since
        total = await self._count(condition)
        active = (await self.db.execute(
            select(func.count(func.distinct(BehaviorEvent.tracking_id))).where(condition)
        )).scalar() or 0
        high = await self._count(condition, BehaviorEvent.risk_level.in_([
            BehaviorRiskLevel.HIGH, BehaviorRiskLevel.CRITICAL
        ]))
        alerts = await self._count(condition, BehaviorEvent.alert_message.is_not(None))
        metrics: dict[str, float | None] = {}
        for name, column in METRICS.items():
            value = (await self.db.execute(select(func.avg(column)).where(condition))).scalar()
            metrics[name] = round(float(value), 2) if value is not None else None
        return {
            "active_tracks": active, "total_events": total, "high_risk_events": high,
            "alerts": alerts, "metrics": metrics,
            "behavior_distribution": await self._distribution(BehaviorEvent.behavior, condition),
            "risk_distribution": await self._distribution(BehaviorEvent.risk_level, condition),
        }

    async def analytics(self, days: int) -> dict:
        since = datetime.now(timezone.utc) - timedelta(days=days)
        condition = BehaviorEvent.detected_at >= since
        events, _ = await self.list_events(1, 10_000, since=since)
        daily: dict[str, int] = {}
        heatmap: dict[tuple[str, int], int] = {}
        for event in events:
            day = event.detected_at.strftime("%a")
            daily[day] = daily.get(day, 0) + 1
            heatmap[(day, event.detected_at.hour)] = heatmap.get((day, event.detected_at.hour), 0) + 1
        cameras = (await self.db.execute(
            select(Camera.name, func.count(BehaviorEvent.id), func.avg(BehaviorEvent.confidence))
            .join(BehaviorEvent, BehaviorEvent.camera_id == Camera.id).where(condition)
            .group_by(Camera.id, Camera.name).order_by(func.count(BehaviorEvent.id).desc())
        )).all()
        return {
            "daily": [{"label": key, "events": value} for key, value in daily.items()],
            "weekly": [{"label": f"Week {index + 1}", "events": 0} for index in range(4)],
            "heatmap": [{"day": day, "hour": hour, "value": value} for (day, hour), value in heatmap.items()],
            "behavior_distribution": await self._distribution(BehaviorEvent.behavior, condition),
            "risk_distribution": await self._distribution(BehaviorEvent.risk_level, condition),
            "camera_statistics": [{"camera": name, "events": count,
                                   "confidence": round(float(confidence or 0), 2)}
                                  for name, count, confidence in cameras],
        }

    async def _count(self, *conditions) -> int:
        return (await self.db.execute(
            select(func.count(BehaviorEvent.id)).where(*conditions)
        )).scalar() or 0

    async def _distribution(self, column, condition) -> list[dict]:
        rows = (await self.db.execute(
            select(column, func.count(BehaviorEvent.id)).where(condition).group_by(column)
        )).all()
        return [{"name": value.value if hasattr(value, "value") else str(value), "value": count}
                for value, count in rows]
