from __future__ import annotations

from datetime import date, datetime

from sqlalchemy import Date, DateTime, Float, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.database.session import Base


class AIReport(Base):
    __tablename__ = "ai_reports"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    report_type: Mapped[str] = mapped_column(String(50), nullable=False)
    report_date: Mapped[date] = mapped_column(Date, nullable=False)

    # Summary statistics
    total_detections: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_alerts: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    high_risk_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    medium_risk_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    low_risk_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    avg_risk_score: Mapped[float | None] = mapped_column(Float, nullable=True)

    # Behavioral metrics
    avg_walking_speed: Mapped[float | None] = mapped_column(Float, nullable=True)
    avg_body_sway: Mapped[float | None] = mapped_column(Float, nullable=True)
    avg_arm_swing: Mapped[float | None] = mapped_column(Float, nullable=True)
    avg_step_length: Mapped[float | None] = mapped_column(Float, nullable=True)
    avg_balance_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    avg_movement_stability: Mapped[float | None] = mapped_column(Float, nullable=True)

    # Report content
    summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    recommendations: Mapped[str | None] = mapped_column(Text, nullable=True)
    data_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    report_url: Mapped[str | None] = mapped_column(String(500), nullable=True)

    # Metadata
    generated_by: Mapped[str | None] = mapped_column(String(100), nullable=True)
    department: Mapped[str | None] = mapped_column(String(255), nullable=True)
    is_archived: Mapped[bool] = mapped_column(default=False, nullable=False)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    def __repr__(self) -> str:
        return f"<AIReport {self.title} ({self.report_date})>"
