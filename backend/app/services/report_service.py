from __future__ import annotations

import json
import math
from datetime import date, datetime, timedelta, timezone
from typing import Optional

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundException
from app.models.detection import DetectionLog
from app.models.report import AIReport
from app.schemas.report import AIReportCreate


class ReportService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create(self, request: AIReportCreate) -> AIReport:
        report = AIReport(
            title=request.title,
            report_type=request.report_type,
            report_date=request.report_date,
            summary=request.summary,
            recommendations=request.recommendations,
            department=request.department,
        )
        self.db.add(report)
        await self.db.flush()
        return report

    async def get_by_id(self, report_id: int) -> AIReport:
        result = await self.db.execute(
            select(AIReport).where(AIReport.id == report_id)
        )
        report = result.scalar_one_or_none()
        if not report:
            raise NotFoundException("AIReport", report_id)
        return report

    async def get_all(
        self,
        page: int = 1,
        page_size: int = 20,
        report_type: Optional[str] = None,
        department: Optional[str] = None,
        from_date: Optional[date] = None,
        to_date: Optional[date] = None,
    ) -> tuple[list[AIReport], int]:
        query = select(AIReport).order_by(AIReport.report_date.desc())

        if report_type:
            query = query.where(AIReport.report_type == report_type)
        if department:
            query = query.where(AIReport.department == department)
        if from_date:
            query = query.where(AIReport.report_date >= from_date)
        if to_date:
            query = query.where(AIReport.report_date <= to_date)

        total_query = select(func.count()).select_from(query.subquery())
        total = (await self.db.execute(total_query)).scalar() or 0

        offset = (page - 1) * page_size
        result = await self.db.execute(query.offset(offset).limit(page_size))
        reports = list(result.scalars().all())

        return reports, total, page, page_size

    async def generate_auto_report(
        self,
        report_date: date,
        generated_by: str = "system",
        department: Optional[str] = None,
    ) -> AIReport:
        since = datetime.combine(report_date, datetime.min.time(), tzinfo=timezone.utc)
        until = since + timedelta(days=1)

        query = select(DetectionLog).where(
            DetectionLog.detected_at >= since,
            DetectionLog.detected_at < until,
        )
        if department:
            pass

        result = await self.db.execute(query)
        logs = list(result.scalars().all())

        total_detections = len(logs)
        if total_detections == 0:
            return await self.create(
                AIReportCreate(
                    title=f"Daily Report - {report_date.isoformat()}",
                    report_type="daily",
                    report_date=report_date,
                    summary="No detections recorded for this period.",
                    department=department,
                )
            )

        risk_scores = [l.risk_score for l in logs if l.risk_score is not None]
        high_risk = sum(1 for s in risk_scores if s >= 75)
        medium_risk = sum(1 for s in risk_scores if 40 <= s < 75)
        low_risk = sum(1 for s in risk_scores if s < 40)

        speeds = [l.walking_speed for l in logs if l.walking_speed is not None]
        sways = [l.body_sway for l in logs if l.body_sway is not None]
        swings = [l.arm_swing for l in logs if l.arm_swing is not None]
        steps = [l.step_length for l in logs if l.step_length is not None]
        balances = [l.balance_score for l in logs if l.balance_score is not None]
        stabilities = [l.movement_stability for l in logs if l.movement_stability is not None]

        report = AIReport(
            title=f"Daily Report - {report_date.isoformat()}",
            report_type="daily",
            report_date=report_date,
            total_detections=total_detections,
            total_alerts=0,
            high_risk_count=high_risk,
            medium_risk_count=medium_risk,
            low_risk_count=low_risk,
            avg_risk_score=sum(risk_scores) / len(risk_scores) if risk_scores else None,
            avg_walking_speed=sum(speeds) / len(speeds) if speeds else None,
            avg_body_sway=sum(sways) / len(sways) if sways else None,
            avg_arm_swing=sum(swings) / len(swings) if swings else None,
            avg_step_length=sum(steps) / len(steps) if steps else None,
            avg_balance_score=sum(balances) / len(balances) if balances else None,
            avg_movement_stability=sum(stabilities) / len(stabilities) if stabilities else None,
            summary=f"Processed {total_detections} detections. "
                    f"High risk: {high_risk}, Medium risk: {medium_risk}, Low risk: {low_risk}.",
            data_json=json.dumps({
                "total_detections": total_detections,
                "high_risk": high_risk,
                "medium_risk": medium_risk,
                "low_risk": low_risk,
                "avg_risk_score": sum(risk_scores) / len(risk_scores) if risk_scores else None,
            }),
            generated_by=generated_by,
            department=department,
        )
        self.db.add(report)
        await self.db.flush()
        return report

    async def archive_report(self, report_id: int) -> AIReport:
        report = await self.get_by_id(report_id)
        report.is_archived = True
        await self.db.flush()
        return report
