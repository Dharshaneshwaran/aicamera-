"""Video and live-stream location workflows."""
import logging
from pathlib import Path
from time import perf_counter
import cv2
from PIL import Image
from app.core.settings import Settings
from app.services.inference import InferenceEngine
from app.utils.bbox_utils import annotate
from app.utils.file_utils import unique_path, write_json
from app.utils.video_utils import create_writer, open_capture, video_metadata

LOGGER = logging.getLogger(__name__)

class VideoService:
    def __init__(self, engine: InferenceEngine, settings: Settings) -> None:
        self.engine, self.settings = engine, settings

    def process(self, source: str | int, prompt: str, live: bool = False) -> dict:
        capture = open_capture(source)
        fps, width, height, total = video_metadata(capture)
        output = unique_path(self.settings.output_dir / "videos", ".mp4")
        writer = create_writer(output, fps, width, height)
        interval = max(1, round(fps / self.settings.video_sample_fps))
        detections: list[dict] = []
        frame_number, last_boxes = 0, []
        started = perf_counter()
        try:
            while True:
                ok, frame = capture.read()
                if not ok or (live and frame_number >= self.settings.max_live_frames):
                    break
                if frame_number % interval == 0:
                    image = Image.fromarray(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
                    last_boxes, inference_time, _ = self.engine.locate(image, prompt)
                    detections.append({"frame": frame_number, "timestamp_seconds": round(frame_number / fps, 3),
                                       "inference_time_seconds": round(inference_time, 4), "bounding_boxes": last_boxes})
                rendered = annotate(Image.fromarray(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)), last_boxes)
                writer.write(cv2.cvtColor(__import__("numpy").asarray(rendered), cv2.COLOR_RGB2BGR))
                frame_number += 1
        finally:
            capture.release()
            writer.release()
        elapsed = perf_counter() - started
        result = {"prompt": prompt, "annotated_video_path": str(output.resolve()), "frames_processed": frame_number,
                  "source_frames": total, "fps": fps, "processing_fps": round(frame_number / elapsed, 3) if elapsed else 0,
                  "processing_time_seconds": round(elapsed, 4), "detections": detections}
        json_path = unique_path(self.settings.output_dir / "json", ".json")
        result["json_result_path"] = str(json_path.resolve())
        write_json(result, json_path)
        LOGGER.info("Video processed: %d frames at %.2f FPS", frame_number, result["processing_fps"])
        return result
