from __future__ import annotations

from datetime import date, datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field


class AIReportCreate(BaseModel):
    title: str = Field(..., max_length=255)
    report_type: str = Field(..., max_length=50)
    report_date: date
    summary: Optional[str] = None
    recommendations: Optional[str] = None
    department: Optional[str] = None


class AIReportResponse(BaseModel):
    id: int
    title: str
    report_type: str
    report_date: date
    total_detections: int
    total_alerts: int
    high_risk_count: int
    medium_risk_count: int
    low_risk_count: int
    avg_risk_score: Optional[float] = None
    avg_walking_speed: Optional[float] = None
    avg_body_sway: Optional[float] = None
    avg_arm_swing: Optional[float] = None
    avg_step_length: Optional[float] = None
    avg_balance_score: Optional[float] = None
    avg_movement_stability: Optional[float] = None
    summary: Optional[str] = None
    recommendations: Optional[str] = None
    data_json: Optional[str] = None
    report_url: Optional[str] = None
    generated_by: Optional[str] = None
    department: Optional[str] = None
    is_archived: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class AIReportListResponse(BaseModel):
    items: List[AIReportResponse]
    total: int
    page: int
    page_size: int
