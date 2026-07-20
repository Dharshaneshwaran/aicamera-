"""Validated image I/O."""
from pathlib import Path
from PIL import Image, UnidentifiedImageError

def read_image(path: Path) -> Image.Image:
    try:
        with Image.open(path) as source:
            source.verify()
        with Image.open(path) as source:
            return source.convert("RGB")
    except (UnidentifiedImageError, OSError) as exc:
        raise ValueError("Invalid or corrupted image") from exc

def save_image(image: Image.Image, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, format="JPEG", quality=92, optimize=True)
