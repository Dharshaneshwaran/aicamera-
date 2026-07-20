from __future__ import annotations

import enum
from datetime import datetime

from sqlalchemy import DateTime, Enum, Float, ForeignKey, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.session import Base


class BehaviorType(str, enum.Enum):
    NORMAL = "normal"
    RUNNING = "running"
    LOITERING = "loitering"
    FALLING = "falling"
    AGGRESSIVE_MOVEMENT = "aggressive_movement"
    CROWDING = "crowding"
    SUDDEN_COLLAPSE = "sudden_collapse"
    ABNORMAL_WALKING = "abnormal_walking"


class BehaviorRiskLevel(str, enum.Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class BehaviorEvent(Base):
    """AI-agnostic behavior observation produced by a future vision adapter."""

    __tablename__ = "behavior_events"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    camera_id: Mapped[int] = mapped_column(
        ForeignKey("cameras.id", ondelete="CASCADE"), nullable=False, index=True
    )
    camera = relationship("Camera", lazy="selectin")
    tracking_id: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    behavior: Mapped[BehaviorType] = mapped_column(Enum(BehaviorType), nullable=False, index=True)
    confidence: Mapped[float] = mapped_column(Float, nullable=False)
    risk_level: Mapped[BehaviorRiskLevel] = mapped_column(
        Enum(BehaviorRiskLevel), default=BehaviorRiskLevel.LOW, nullable=False, index=True
    )
    alert_message: Mapped[str | None] = mapped_column(String(255), nullable=True)
    walking_speed: Mapped[float | None] = mapped_column(Float, nullable=True)
    body_sway: Mapped[float | None] = mapped_column(Float, nullable=True)
    balance_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    step_length: Mapped[float | None] = mapped_column(Float, nullable=True)
    arm_swing: Mapped[float | None] = mapped_column(Float, nullable=True)
    movement_stability: Mapped[float | None] = mapped_column(Float, nullable=True)
    fall_probability: Mapped[float | None] = mapped_column(Float, nullable=True)
    sitting_time_seconds: Mapped[float | None] = mapped_column(Float, nullable=True)
    standing_time_seconds: Mapped[float | None] = mapped_column(Float, nullable=True)
    running_probability: Mapped[float | None] = mapped_column(Float, nullable=True)
    crowd_density: Mapped[float | None] = mapped_column(Float, nullable=True)
    bbox_x1: Mapped[float | None] = mapped_column(Float, nullable=True)
    bbox_y1: Mapped[float | None] = mapped_column(Float, nullable=True)
    bbox_x2: Mapped[float | None] = mapped_column(Float, nullable=True)
    bbox_y2: Mapped[float | None] = mapped_column(Float, nullable=True)
    processing_time_ms: Mapped[float | None] = mapped_column(Float, nullable=True)
    detected_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False, index=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
