"""Application constants."""
from enum import StrEnum

class RunningMode(StrEnum):
    GPU = "GPU Only"
    HYBRID = "GPU + CPU Offloading"
    CPU = "CPU Only"

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".bmp", ".webp", ".tif", ".tiff"}
VIDEO_EXTENSIONS = {".mp4", ".avi", ".mov", ".mkv", ".webm", ".m4v"}
