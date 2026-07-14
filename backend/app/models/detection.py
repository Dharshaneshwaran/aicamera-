from __future__ import annotations

from datetime import datetime

from sqlalchemy import DateTime, Float, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.session import Base


class DetectionLog(Base):
    __tablename__ = "detection_logs"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    camera_id: Mapped[int] = mapped_column(
        ForeignKey("cameras.id", ondelete="CASCADE"), nullable=False
    )
    camera = relationship("Camera", lazy="selectin")

    student_id: Mapped[int | None] = mapped_column(
        ForeignKey("students.id", ondelete="SET NULL"), nullable=True
    )
    student = relationship("Student", back_populates="detection_logs", lazy="selectin")

    # YOLO detection data
    person_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    detection_boxes: Mapped[str | None] = mapped_column(Text, nullable=True)
    detection_confidences: Mapped[str | None] = mapped_column(Text, nullable=True)

    # MediaPipe pose landmarks
    pose_landmarks: Mapped[str | None] = mapped_column(Text, nullable=True)
    pose_world_landmarks: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Feature extraction results
    walking_speed: Mapped[float | None] = mapped_column(Float, nullable=True)
    body_sway: Mapped[float | None] = mapped_column(Float, nullable=True)
    arm_swing: Mapped[float | None] = mapped_column(Float, nullable=True)
    step_length: Mapped[float | None] = mapped_column(Float, nullable=True)
    balance_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    movement_stability: Mapped[float | None] = mapped_column(Float, nullable=True)

    # Risk assessment
    risk_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    risk_level: Mapped[str | None] = mapped_column(String(20), nullable=True)
    risk_factors: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Metadata
    frame_width: Mapped[int | None] = mapped_column(Integer, nullable=True)
    frame_height: Mapped[int | None] = mapped_column(Integer, nullable=True)
    fps: Mapped[float | None] = mapped_column(Float, nullable=True)
    processing_time_ms: Mapped[float | None] = mapped_column(Float, nullable=True)
    screenshot_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    detected_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    alerts = relationship("Alert", lazy="selectin")

    def __repr__(self) -> str:
        return f"<DetectionLog {self.id} - {self.person_count} persons>"
