"""Processor adapter and robust LocateAnything output parsing."""
import re
from typing import Any
from PIL import Image

NUMBER = r"[-+]?\d*\.?\d+"

class LocateProcessor:
    def __init__(self, processor: Any, tokenizer: Any = None) -> None:
        self.processor = processor
        self.tokenizer = tokenizer

    def prepare(self, image: Image.Image, prompt: str, return_tensors: str = "pt") -> dict:
        text = f"Locate all the instances that match the following description: {prompt.strip()}."
        messages = [{"role": "user", "content": [
            {"type": "image", "image": image}, {"type": "text", "text": text}]}]
        if hasattr(self.processor, "py_apply_chat_template"):
            rendered = self.processor.py_apply_chat_template(messages, tokenize=False, add_generation_prompt=True)
            images, videos = self.processor.process_vision_info(messages)
            return self.processor(text=[rendered], images=images, videos=videos, return_tensors=return_tensors)
        if hasattr(self.processor, "apply_chat_template"):
            rendered = self.processor.apply_chat_template(messages, tokenize=False, add_generation_prompt=True)
            return self.processor(text=[rendered], images=[image], return_tensors=return_tensors)
        return self.processor(text=[text], images=[image], return_tensors=return_tensors)

    def decode(self, token_ids: Any) -> str:
        if hasattr(self.processor, "batch_decode"):
            return self.processor.batch_decode(token_ids, skip_special_tokens=True)[0]
        return str(token_ids)

    @staticmethod
    def parse(text: str, width: int, height: int, label: str) -> list[dict]:
        patterns = [
            rf"<box><({NUMBER})><({NUMBER})><({NUMBER})><({NUMBER})></box>(?:\s*({NUMBER}))?",
            rf"[\[\(]\s*({NUMBER})\s*[, ]\s*({NUMBER})\s*[, ]\s*({NUMBER})\s*[, ]\s*({NUMBER})\s*[\]\)](?:\s*[:;,]?\s*({NUMBER}))?",
            rf"x1\s*[:=]\s*({NUMBER}).*?y1\s*[:=]\s*({NUMBER}).*?x2\s*[:=]\s*({NUMBER}).*?y2\s*[:=]\s*({NUMBER})(?:.*?(?:confidence|score)\s*[:=]\s*({NUMBER}))?",
        ]
        found: list[dict] = []
        for pattern_index, pattern in enumerate(patterns):
            for match in re.finditer(pattern, text, re.I | re.S):
                values = [float(value) for value in match.groups()[:4]]
                if pattern_index == 0:
                    values = [values[0] / 1000 * width, values[1] / 1000 * height,
                              values[2] / 1000 * width, values[3] / 1000 * height]
                elif max(values) <= 1.01:
                    values = [values[0] * width, values[1] * height, values[2] * width, values[3] * height]
                elif max(values) <= 1000 and (width >= 1000 or height >= 1000):
                    values = [values[0] / 1000 * width, values[1] / 1000 * height,
                              values[2] / 1000 * width, values[3] / 1000 * height]
                x1, y1, x2, y2 = values
                x1, x2 = sorted((max(0, min(width, x1)), max(0, min(width, x2))))
                y1, y2 = sorted((max(0, min(height, y1)), max(0, min(height, y2))))
                confidence = float(match.group(5)) if match.lastindex and match.lastindex >= 5 and match.group(5) else 0.0
                if confidence > 1:
                    confidence /= 100
                box_area = (x2 - x1) * (y2 - y1)
                if x2 > x1 and y2 > y1 and box_area >= width * height * 0.01:
                    found.append({"label": label, "confidence": round(confidence, 4),
                                  "coordinates": {"x1": round(x1, 2), "y1": round(y1, 2),
                                                  "x2": round(x2, 2), "y2": round(y2, 2)}})
            if found:
                break
        return LocateProcessor._deduplicate(found)

    @staticmethod
    def _deduplicate(detections: list[dict], iou_threshold: float = 0.5) -> list[dict]:
        kept: list[dict] = []
        for candidate in detections:
            box = candidate["coordinates"]
            duplicate = False
            for existing in kept:
                other = existing["coordinates"]
                ix1, iy1 = max(box["x1"], other["x1"]), max(box["y1"], other["y1"])
                ix2, iy2 = min(box["x2"], other["x2"]), min(box["y2"], other["y2"])
                intersection = max(0.0, ix2 - ix1) * max(0.0, iy2 - iy1)
                area_a = (box["x2"] - box["x1"]) * (box["y2"] - box["y1"])
                area_b = (other["x2"] - other["x1"]) * (other["y2"] - other["y1"])
                union = area_a + area_b - intersection
                if union > 0 and intersection / union >= iou_threshold:
                    duplicate = True
                    break
            if not duplicate:
                kept.append(candidate)
        return kept
