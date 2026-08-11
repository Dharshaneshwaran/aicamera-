from __future__ import annotations

from datetime import datetime, timezone
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundException
from app.models.observation import AIObservation, ObservationModule, ObservationStatus
from app.schemas.observation import ObservationCreate, ObservationReview


class ObservationService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create(self, payload: ObservationCreate) -> AIObservation:
        data = payload.model_dump(exclude_none=True)
        observation = AIObservation(**data)
        self.db.add(observation)
        await self.db.flush()
        await self.db.refresh(observation)
        return observation

    async def get(self, observation_id: int) -> AIObservation:
        result = await self.db.execute(select(AIObservation).where(AIObservation.id == observation_id))
        observation = result.scalar_one_or_none()
        if not observation:
            raise NotFoundException("AIObservation", observation_id)
        return observation

    async def list(self, page: int, page_size: int, status: ObservationStatus | None = None,
                   module: ObservationModule | None = None, camera_id: int | None = None,
                   student_id: int | None = None) -> tuple[list[AIObservation], int, int]:
        query = select(AIObservation).order_by(AIObservation.observed_at.desc())
        if status: query = query.where(AIObservation.status == status)
        if module: query = query.where(AIObservation.module == module)
        if camera_id: query = query.where(AIObservation.camera_id == camera_id)
        if student_id: query = query.where(AIObservation.student_id == student_id)
        total = (await self.db.execute(select(func.count()).select_from(query.subquery()))).scalar() or 0
        pending = (await self.db.execute(select(func.count(AIObservation.id)).where(AIObservation.status == ObservationStatus.PENDING))).scalar() or 0
        result = await self.db.execute(query.offset((page - 1) * page_size).limit(page_size))
        return list(result.scalars().all()), total, pending

    async def review(self, observation_id: int, payload: ObservationReview, reviewer_id: int) -> AIObservation:
        observation = await self.get(observation_id)
        observation.status = payload.status
        observation.review_note = payload.review_note
        observation.reviewed_by_id = reviewer_id
        observation.reviewed_at = datetime.now(timezone.utc)
        await self.db.flush()
        await self.db.refresh(observation)
        return observation

