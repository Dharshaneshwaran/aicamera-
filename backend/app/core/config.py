from __future__ import annotations

import json
import os
from pathlib import Path
from typing import List, Optional

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    @classmethod
    def settings_customise_sources(
        cls,
        settings_cls,
        init_settings,
        env_settings,
        dotenv_settings,
        file_secret_settings,
    ):
        # Prefer the repository .env file over shell environment variables so a
        # stray DEBUG value in the terminal cannot break app startup.
        return init_settings, dotenv_settings, env_settings, file_secret_settings

    # Application
    APP_NAME: str = "Safeguard AI"
    APP_VERSION: str = "1.0.0"
    APP_DESCRIPTION: str = "Premium AI-powered student safety monitoring dashboard"
    DEBUG: bool = False

    # Server
    HOST: str = "0.0.0.0"
    PORT: int = 8000
    WORKERS: int = 4

    # Security
    SECRET_KEY: str = "change-this-to-a-long-random-secret-key-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    PASSWORD_BCRYPT_ROUNDS: int = 12

    # Database
    DATABASE_URL: str = "postgresql+asyncpg://safeguard:safeguard@localhost:5432/safeguard_db"
    DATABASE_SYNC_URL: str = "postgresql://safeguard:safeguard@localhost:5432/safeguard_db"

    # CORS
    CORS_ORIGINS: str = '["http://localhost:3000","http://localhost:5173"]'

    @property
    def cors_origins_list(self) -> List[str]:
        return json.loads(self.CORS_ORIGINS)

    # Rate Limiting
    RATE_LIMIT_ENABLED: bool = True
    RATE_LIMIT_REQUESTS: int = 100
    RATE_LIMIT_WINDOW_SECONDS: int = 60

    # AI Model Settings
    YOLO_MODEL_PATH: str = "yolov8n.pt"
    YOLO_CONFIDENCE_THRESHOLD: float = 0.5
    MEDIAPIPE_MODEL_COMPLEXITY: int = 1
    AI_PROCESSING_INTERVAL: float = 2.0
    RISK_SCORE_HIGH_THRESHOLD: int = 75
    RISK_SCORE_MEDIUM_THRESHOLD: int = 40

    # Storage
    UPLOAD_DIR: str = "uploads"
    MAX_UPLOAD_SIZE_MB: int = 50
    SCREENSHOT_DIR: str = "uploads/screenshots"

    # Logging
    LOG_LEVEL: str = "INFO"
    LOG_FORMAT: str = "json"
    LOG_FILE: str = "logs/safeguard.log"

    # WebSocket
    WS_HEARTBEAT_INTERVAL: int = 30
    WS_MAX_CLIENTS: int = 100

    # Feature flags
    ENABLE_REALTIME_ALERTS: bool = True
    ENABLE_AI_PIPELINE: bool = True
    ENABLE_SCREENSHOTS: bool = True

    @property
    def upload_dir_path(self) -> Path:
        path = Path(self.UPLOAD_DIR)
        path.mkdir(parents=True, exist_ok=True)
        return path

    @property
    def screenshot_dir_path(self) -> Path:
        path = Path(self.SCREENSHOT_DIR)
        path.mkdir(parents=True, exist_ok=True)
        return path

    @property
    def log_file_path(self) -> Path:
        path = Path(self.LOG_FILE)
        path.parent.mkdir(parents=True, exist_ok=True)
        return path

    @property
    def yolo_model_full_path(self) -> str:
        if os.path.isabs(self.YOLO_MODEL_PATH):
            return self.YOLO_MODEL_PATH
        return str(Path(self.YOLO_MODEL_PATH).resolve())


settings = Settings()

