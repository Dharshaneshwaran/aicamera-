from __future__ import annotations

from datetime import datetime
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.dependencies import get_current_user
from app.database.session import get_session
from app.models.behavior import BehaviorRiskLevel, BehaviorType
from app.models.user import User
from app.schemas.behavior import (BehaviorAnalyticsResponse, BehaviorEventCreate,
                                  BehaviorEventListResponse, BehaviorEventResponse,
                                  BehaviorOverviewResponse)
from app.services.behavior_service import BehaviorService

router = APIRouter(prefix="/behaviors", tags=["Behavior Detection"])

def serialize_event(event) -> dict:
    data = BehaviorEventResponse.model_validate(event).model_dump()
    data["camera_name"] = event.camera.name if event.camera else None
    return data

@router.post("/events", response_model=BehaviorEventResponse, status_code=201)
async def create_behavior_event(payload: BehaviorEventCreate,
    db: AsyncSession = Depends(get_session), current_user: User = Depends(get_current_user)):
    return serialize_event(await BehaviorService(db).create(payload))

@router.get("/events", response_model=BehaviorEventListResponse)
async def list_behavior_events(page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100),
    camera_id: int | None = None, behavior: BehaviorType | None = None,
    risk_level: BehaviorRiskLevel | None = None, since: datetime | None = None,
    db: AsyncSession = Depends(get_session), current_user: User = Depends(get_current_user)):
    events, total = await BehaviorService(db).list_events(page, page_size, camera_id, behavior, risk_level, since)
    return {"items": [serialize_event(event) for event in events], "total": total,
            "page": page, "page_size": page_size}

@router.get("/overview", response_model=BehaviorOverviewResponse)
async def behavior_overview(hours: int = Query(24, ge=1, le=720),
    db: AsyncSession = Depends(get_session), current_user: User = Depends(get_current_user)):
    return await BehaviorService(db).overview(hours)

@router.get("/timeline", response_model=BehaviorEventListResponse)
async def behavior_timeline(limit: int = Query(50, ge=1, le=100),
    db: AsyncSession = Depends(get_session), current_user: User = Depends(get_current_user)):
    events, total = await BehaviorService(db).list_events(1, limit)
    return {"items": [serialize_event(event) for event in events], "total": total,
            "page": 1, "page_size": limit}

@router.get("/analytics", response_model=BehaviorAnalyticsResponse)
async def behavior_analytics(days: int = Query(7, ge=1, le=90),
    db: AsyncSession = Depends(get_session), current_user: User = Depends(get_current_user)):
    return await BehaviorService(db).analytics(days)
