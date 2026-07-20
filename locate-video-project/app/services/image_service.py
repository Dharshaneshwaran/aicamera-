"""Image location workflow."""
from pathlib import Path
from app.core.settings import Settings
from app.services.inference import InferenceEngine
from app.utils.bbox_utils import annotate
from app.utils.file_utils import unique_path, write_json
from app.utils.image_utils import read_image, save_image

class ImageService:
    def __init__(self, engine: InferenceEngine, settings: Settings) -> None:
        self.engine, self.settings = engine, settings

    def process(self, source: Path, prompt: str) -> dict:
        image = read_image(source)
        detections, elapsed, raw = self.engine.locate(image, prompt)
        output = unique_path(self.settings.output_dir / "images", ".jpg")
        save_image(annotate(image, detections), output)
        result = {"prompt": prompt, "bounding_boxes": detections, "count": len(detections),
                  "annotated_image_path": str(output.resolve()), "processing_time_seconds": round(elapsed, 4),
                  "model_output": raw}
        json_path = unique_path(self.settings.output_dir / "json", ".json")
        result["json_result_path"] = str(json_path.resolve())
        write_json(result, json_path)
        return result
