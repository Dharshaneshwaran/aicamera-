"""Serialized model inference with CUDA OOM recovery."""
import logging
from threading import RLock
from time import perf_counter
import torch
from PIL import Image
from app.models.loader import ModelLoader

LOGGER = logging.getLogger(__name__)

class InferenceEngine:
    def __init__(self, loader: ModelLoader) -> None:
        self.loader = loader
        self.lock = RLock()

    def locate(self, image: Image.Image, prompt: str) -> tuple[list[dict], float, str]:
        started = perf_counter()
        with self.lock:
            try:
                detections, raw = self._run(image, prompt)
            except torch.cuda.OutOfMemoryError:
                LOGGER.warning("CUDA OOM during inference; reloading on CPU")
                self.loader.unload_model()
                self.loader.load_model(force_cpu=True)
                detections, raw = self._run(image, prompt)
        elapsed = perf_counter() - started
        LOGGER.info("Inference completed in %.3fs with %d detections", elapsed, len(detections))
        return detections, elapsed, raw

    def _run(self, image: Image.Image, prompt: str) -> tuple[list[dict], str]:
        model, adapter = self.loader.get_model()
        inputs = adapter.prepare(image, prompt)
        device = next((parameter.device for parameter in model.parameters() if parameter.device.type != "meta"), torch.device("cpu"))
        inputs = {key: value.to(device) if hasattr(value, "to") else value for key, value in inputs.items()}
        if "pixel_values" in inputs:
            model_dtype = next((parameter.dtype for parameter in model.parameters() if parameter.is_floating_point()), torch.float32)
            inputs["pixel_values"] = inputs["pixel_values"].to(model_dtype)
        with torch.inference_mode():
            generation = {"max_new_tokens": 128, "do_sample": False, "use_cache": True}
            if adapter.tokenizer is not None:
                generation.update({"tokenizer": adapter.tokenizer, "generation_mode": "fast"})
            output = model.generate(**inputs, **generation)
        if isinstance(output, str):
            raw = output
        elif isinstance(output, dict) and isinstance(output.get("answer"), str):
            raw = output["answer"]
        else:
            input_length = inputs["input_ids"].shape[-1] if "input_ids" in inputs else 0
            generated = output[:, input_length:] if input_length else output
            raw = adapter.decode(generated)
        return adapter.parse(raw, image.width, image.height, prompt), raw
