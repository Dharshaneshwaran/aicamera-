"""Public API response contracts."""
from typing import Any
from pydantic import BaseModel, Field

class Coordinates(BaseModel):
    x1: float
    y1: float
    x2: float
    y2: float

class BoundingBox(BaseModel):
    label: str
    confidence: float = Field(ge=0, le=1)
    coordinates: Coordinates

class HealthResponse(BaseModel):
    status: str
    model_loaded: bool

class LiveRequest(BaseModel):
    source: str = Field(description="Camera index, RTSP URL, HTTP URL, or local stream URL")
    prompt: str = Field(min_length=1, max_length=500)

class ModelResponse(BaseModel):
    model_id: str
    loaded: bool
    running_mode: str | None

class LocateResponse(BaseModel):
    prompt: str
    processing_time_seconds: float
    data: dict[str, Any]
