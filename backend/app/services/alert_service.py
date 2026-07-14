from __future__ import annotations

import math
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundException
from app.models.alert import Alert, AlertStatus
from app.models.user import User
from app.schemas.alert import AlertCreate, AlertResolve


class AlertService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create(self, request: AlertCreate) -> Alert:
        alert = Alert(
            alert_type=request.alert_type,
            severity=request.severity,
            message=request.message,
            student_id=request.student_id,
            camera_id=request.camera_id,
            confidence=request.confidence,
            screenshot_url=request.screenshot_url,
            detection_log_id=request.detection_log_id,
        )
        self.db.add(alert)
        await self.db.flush()
        return alert

    async def get_by_id(self, alert_id: int) -> Alert:
        result = await self.db.execute(
            select(Alert).where(Alert.id == alert_id)
        )
        alert = result.scalar_one_or_none()
        if not alert:
            raise NotFoundException("Alert", alert_id)
        return alert

    async def resolve(
        self, alert_id: int, user: User, request: AlertResolve
    ) -> Alert:
        alert = await self.get_by_id(alert_id)
        alert.status = AlertStatus.RESOLVED
        alert.resolved_by = user.id
        alert.resolved_notes = request.resolved_notes or request.resolution
        alert.resolved_at = datetime.now(timezone.utc)
        await self.db.flush()
        return alert

    async def acknowledge(self, alert_id: int) -> Alert:
        alert = await self.get_by_id(alert_id)
        if alert.status == AlertStatus.NEW:
            alert.status = AlertStatus.ACKNOWLEDGED
            await self.db.flush()
        return alert

    async def dismiss(self, alert_id: int) -> Alert:
        alert = await self.get_by_id(alert_id)
        alert.status = AlertStatus.DISMISSED
        await self.db.flush()
        return alert

    async def get_all(
        self,
        page: int = 1,
        page_size: int = 20,
        status: Optional[AlertStatus] = None,
        severity: Optional[str] = None,
        alert_type: Optional[str] = None,
        student_id: Optional[int] = None,
    ) -> tuple[list[Alert], int]:
        query = select(Alert).order_by(Alert.created_at.desc())

        if status:
            query = query.where(Alert.status == status)
        if severity:
            query = query.where(Alert.severity == severity)
        if alert_type:
            query = query.where(Alert.alert_type == alert_type)
        if student_id:
            query = query.where(Alert.student_id == student_id)

        total_query = select(func.count()).select_from(query.subquery())
        total = (await self.db.execute(total_query)).scalar() or 0

        offset = (page - 1) * page_size
        result = await self.db.execute(query.offset(offset).limit(page_size))
        alerts = list(result.scalars().all())

        total_pages = math.ceil(total / page_size) if total > 0 else 1

        return alerts, total, page, page_size, total_pages

    async def get_unresolved(self) -> list[Alert]:
        result = await self.db.execute(
            select(Alert)
            .where(
                Alert.status.in_([AlertStatus.NEW, AlertStatus.ACKNOWLEDGED])
            )
            .order_by(Alert.created_at.desc())
        )
        return list(result.scalars().all())

    async def get_recent_alerts(
        self, limit: int = 10
    ) -> list[Alert]:
        result = await self.db.execute(
            select(Alert).order_by(Alert.created_at.desc()).limit(limit)
        )
        return list(result.scalars().all())
