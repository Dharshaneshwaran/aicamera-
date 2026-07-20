"""Runtime environment configuration."""
import os
from app.core.settings import Settings

def configure_environment(settings: Settings) -> None:
    for path in (settings.model_dir, settings.offload_dir, settings.upload_dir,
                 settings.temp_dir, settings.log_dir, settings.output_dir / "images",
                 settings.output_dir / "videos", settings.output_dir / "json"):
        path.mkdir(parents=True, exist_ok=True)
    cache = str(settings.model_dir.resolve())
    os.environ.setdefault("HF_HOME", cache)
    os.environ.setdefault("TRANSFORMERS_CACHE", cache)
    os.environ.setdefault("HF_HUB_CACHE", cache)
    os.environ.setdefault("PYTORCH_CUDA_ALLOC_CONF", "expandable_segments:True")
