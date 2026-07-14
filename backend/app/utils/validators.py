from __future__ import annotations

import re
from pathlib import Path
from typing import Optional

from fastapi import UploadFile

from app.core.config import settings


def validate_image_file(upload_file: UploadFile) -> bool:
    allowed_types = {
        "image/jpeg",
        "image/png",
        "image/gif",
        "image/webp",
    }

    if upload_file.content_type not in allowed_types:
        return False

    ext = Path(upload_file.filename or "").suffix.lower()
    allowed_exts = {".jpg", ".jpeg", ".png", ".gif", ".webp"}
    if ext not in allowed_exts:
        return False

    max_size = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if upload_file.size and upload_file.size > max_size:
        return False

    return True


def validate_rtsp_url(url: Optional[str]) -> bool:
    if not url:
        return False

    pattern = re.compile(
        r"^rtsp://"
        r"(?:(?P<user>[^:@]+)(?::(?P<password>[^@]*))?@)?"
        r"(?P<host>[^:/]+)"
        r"(?::(?P<port>\d+))?"
        r"(?P<path>/.*)?$",
        re.IGNORECASE,
    )

    return bool(pattern.match(url))


def validate_email(email: str) -> bool:
    pattern = re.compile(
        r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
    )
    return bool(pattern.match(email))


def sanitize_filename(filename: str) -> str:
    filename = re.sub(r"[^\w\-_. ]", "", filename)
    return filename.strip() or "unnamed"
