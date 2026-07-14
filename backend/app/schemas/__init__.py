from app.schemas.auth import (
    ChangePasswordRequest,
    LoginRequest,
    RefreshTokenRequest,
    RegisterRequest,
    TokenResponse,
    UserResponse,
    UserUpdateRequest,
)
from app.schemas.student import StudentCreate, StudentListResponse, StudentResponse, StudentUpdate
from app.schemas.camera import CameraCreate, CameraListResponse, CameraResponse, CameraStatusResponse, CameraUpdate
from app.schemas.alert import AlertCreate, AlertListResponse, AlertResolve, AlertResponse
from app.schemas.detection import DetectionLogListResponse, DetectionLogResponse
from app.schemas.report import AIReportCreate, AIReportListResponse, AIReportResponse
from app.schemas.common import HealthResponse, MessageResponse, PaginatedResponse, PaginationParams

__all__ = [
    "LoginRequest",
    "RegisterRequest",
    "TokenResponse",
    "RefreshTokenRequest",
    "UserResponse",
    "UserUpdateRequest",
    "ChangePasswordRequest",
    "StudentCreate",
    "StudentUpdate",
    "StudentResponse",
    "StudentListResponse",
    "CameraCreate",
    "CameraUpdate",
    "CameraResponse",
    "CameraStatusResponse",
    "CameraListResponse",
    "AlertCreate",
    "AlertResolve",
    "AlertResponse",
    "AlertListResponse",
    "DetectionLogResponse",
    "DetectionLogListResponse",
    "AIReportCreate",
    "AIReportResponse",
    "AIReportListResponse",
    "HealthResponse",
    "MessageResponse",
    "PaginatedResponse",
    "PaginationParams",
]
