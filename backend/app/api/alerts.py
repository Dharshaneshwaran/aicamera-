from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_current_user, require_teacher
from app.database.session import get_session
from app.models.alert import AlertStatus
from app.models.user import User
from app.schemas.alert import (
    AlertCreate,
    AlertListResponse,
    AlertResolve,
    AlertResponse,
)
from app.schemas.common import MessageResponse
from app.services.alert_service import AlertService

router = APIRouter(prefix="/alerts", tags=["Alerts"])


@router.post(
    "/",
    response_model=AlertResponse,
    status_code=201,
    summary="Create a new alert",
)
async def create_alert(
    request: AlertCreate,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_teacher),
):
    service = AlertService(db)
    alert = await service.create(request)
    return alert


@router.get(
    "/",
    response_model=AlertListResponse,
    summary="Get all alerts with pagination and filters",
)
async def get_alerts(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    status: Optional[AlertStatus] = None,
    severity: Optional[str] = None,
    alert_type: Optional[str] = None,
    student_id: Optional[int] = None,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    service = AlertService(db)
    alerts, total, page, page_size, total_pages = await service.get_all(
        page=page,
        page_size=page_size,
        status=status,
        severity=severity,
        alert_type=alert_type,
        student_id=student_id,
    )
    return AlertListResponse(
        items=alerts,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get(
    "/{alert_id}",
    response_model=AlertResponse,
    summary="Get alert by ID",
)
async def get_alert(
    alert_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    service = AlertService(db)
    alert = await service.get_by_id(alert_id)
    return alert


@router.post(
    "/{alert_id}/acknowledge",
    response_model=AlertResponse,
    summary="Acknowledge alert",
)
async def acknowledge_alert(
    alert_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_teacher),
):
    service = AlertService(db)
    alert = await service.acknowledge(alert_id)
    return alert


@router.post(
    "/{alert_id}/resolve",
    response_model=AlertResponse,
    summary="Resolve alert",
)
async def resolve_alert(
    alert_id: int,
    request: AlertResolve,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_teacher),
):
    service = AlertService(db)
    alert = await service.resolve(alert_id, current_user, request)
    return alert


@router.post(
    "/{alert_id}/dismiss",
    response_model=AlertResponse,
    summary="Dismiss alert",
)
async def dismiss_alert(
    alert_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_teacher),
):
    service = AlertService(db)
    alert = await service.dismiss(alert_id)
    return alert
