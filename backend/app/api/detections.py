from __future__ import annotations

from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_current_user
from app.database.session import get_session
from app.models.user import User
from app.schemas.detection import DetectionLogListResponse, DetectionLogResponse
from app.services.detection_service import DetectionService

router = APIRouter(prefix="/detections", tags=["Detections"])


@router.get(
    "/",
    response_model=DetectionLogListResponse,
    summary="Get detection logs with pagination and filters",
)
async def get_detections(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    camera_id: Optional[int] = None,
    student_id: Optional[int] = None,
    risk_level: Optional[str] = None,
    from_date: Optional[datetime] = None,
    to_date: Optional[datetime] = None,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    service = DetectionService(db)
    logs, total, page, page_size = await service.get_all(
        page=page,
        page_size=page_size,
        camera_id=camera_id,
        student_id=student_id,
        risk_level=risk_level,
        from_date=from_date,
        to_date=to_date,
    )
    return DetectionLogListResponse(
        items=logs,
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get(
    "/{detection_id}",
    response_model=DetectionLogResponse,
    summary="Get detection log by ID",
)
async def get_detection(
    detection_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    service = DetectionService(db)
    log = await service.get_by_id(detection_id)
    return log


@router.get(
    "/stats/summary",
    response_model=dict,
    summary="Get detection statistics",
)
async def get_detection_stats(
    hours: int = Query(24, ge=1, le=168),
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    service = DetectionService(db)
    stats = await service.get_detection_stats(hours=hours)
    return stats
