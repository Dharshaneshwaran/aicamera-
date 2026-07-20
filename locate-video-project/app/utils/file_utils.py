"""Safe upload and JSON persistence."""
import json
from pathlib import Path
from uuid import uuid4
from fastapi import UploadFile

def unique_path(directory: Path, suffix: str) -> Path:
    directory.mkdir(parents=True, exist_ok=True)
    return directory / f"{uuid4().hex}{suffix.lower()}"

async def save_upload(upload: UploadFile, directory: Path, allowed: set[str], max_mib: int) -> Path:
    suffix = Path(upload.filename or "").suffix.lower()
    if suffix not in allowed:
        raise ValueError(f"Unsupported file type: {suffix or 'missing extension'}")
    destination = unique_path(directory, suffix)
    size = 0
    with destination.open("wb") as handle:
        while chunk := await upload.read(1024 * 1024):
            size += len(chunk)
            if size > max_mib * 1024 * 1024:
                handle.close()
                destination.unlink(missing_ok=True)
                raise ValueError(f"File exceeds {max_mib} MiB")
            handle.write(chunk)
    await upload.close()
    return destination

def write_json(data: dict, destination: Path) -> None:
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_text(json.dumps(data, indent=2), encoding="utf-8")
