from __future__ import annotations

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, Field

from app.models.alert import AlertSeverity, AlertStatus, AlertType


class AlertCreate(BaseModel):
    alert_type: AlertType = AlertType.OTHER
    severity: AlertSeverity = AlertSeverity.MEDIUM
    message: str = Field(..., min_length=1)
    student_id: Optional[int] = None
    camera_id: Optional[int] = None
    confidence: Optional[float] = None
    screenshot_url: Optional[str] = None
    detection_log_id: Optional[int] = None


class AlertResolve(BaseModel):
    resolution: str = Field(..., min_length=1)
    resolved_notes: Optional[str] = None


class AlertResponse(BaseModel):
    id: int
    alert_type: AlertType
    severity: AlertSeverity
    status: AlertStatus
    confidence: Optional[float] = None
    message: str
    student_id: Optional[int] = None
    camera_id: Optional[int] = None
    resolved_by: Optional[int] = None
    screenshot_url: Optional[str] = None
    resolved_notes: Optional[str] = None
    resolved_at: Optional[datetime] = None
    detection_log_id: Optional[int] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class AlertListResponse(BaseModel):
    items: List[AlertResponse]
    total: int
    page: int
    page_size: int
    total_pages: int
