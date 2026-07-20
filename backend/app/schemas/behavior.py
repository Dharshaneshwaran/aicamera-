from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, Field, model_validator

from app.models.behavior import BehaviorRiskLevel, BehaviorType


class BehaviorEventCreate(BaseModel):
    camera_id: int = Field(gt=0)
    tracking_id: str = Field(min_length=1, max_length=80)
    behavior: BehaviorType = BehaviorType.NORMAL
    confidence: float = Field(ge=0, le=1)
    risk_level: BehaviorRiskLevel = BehaviorRiskLevel.LOW
    alert_message: str | None = Field(default=None, max_length=255)
    walking_speed: float | None = Field(default=None, ge=0)
    body_sway: float | None = Field(default=None, ge=0)
    balance_score: float | None = Field(default=None, ge=0, le=100)
    step_length: float | None = Field(default=None, ge=0)
    arm_swing: float | None = Field(default=None, ge=0)
    movement_stability: float | None = Field(default=None, ge=0, le=100)
    fall_probability: float | None = Field(default=None, ge=0, le=1)
    sitting_time_seconds: float | None = Field(default=None, ge=0)
    standing_time_seconds: float | None = Field(default=None, ge=0)
    running_probability: float | None = Field(default=None, ge=0, le=1)
    crowd_density: float | None = Field(default=None, ge=0)
    bbox_x1: float | None = Field(default=None, ge=0)
    bbox_y1: float | None = Field(default=None, ge=0)
    bbox_x2: float | None = Field(default=None, ge=0)
    bbox_y2: float | None = Field(default=None, ge=0)
    processing_time_ms: float | None = Field(default=None, ge=0)
    detected_at: datetime | None = None

    @model_validator(mode="after")
    def validate_box(self):
        values = (self.bbox_x1, self.bbox_y1, self.bbox_x2, self.bbox_y2)
        if any(value is not None for value in values):
            if any(value is None for value in values):
                raise ValueError("All bounding-box coordinates are required together")
            if self.bbox_x2 <= self.bbox_x1 or self.bbox_y2 <= self.bbox_y1:
                raise ValueError("Bounding-box maximums must exceed minimums")
        return self


class BehaviorEventResponse(BehaviorEventCreate):
    id: int
    camera_name: str | None = None
    detected_at: datetime
    created_at: datetime
    model_config = {"from_attributes": True}


class BehaviorEventListResponse(BaseModel):
    items: list[BehaviorEventResponse]
    total: int
    page: int
    page_size: int


class BehaviorOverviewResponse(BaseModel):
    active_tracks: int
    total_events: int
    high_risk_events: int
    alerts: int
    metrics: dict[str, float | None]
    behavior_distribution: list[dict]
    risk_distribution: list[dict]


class BehaviorAnalyticsResponse(BaseModel):
    daily: list[dict]
    weekly: list[dict]
    heatmap: list[dict]
    behavior_distribution: list[dict]
    risk_distribution: list[dict]
    camera_statistics: list[dict]
