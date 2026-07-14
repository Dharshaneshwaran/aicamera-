from __future__ import annotations

from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, NotFoundException, ServiceUnavailableException
from app.models.camera import Camera, CameraStatus, CameraType
from app.schemas.camera import CameraCreate, CameraUpdate


class CameraService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create(self, request: CameraCreate) -> Camera:
        if request.rtsp_url:
            existing = await self.db.execute(
                select(Camera).where(Camera.rtsp_url == request.rtsp_url)
            )
            if existing.scalar_one_or_none():
                raise ConflictException("Camera with this RTSP URL already exists")

        camera = Camera(
            name=request.name,
            location=request.location,
            camera_type=request.camera_type,
            rtsp_url=request.rtsp_url,
            usb_device_id=request.usb_device_id,
            fps=request.fps,
            resolution_width=request.resolution_width,
            resolution_height=request.resolution_height,
            notes=request.notes,
            status=CameraStatus.OFFLINE,
        )
        self.db.add(camera)
        await self.db.flush()
        return camera

    async def get_by_id(self, camera_id: int) -> Camera:
        result = await self.db.execute(
            select(Camera).where(Camera.id == camera_id)
        )
        camera = result.scalar_one_or_none()
        if not camera:
            raise NotFoundException("Camera", camera_id)
        return camera

    async def update(self, camera_id: int, request: CameraUpdate) -> Camera:
        camera = await self.get_by_id(camera_id)
        update_data = request.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(camera, key, value)
        await self.db.flush()
        return camera

    async def delete(self, camera_id: int) -> None:
        camera = await self.get_by_id(camera_id)
        await self.db.delete(camera)
        await self.db.flush()

    async def get_all(self, page: int = 1, page_size: int = 20) -> tuple[list[Camera], int]:
        query = select(Camera).order_by(Camera.created_at.desc())

        total_query = select(func.count()).select_from(query.subquery())
        total = (await self.db.execute(total_query)).scalar() or 0

        offset = (page - 1) * page_size
        result = await self.db.execute(query.offset(offset).limit(page_size))
        cameras = list(result.scalars().all())

        return cameras, total

    async def update_status(
        self, camera_id: int, status: CameraStatus
    ) -> Camera:
        camera = await self.get_by_id(camera_id)
        camera.status = status
        if status == CameraStatus.ONLINE or status == CameraStatus.STREAMING:
            camera.last_online = datetime.now(timezone.utc)
        await self.db.flush()
        return camera

    async def start_stream(self, camera_id: int) -> Camera:
        camera = await self.get_by_id(camera_id)
        if camera.status == CameraStatus.STREAMING:
            return camera
        camera.status = CameraStatus.STREAMING
        camera.last_online = datetime.now(timezone.utc)
        await self.db.flush()
        return camera

    async def stop_stream(self, camera_id: int) -> Camera:
        camera = await self.get_by_id(camera_id)
        camera.status = CameraStatus.ONLINE
        await self.db.flush()
        return camera

    async def test_connection(self, camera_id: int) -> bool:
        camera = await self.get_by_id(camera_id)
        try:
            import cv2

            if camera.camera_type == CameraType.USB:
                cap = cv2.VideoCapture(camera.usb_device_id or 0)
            elif camera.camera_type == CameraType.RTSP and camera.rtsp_url:
                cap = cv2.VideoCapture(camera.rtsp_url)
            else:
                raise ServiceUnavailableException("Unsupported camera type or missing URL")

            if not cap.isOpened():
                raise ServiceUnavailableException("Could not open camera stream")

            ret, _ = cap.read()
            cap.release()

            if ret:
                await self.update_status(camera_id, CameraStatus.ONLINE)
                return True
            else:
                await self.update_status(camera_id, CameraStatus.ERROR)
                return False

        except Exception as e:
            await self.update_status(camera_id, CameraStatus.ERROR)
            raise ServiceUnavailableException(f"Camera connection failed: {e}")

    async def get_active_streaming_cameras(self) -> list[Camera]:
        result = await self.db.execute(
            select(Camera).where(
                Camera.status == CameraStatus.STREAMING,
                Camera.is_active == True,
            )
        )
        return list(result.scalars().all())
