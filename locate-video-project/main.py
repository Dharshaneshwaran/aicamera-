"""FastAPI application factory."""
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from app.api.dependencies import get_loader
from app.api.routes import router
from app.core.config import configure_environment
from app.core.logger import configure_logging
from app.core.settings import get_settings

settings = get_settings()
configure_environment(settings)
configure_logging(settings)
LOGGER = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(_: FastAPI):
    loader = get_loader()
    info = loader.get_device_info()
    LOGGER.info("%s | GPU=%s | CUDA=%s | VRAM=%s GiB | RAM=%s GiB | Mode=%s",
                settings.app_name, info["gpu_name"], info["cuda_version"], info["gpu_total_gib"],
                info["ram_total_gib"], info["running_mode"])
    if settings.load_model_on_startup:
        loader.warmup_model()
    yield
    loader.unload_model()

app = FastAPI(title=settings.app_name, version="1.0.0", lifespan=lifespan)
app.include_router(router)

@app.exception_handler(Exception)
async def unhandled_error(_: Request, exc: Exception) -> JSONResponse:
    LOGGER.exception("Unhandled request failure", exc_info=exc)
    return JSONResponse(status_code=500, content={"detail": "Inference service failed; see server logs"})
