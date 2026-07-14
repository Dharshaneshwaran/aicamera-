from __future__ import annotations

import enum
from datetime import datetime

from sqlalchemy import Boolean, DateTime, Enum, Float, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.database.session import Base


class CameraType(str, enum.Enum):
    RTSP = "rtsp"
    USB = "usb"
    IP = "ip"
    FILE = "file"


class CameraStatus(str, enum.Enum):
    OFFLINE = "offline"
    ONLINE = "online"
    STREAMING = "streaming"
    ERROR = "error"
    DISABLED = "disabled"


class Camera(Base):
    __tablename__ = "cameras"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    location: Mapped[str | None] = mapped_column(String(255), nullable=True)
    camera_type: Mapped[CameraType] = mapped_column(
        Enum(CameraType), default=CameraType.RTSP, nullable=False
    )
    rtsp_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    usb_device_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    status: Mapped[CameraStatus] = mapped_column(
        Enum(CameraStatus), default=CameraStatus.OFFLINE, nullable=False
    )
    is_active: Mapped[bool] = mapped_column(default=True, nullable=False)
    fps: Mapped[float | None] = mapped_column(Float, default=30.0, nullable=True)
    resolution_width: Mapped[int | None] = mapped_column(Integer, default=1920, nullable=True)
    resolution_height: Mapped[int | None] = mapped_column(Integer, default=1080, nullable=True)
    stream_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    last_online: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    def __repr__(self) -> str:
        return f"<Camera {self.name} ({self.camera_type})>"
