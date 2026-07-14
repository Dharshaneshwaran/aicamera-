from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_current_user, require_admin
from app.database.session import get_session
from app.models.user import User
from app.schemas.camera import (
    CameraCreate,
    CameraListResponse,
    CameraResponse,
    CameraStatusResponse,
    CameraUpdate,
)
from app.schemas.common import MessageResponse
from app.services.camera_service import CameraService

router = APIRouter(prefix="/cameras", tags=["Cameras"])


@router.post(
    "/",
    response_model=CameraResponse,
    status_code=201,
    summary="Add a new camera",
)
async def create_camera(
    request: CameraCreate,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_admin),
):
    service = CameraService(db)
    camera = await service.create(request)
    return camera


@router.get(
    "/",
    response_model=CameraListResponse,
    summary="Get all cameras",
)
async def get_cameras(
    page: int = 1,
    page_size: int = 20,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    service = CameraService(db)
    cameras, total = await service.get_all(page=page, page_size=page_size)
    return CameraListResponse(items=cameras, total=total)


@router.get(
    "/{camera_id}",
    response_model=CameraResponse,
    summary="Get camera by ID",
)
async def get_camera(
    camera_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    service = CameraService(db)
    camera = await service.get_by_id(camera_id)
    return camera


@router.put(
    "/{camera_id}",
    response_model=CameraResponse,
    summary="Update camera",
)
async def update_camera(
    camera_id: int,
    request: CameraUpdate,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_admin),
):
    service = CameraService(db)
    camera = await service.update(camera_id, request)
    return camera


@router.delete(
    "/{camera_id}",
    response_model=MessageResponse,
    summary="Delete camera",
)
async def delete_camera(
    camera_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_admin),
):
    service = CameraService(db)
    await service.delete(camera_id)
    return MessageResponse(message="Camera deleted successfully")


@router.post(
    "/{camera_id}/test",
    response_model=MessageResponse,
    summary="Test camera connection",
)
async def test_camera(
    camera_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_admin),
):
    service = CameraService(db)
    success = await service.test_connection(camera_id)
    if success:
        return MessageResponse(message="Camera connection successful")
    return MessageResponse(message="Camera connection failed")


@router.post(
    "/{camera_id}/start",
    response_model=CameraResponse,
    summary="Start camera streaming",
)
async def start_camera(
    camera_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_admin),
):
    service = CameraService(db)
    camera = await service.start_stream(camera_id)
    return camera


@router.post(
    "/{camera_id}/stop",
    response_model=CameraResponse,
    summary="Stop camera streaming",
)
async def stop_camera(
    camera_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_admin),
):
    service = CameraService(db)
    camera = await service.stop_stream(camera_id)
    return camera


@router.get(
    "/{camera_id}/status",
    response_model=CameraStatusResponse,
    summary="Get camera status",
)
async def get_camera_status(
    camera_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    service = CameraService(db)
    camera = await service.get_by_id(camera_id)
    return CameraStatusResponse(
        id=camera.id,
        name=camera.name,
        status=camera.status,
        is_active=camera.is_active,
        last_online=camera.last_online,
    )
