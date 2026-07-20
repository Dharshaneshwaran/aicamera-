"""Hugging Face cache helpers."""
from pathlib import Path
from huggingface_hub import snapshot_download
from app.core.settings import Settings

class ModelCache:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings

    def ensure_model(self) -> Path:
        path = snapshot_download(
            repo_id=self.settings.model_id,
            revision=self.settings.model_revision,
            cache_dir=self.settings.model_dir,
            local_files_only=self.settings.model_local_files_only,
        )
        return Path(path)
