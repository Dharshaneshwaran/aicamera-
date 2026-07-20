"""Typed environment settings and project paths."""
from functools import lru_cache
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT = Path(__file__).resolve().parents[2]

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=ROOT / ".env", extra="ignore")
    app_name: str = "LocateAnything Server"
    host: str = "0.0.0.0"
    port: int = 8000
    log_level: str = "INFO"
    model_id: str = "nvidia/LocateAnything-3B"
    model_revision: str = "main"
    model_local_files_only: bool = False
    load_model_on_startup: bool = False
    gpu_reserve_gib: float = 0.5
    cpu_reserve_gib: float = 2.0
    min_gpu_only_gib: float = 8.0
    video_sample_fps: float = 2.0
    video_batch_size: int = 1
    max_upload_mib: int = 1024
    max_live_frames: int = 300
    root_dir: Path = ROOT
    model_dir: Path = ROOT / "model"
    offload_dir: Path = ROOT / "offload"
    upload_dir: Path = ROOT / "uploads"
    output_dir: Path = ROOT / "outputs"
    temp_dir: Path = ROOT / "temp"
    log_dir: Path = ROOT / "logs"

@lru_cache
def get_settings() -> Settings:
    return Settings()
