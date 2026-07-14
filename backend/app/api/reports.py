from __future__ import annotations

from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_current_user, require_teacher
from app.database.session import get_session
from app.models.user import User
from app.schemas.common import MessageResponse
from app.schemas.report import (
    AIReportCreate,
    AIReportListResponse,
    AIReportResponse,
)
from app.services.report_service import ReportService

router = APIRouter(prefix="/reports", tags=["Reports"])


@router.post(
    "/",
    response_model=AIReportResponse,
    status_code=201,
    summary="Create a new AI report",
)
async def create_report(
    request: AIReportCreate,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_teacher),
):
    service = ReportService(db)
    report = await service.create(request)
    return report


@router.get(
    "/",
    response_model=AIReportListResponse,
    summary="Get all AI reports",
)
async def get_reports(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    report_type: Optional[str] = None,
    department: Optional[str] = None,
    from_date: Optional[date] = None,
    to_date: Optional[date] = None,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    service = ReportService(db)
    reports, total, page, page_size = await service.get_all(
        page=page,
        page_size=page_size,
        report_type=report_type,
        department=department,
        from_date=from_date,
        to_date=to_date,
    )
    return AIReportListResponse(
        items=reports,
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get(
    "/{report_id}",
    response_model=AIReportResponse,
    summary="Get report by ID",
)
async def get_report(
    report_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    service = ReportService(db)
    report = await service.get_by_id(report_id)
    return report


@router.post(
    "/generate",
    response_model=AIReportResponse,
    summary="Auto-generate daily report from detection data",
)
async def generate_report(
    report_date: date = Query(..., description="Date for the report"),
    department: Optional[str] = None,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_teacher),
):
    service = ReportService(db)
    report = await service.generate_auto_report(
        report_date=report_date,
        generated_by=current_user.full_name,
        department=department,
    )
    return report


@router.post(
    "/{report_id}/archive",
    response_model=AIReportResponse,
    summary="Archive report",
)
async def archive_report(
    report_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_teacher),
):
    service = ReportService(db)
    report = await service.archive_report(report_id)
    return report
