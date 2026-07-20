from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_current_user, require_admin
from app.database.session import get_session
from app.models.user import User
from app.schemas.common import MessageResponse

router = APIRouter(prefix="/settings", tags=["Settings"])


@router.get(
    "/",
    summary="Get application settings",
)
async def get_settings(
    current_user: User = Depends(get_current_user),
):
    from app.core.config import settings

    return {
        "app_name": settings.APP_NAME,
        "app_version": settings.APP_VERSION,
        "debug": settings.DEBUG,
        "rate_limiting": {
            "enabled": settings.RATE_LIMIT_ENABLED,
            "requests": settings.RATE_LIMIT_REQUESTS,
            "window_seconds": settings.RATE_LIMIT_WINDOW_SECONDS,
        },
        "ai_pipeline": {
            "enabled": settings.ENABLE_AI_PIPELINE,
            "processing_interval": settings.AI_PROCESSING_INTERVAL,
            "risk_thresholds": {
                "high": settings.RISK_SCORE_HIGH_THRESHOLD,
                "medium": settings.RISK_SCORE_MEDIUM_THRESHOLD,
            },
        },
        "realtime_alerts": settings.ENABLE_REALTIME_ALERTS,
        "screenshots": settings.ENABLE_SCREENSHOTS,
    }


@router.get(
    "/users",
    summary="List all users (admin only)",
)
async def get_users(
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_admin),
):
    from app.services.auth_service import AuthService

    service = AuthService(db)
    users, total = await service.get_users()
    return {
        "items": [service.user_to_response(u) for u in users],
        "total": total,
    }


@router.get(
    "/system/health",
    summary="System health check",
)
async def health_check(
    db: AsyncSession = Depends(get_session),
):
    from app.core.config import settings
    from sqlalchemy import text

    db_status = "healthy"
    ai_status = "healthy"

    try:
        await db.execute(text("SELECT 1"))
    except Exception:
        db_status = "unhealthy"

    try:
        from app.ai.locate_detector import LocateAnythingDetector

        detector = LocateAnythingDetector()
        if not detector._ready:
            ai_status = "unavailable"
    except Exception:
        ai_status = "unavailable"

    return {
        "status": "healthy" if db_status == "healthy" else "degraded",
        "version": settings.APP_VERSION,
        "app_name": settings.APP_NAME,
        "database": db_status,
        "ai_pipeline": ai_status,
    }
