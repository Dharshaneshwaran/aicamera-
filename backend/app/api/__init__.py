from fastapi import APIRouter

from app.api.auth import router as auth_router
from app.api.students import router as students_router
from app.api.cameras import router as cameras_router
from app.api.alerts import router as alerts_router
from app.api.reports import router as reports_router
from app.api.detections import router as detections_router
from app.api.settings import router as settings_router

api_router = APIRouter(prefix="/api/v1")

api_router.include_router(auth_router)
api_router.include_router(students_router)
api_router.include_router(cameras_router)
api_router.include_router(alerts_router)
api_router.include_router(reports_router)
api_router.include_router(detections_router)
api_router.include_router(settings_router)

__all__ = ["api_router"]
