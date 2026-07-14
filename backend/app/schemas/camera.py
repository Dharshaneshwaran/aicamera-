from __future__ import annotations

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, Field

from app.models.camera import CameraStatus, CameraType


class CameraCreate(BaseModel):
    name: str = Field(..., max_length=255)
    location: Optional[str] = Field(None, max_length=255)
    camera_type: CameraType = CameraType.RTSP
    rtsp_url: Optional[str] = None
    usb_device_id: Optional[int] = None
    fps: Optional[float] = 30.0
    resolution_width: Optional[int] = 1920
    resolution_height: Optional[int] = 1080
    notes: Optional[str] = None


class CameraUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=255)
    location: Optional[str] = Field(None, max_length=255)
    camera_type: Optional[CameraType] = None
    rtsp_url: Optional[str] = None
    usb_device_id: Optional[int] = None
    fps: Optional[float] = None
    resolution_width: Optional[int] = None
    resolution_height: Optional[int] = None
    is_active: Optional[bool] = None
    notes: Optional[str] = None


class CameraResponse(BaseModel):
    id: int
    name: str
    location: Optional[str] = None
    camera_type: CameraType
    rtsp_url: Optional[str] = None
    usb_device_id: Optional[int] = None
    status: CameraStatus
    is_active: bool
    fps: Optional[float] = None
    resolution_width: Optional[int] = None
    resolution_height: Optional[int] = None
    stream_url: Optional[str] = None
    notes: Optional[str] = None
    last_online: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class CameraStatusResponse(BaseModel):
    id: int
    name: str
    status: CameraStatus
    is_active: bool
    last_online: Optional[datetime] = None


class CameraListResponse(BaseModel):
    items: List[CameraResponse]
    total: int
