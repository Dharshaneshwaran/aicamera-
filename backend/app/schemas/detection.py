from __future__ import annotations

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel


class DetectionLogResponse(BaseModel):
    id: int
    camera_id: int
    student_id: Optional[int] = None
    person_count: int
    detection_boxes: Optional[str] = None
    detection_confidences: Optional[str] = None
    pose_landmarks: Optional[str] = None
    pose_world_landmarks: Optional[str] = None
    walking_speed: Optional[float] = None
    body_sway: Optional[float] = None
    arm_swing: Optional[float] = None
    step_length: Optional[float] = None
    balance_score: Optional[float] = None
    movement_stability: Optional[float] = None
    risk_score: Optional[float] = None
    risk_level: Optional[str] = None
    risk_factors: Optional[str] = None
    frame_width: Optional[int] = None
    frame_height: Optional[int] = None
    fps: Optional[float] = None
    processing_time_ms: Optional[float] = None
    screenshot_url: Optional[str] = None
    detected_at: datetime
    created_at: datetime

    model_config = {"from_attributes": True}


class DetectionLogListResponse(BaseModel):
    items: List[DetectionLogResponse]
    total: int
    page: int
    page_size: int
