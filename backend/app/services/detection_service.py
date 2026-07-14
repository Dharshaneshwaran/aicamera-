from __future__ import annotations

import json
import math
from datetime import datetime, timedelta, timezone
from typing import Optional

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundException
from app.models.detection import DetectionLog


class DetectionService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create(
        self,
        camera_id: int,
        person_count: int = 0,
        detection_boxes: Optional[str] = None,
        detection_confidences: Optional[str] = None,
        pose_landmarks: Optional[str] = None,
        pose_world_landmarks: Optional[str] = None,
        walking_speed: Optional[float] = None,
        body_sway: Optional[float] = None,
        arm_swing: Optional[float] = None,
        step_length: Optional[float] = None,
        balance_score: Optional[float] = None,
        movement_stability: Optional[float] = None,
        risk_score: Optional[float] = None,
        risk_level: Optional[str] = None,
        risk_factors: Optional[str] = None,
        frame_width: Optional[int] = None,
        frame_height: Optional[int] = None,
        fps: Optional[float] = None,
        processing_time_ms: Optional[float] = None,
        screenshot_url: Optional[str] = None,
        student_id: Optional[int] = None,
    ) -> DetectionLog:
        log = DetectionLog(
            camera_id=camera_id,
            student_id=student_id,
            person_count=person_count,
            detection_boxes=detection_boxes,
            detection_confidences=detection_confidences,
            pose_landmarks=pose_landmarks,
            pose_world_landmarks=pose_world_landmarks,
            walking_speed=walking_speed,
            body_sway=body_sway,
            arm_swing=arm_swing,
            step_length=step_length,
            balance_score=balance_score,
            movement_stability=movement_stability,
            risk_score=risk_score,
            risk_level=risk_level,
            risk_factors=risk_factors,
            frame_width=frame_width,
            frame_height=frame_height,
            fps=fps,
            processing_time_ms=processing_time_ms,
            screenshot_url=screenshot_url,
        )
        self.db.add(log)
        await self.db.flush()
        return log

    async def get_by_id(self, detection_id: int) -> DetectionLog:
        result = await self.db.execute(
            select(DetectionLog).where(DetectionLog.id == detection_id)
        )
        log = result.scalar_one_or_none()
        if not log:
            raise NotFoundException("DetectionLog", detection_id)
        return log

    async def get_all(
        self,
        page: int = 1,
        page_size: int = 20,
        camera_id: Optional[int] = None,
        student_id: Optional[int] = None,
        risk_level: Optional[str] = None,
        from_date: Optional[datetime] = None,
        to_date: Optional[datetime] = None,
    ) -> tuple[list[DetectionLog], int]:
        query = select(DetectionLog).order_by(DetectionLog.detected_at.desc())

        if camera_id:
            query = query.where(DetectionLog.camera_id == camera_id)
        if student_id:
            query = query.where(DetectionLog.student_id == student_id)
        if risk_level:
            query = query.where(DetectionLog.risk_level == risk_level)
        if from_date:
            query = query.where(DetectionLog.detected_at >= from_date)
        if to_date:
            query = query.where(DetectionLog.detected_at <= to_date)

        total_query = select(func.count()).select_from(query.subquery())
        total = (await self.db.execute(total_query)).scalar() or 0

        offset = (page - 1) * page_size
        result = await self.db.execute(query.offset(offset).limit(page_size))
        logs = list(result.scalars().all())

        return logs, total, page, page_size

    async def get_latest_for_camera(
        self, camera_id: int, limit: int = 10
    ) -> list[DetectionLog]:
        result = await self.db.execute(
            select(DetectionLog)
            .where(DetectionLog.camera_id == camera_id)
            .order_by(DetectionLog.detected_at.desc())
            .limit(limit)
        )
        return list(result.scalars().all())

    async def get_detection_stats(
        self,
        hours: int = 24,
    ) -> dict:
        since = datetime.now(timezone.utc) - timedelta(hours=hours)

        result = await self.db.execute(
            select(func.count(DetectionLog.id))
            .where(DetectionLog.detected_at >= since)
        )
        total_detections = result.scalar() or 0

        result = await self.db.execute(
            select(func.avg(DetectionLog.risk_score))
            .where(DetectionLog.detected_at >= since)
        )
        avg_risk = result.scalar() or 0.0

        result = await self.db.execute(
            select(func.count(DetectionLog.id))
            .where(
                DetectionLog.detected_at >= since,
                DetectionLog.risk_score >= 75,
            )
        )
        high_risk = result.scalar() or 0

        result = await self.db.execute(
            select(func.count(DetectionLog.id))
            .where(
                DetectionLog.detected_at >= since,
                DetectionLog.risk_score.between(40, 74),
            )
        )
        medium_risk = result.scalar() or 0

        return {
            "total_detections": total_detections,
            "average_risk_score": round(float(avg_risk), 2),
            "high_risk_count": high_risk,
            "medium_risk_count": medium_risk,
            "low_risk_count": max(
                0, total_detections - high_risk - medium_risk
            ),
            "period_hours": hours,
        }
