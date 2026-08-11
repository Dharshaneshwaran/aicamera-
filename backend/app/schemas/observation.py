from __future__ import annotations

from datetime import datetime
from pydantic import BaseModel, Field, model_validator

from app.models.observation import ObservationModule, ObservationSeverity, ObservationStatus


class ObservationCreate(BaseModel):
    module: ObservationModule
    observation_type: str = Field(min_length=2, max_length=100)
    summary: str = Field(min_length=3, max_length=500)
    reason: str = Field(min_length=3, max_length=2000)
    confidence: float = Field(ge=0, le=1)
    severity: ObservationSeverity = ObservationSeverity.ATTENTION
    camera_id: int = Field(gt=0)
    student_id: int | None = Field(default=None, gt=0)
    evidence_url: str | None = Field(default=None, max_length=500)
    evidence_metadata: str | None = Field(default=None, max_length=10000)
    observed_at: datetime | None = None


class ObservationReview(BaseModel):
    status: ObservationStatus
    review_note: str = Field(min_length=3, max_length=4000)

    @model_validator(mode="after")
    def final_status_required(self):
        if self.status == ObservationStatus.PENDING:
            raise ValueError("A review must move the observation out of pending status")
        return self


class ObservationResponse(BaseModel):
    id: int
    module: ObservationModule
    observation_type: str
    summary: str
    reason: str
    confidence: float
    severity: ObservationSeverity
    camera_id: int
    camera_name: str | None = None
    student_id: int | None = None
    student_name: str | None = None
    evidence_url: str | None = None
    evidence_metadata: str | None = None
    status: ObservationStatus
    review_note: str | None = None
    reviewed_by_id: int | None = None
    reviewer_name: str | None = None
    reviewed_at: datetime | None = None
    observed_at: datetime
    created_at: datetime
    model_config = {"from_attributes": True}


class ObservationListResponse(BaseModel):
    items: list[ObservationResponse]
    total: int
    page: int
    page_size: int
    pending_count: int

