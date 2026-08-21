from fastapi import APIRouter

from app.api.auth import router as auth_router
from app.api.students import router as students_router
from app.api.cameras import router as cameras_router
from app.api.alerts import router as alerts_router
from app.api.reports import router as reports_router
from app.api.detections import router as detections_router
from app.api.settings import router as settings_router
from app.api.behaviors import router as behaviors_router
try:
	from app.api.eye_analysis_v3 import router as eye_analysis_router
except Exception:
	eye_analysis_router = None
from app.api.behavior_live import router as behavior_live_router
from app.api.observations import router as observations_router

api_router = APIRouter(prefix="/api/v1")

api_router.include_router(auth_router)
api_router.include_router(students_router)
api_router.include_router(cameras_router)
api_router.include_router(alerts_router)
api_router.include_router(reports_router)
api_router.include_router(detections_router)
api_router.include_router(settings_router)
api_router.include_router(behaviors_router)
if eye_analysis_router is not None:
	api_router.include_router(eye_analysis_router)
api_router.include_router(behavior_live_router)
api_router.include_router(observations_router)

__all__ = ["api_router"]





