"""LocateAnything REST endpoints."""
from time import perf_counter
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.concurrency import run_in_threadpool
from app.api.dependencies import get_loader, get_locate_service
from app.api.schemas import HealthResponse, LiveRequest, LocateResponse, ModelResponse
from app.core.constants import IMAGE_EXTENSIONS, VIDEO_EXTENSIONS
from app.core.settings import get_settings
from app.models.loader import ModelLoader
from app.services.locate_service import LocateService
from app.services.prompt_parser import normalize_prompt
from app.utils.file_utils import save_upload

router = APIRouter()

@router.get("/health", response_model=HealthResponse)
def health(loader: ModelLoader = Depends(get_loader)) -> HealthResponse:
    return HealthResponse(status="healthy", model_loaded=loader.is_loaded)

@router.get("/gpu")
def gpu(loader: ModelLoader = Depends(get_loader)) -> dict:
    return loader.get_device_info()

@router.get("/model", response_model=ModelResponse)
def model(loader: ModelLoader = Depends(get_loader)) -> ModelResponse:
    return ModelResponse(model_id=loader.settings.model_id, loaded=loader.is_loaded,
                         running_mode=loader.plan.mode.value if loader.plan else None)

@router.post("/locate/image", response_model=LocateResponse)
async def locate_image(file: UploadFile = File(...), prompt: str = Form(...),
                       service: LocateService = Depends(get_locate_service)) -> LocateResponse:
    settings = get_settings()
    started = perf_counter()
    path = None
    try:
        clean = normalize_prompt(prompt)
        path = await save_upload(file, settings.upload_dir, IMAGE_EXTENSIONS, settings.max_upload_mib)
        result = await run_in_threadpool(service.image, path, clean)
        return LocateResponse(prompt=clean, processing_time_seconds=round(perf_counter() - started, 4), data=result)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    finally:
        if path:
            path.unlink(missing_ok=True)

@router.post("/locate/video", response_model=LocateResponse)
async def locate_video(file: UploadFile = File(...), prompt: str = Form(...),
                       service: LocateService = Depends(get_locate_service)) -> LocateResponse:
    settings = get_settings()
    started = perf_counter()
    path = None
    try:
        clean = normalize_prompt(prompt)
        path = await save_upload(file, settings.upload_dir, VIDEO_EXTENSIONS, settings.max_upload_mib)
        result = await run_in_threadpool(service.video, path, clean)
        return LocateResponse(prompt=clean, processing_time_seconds=round(perf_counter() - started, 4), data=result)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    finally:
        if path:
            path.unlink(missing_ok=True)

@router.post("/locate/images")
async def locate_images(files: list[UploadFile] = File(...), prompt: str = Form(...),
                        service: LocateService = Depends(get_locate_service)) -> dict:
    settings, paths = get_settings(), []
    started = perf_counter()
    try:
        clean = normalize_prompt(prompt)
        if not files:
            raise ValueError("At least one image is required")
        for upload in files:
            paths.append(await save_upload(upload, settings.upload_dir, IMAGE_EXTENSIONS, settings.max_upload_mib))
        results = await run_in_threadpool(service.batch_images, paths, clean)
        return {"prompt": clean, "count": len(results), "processing_time_seconds": round(perf_counter() - started, 4),
                "results": results}
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    finally:
        for path in paths:
            path.unlink(missing_ok=True)

@router.post("/locate/videos")
async def locate_videos(files: list[UploadFile] = File(...), prompt: str = Form(...),
                        service: LocateService = Depends(get_locate_service)) -> dict:
    settings, paths = get_settings(), []
    started = perf_counter()
    try:
        clean = normalize_prompt(prompt)
        if not files:
            raise ValueError("At least one video is required")
        for upload in files:
            paths.append(await save_upload(upload, settings.upload_dir, VIDEO_EXTENSIONS, settings.max_upload_mib))
        results = await run_in_threadpool(service.batch_videos, paths, clean)
        return {"prompt": clean, "count": len(results), "processing_time_seconds": round(perf_counter() - started, 4),
                "results": results}
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    finally:
        for path in paths:
            path.unlink(missing_ok=True)

@router.post("/locate/live", response_model=LocateResponse)
async def locate_live(request: LiveRequest, service: LocateService = Depends(get_locate_service)) -> LocateResponse:
    started = perf_counter()
    try:
        clean = normalize_prompt(request.prompt)
        result = await run_in_threadpool(service.live, request.source, clean)
        return LocateResponse(prompt=clean, processing_time_seconds=round(perf_counter() - started, 4), data=result)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
