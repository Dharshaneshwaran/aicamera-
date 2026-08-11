from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_current_user
from app.database.session import get_session
from app.models.observation import ObservationModule, ObservationStatus
from app.models.user import User
from app.schemas.observation import ObservationCreate, ObservationListResponse, ObservationResponse, ObservationReview
from app.services.observation_service import ObservationService

router = APIRouter(prefix="/observations", tags=["AI Observations and Human Review"])


def serialize(observation) -> dict:
    data = ObservationResponse.model_validate(observation).model_dump()
    data["camera_name"] = observation.camera.name if observation.camera else None
    data["student_name"] = observation.student.full_name if observation.student else None
    data["reviewer_name"] = observation.reviewed_by.full_name if observation.reviewed_by else None
    return data


@router.post("/", response_model=ObservationResponse, status_code=201)
async def create_observation(payload: ObservationCreate, db: AsyncSession = Depends(get_session),
                             current_user: User = Depends(get_current_user)):
    return serialize(await ObservationService(db).create(payload))


@router.get("/", response_model=ObservationListResponse)
async def list_observations(page: int = Query(1, ge=1), page_size: int = Query(25, ge=1, le=100),
                            status: ObservationStatus | None = None, module: ObservationModule | None = None,
                            camera_id: int | None = None, student_id: int | None = None,
                            db: AsyncSession = Depends(get_session), current_user: User = Depends(get_current_user)):
    items, total, pending = await ObservationService(db).list(page, page_size, status, module, camera_id, student_id)
    return {"items": [serialize(item) for item in items], "total": total, "page": page, "page_size": page_size, "pending_count": pending}


@router.get("/{observation_id}", response_model=ObservationResponse)
async def get_observation(observation_id: int, db: AsyncSession = Depends(get_session),
                          current_user: User = Depends(get_current_user)):
    return serialize(await ObservationService(db).get(observation_id))


@router.patch("/{observation_id}/review", response_model=ObservationResponse)
async def review_observation(observation_id: int, payload: ObservationReview,
                             db: AsyncSession = Depends(get_session), current_user: User = Depends(get_current_user)):
    return serialize(await ObservationService(db).review(observation_id, payload, current_user.id))


