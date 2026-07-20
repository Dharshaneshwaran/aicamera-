"""Dependency-injection container."""
from functools import lru_cache
from app.core.settings import get_settings
from app.models.loader import ModelLoader
from app.services.image_service import ImageService
from app.services.inference import InferenceEngine
from app.services.locate_service import LocateService
from app.services.video_service import VideoService

@lru_cache
def get_loader() -> ModelLoader:
    return ModelLoader(get_settings())

@lru_cache
def get_locate_service() -> LocateService:
    settings = get_settings()
    engine = InferenceEngine(get_loader())
    return LocateService(ImageService(engine, settings), VideoService(engine, settings))
