from __future__ import annotations

import os
import uuid
from pathlib import Path
from typing import Optional

import aiofiles
import cv2
import numpy as np
from fastapi import UploadFile

from app.core.config import settings


async def save_upload_file(
    upload_file: UploadFile,
    subdirectory: str = "",
    allowed_extensions: Optional[list[str]] = None,
) -> str:
    if allowed_extensions is None:
        allowed_extensions = [".jpg", ".jpeg", ".png", ".gif", ".webp"]

    ext = os.path.splitext(upload_file.filename or "file")[1].lower()
    if ext not in allowed_extensions:
        raise ValueError(f"File extension {ext} not allowed")

    upload_path = settings.upload_dir_path
    if subdirectory:
        upload_path = upload_path / subdirectory
        upload_path.mkdir(parents=True, exist_ok=True)

    filename = f"{uuid.uuid4().hex}{ext}"
    file_path = upload_path / filename

    content = await upload_file.read()
    async with aiofiles.open(file_path, "wb") as f:
        await f.write(content)

    return str(file_path.relative_to(settings.upload_dir_path.parent))


def save_screenshot(
    frame: np.ndarray,
    prefix: str = "alert",
) -> str:
    screenshot_dir = settings.screenshot_dir_path
    screenshot_dir.mkdir(parents=True, exist_ok=True)

    filename = f"{prefix}_{uuid.uuid4().hex}.jpg"
    file_path = screenshot_dir / filename

    cv2.imwrite(str(file_path), frame)

    return str(file_path.relative_to(Path(settings.UPLOAD_DIR).parent))
