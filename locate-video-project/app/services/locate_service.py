"""Application facade for all supported media sources."""
from pathlib import Path
from app.services.image_service import ImageService
from app.services.video_service import VideoService

class LocateService:
    def __init__(self, images: ImageService, videos: VideoService) -> None:
        self.images, self.videos = images, videos

    def image(self, path: Path, prompt: str) -> dict:
        return self.images.process(path, prompt)

    def batch_images(self, paths: list[Path], prompt: str) -> list[dict]:
        return [self.images.process(path, prompt) for path in paths]

    def video(self, path: Path, prompt: str) -> dict:
        return self.videos.process(str(path), prompt)

    def batch_videos(self, paths: list[Path], prompt: str) -> list[dict]:
        return [self.videos.process(str(path), prompt) for path in paths]

    def live(self, source: str, prompt: str) -> dict:
        camera: str | int = int(source) if source.isdigit() else source
        return self.videos.process(camera, prompt, live=True)
