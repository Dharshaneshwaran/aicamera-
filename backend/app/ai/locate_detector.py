from __future__ import annotations

import asyncio
import base64
import json
import logging
import re
import time
from typing import Any, Dict, List, Optional

import cv2
import httpx
import numpy as np

from app.core.config import settings

logger = logging.getLogger(__name__)


class LocateAnythingDetector:
    def __init__(self, api_url: Optional[str] = None):
        self.api_url = api_url or settings.SGLANG_API_URL
        self.model = settings.SGLANG_MODEL_PATH
        self.client = httpx.AsyncClient(timeout=60.0, limits=httpx.Limits(max_keepalive_connections=5))
        self._ready = False

    async def _ensure_ready(self) -> None:
        if self._ready:
            return
        try:
            resp = await self.client.get(f"{self.api_url}/v1/models", timeout=10.0)
            resp.raise_for_status()
            self._ready = True
            logger.info("SGLang server is ready", extra={"api_url": self.api_url})
        except Exception as e:
            logger.warning("SGLang server not ready yet", extra={"error": str(e)})
            raise RuntimeError(f"SGLang server at {self.api_url} is not reachable") from e

    def _encode_frame(self, frame: np.ndarray, quality: int = 85) -> str:
        success, buffer = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, quality])
        if not success:
            raise ValueError("Failed to encode frame as JPEG")
        return base64.b64encode(buffer).decode("utf-8")

    async def detect(
        self,
        frame: np.ndarray,
        prompt: str = "Detect and locate all people in this image. Return bounding boxes.",
    ) -> List[Dict[str, Any]]:
        await self._ensure_ready()
        start = time.time()
        b64 = self._encode_frame(frame)

        payload = {
            "model": self.model,
            "messages": [
                {
                    "role": "user",
                    "content": [
                        {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{b64}"}},
                        {"type": "text", "text": prompt},
                    ],
                }
            ],
            "max_tokens": 1024,
            "temperature": 0.0,
        }

        try:
            resp = await self.client.post(
                f"{self.api_url}/v1/chat/completions",
                json=payload,
            )
            resp.raise_for_status()
            data = resp.json()
            content = data["choices"][0]["message"]["content"]
        except Exception as e:
            logger.error("SGLang inference failed", extra={"error": str(e)})
            return []

        detections = self._parse_response(content, frame.shape)
        elapsed = (time.time() - start) * 1000
        logger.debug(
            "Frame processed by LocateAnything",
            extra={"detections": len(detections), "processing_ms": round(elapsed, 2)},
        )
        return detections

    def _parse_response(self, content: str, shape: tuple) -> List[Dict[str, Any]]:
        h, w = shape[:2]
        detections: List[Dict[str, Any]] = []

        boxes = self._extract_boxes(content, w, h)

        for cls_name, conf, (x1, y1, x2, y2) in boxes:
            detections.append({
                "bbox": [int(x1), int(y1), int(x2), int(y2)],
                "confidence": round(float(conf), 4),
                "class_name": cls_name,
            })

        return detections

    def _extract_boxes(
        self, content: str, img_w: int, img_h: int
    ) -> List[tuple]:
        boxes: List[tuple] = []

        patterns = [
            r'\[(\d+\.?\d*)\s*,\s*(\d+\.?\d*)\s*,\s*(\d+\.?\d*)\s*,\s*(\d+\.?\d*)\]',
            r'\((\d+\.?\d*)\s*,\s*(\d+\.?\d*)\s*,\s*(\d+\.?\d*)\s*,\s*(\d+\.?\d*)\)',
            r'bbox[:\s]*\[(\d+\.?\d*)\s*,\s*(\d+\.?\d*)\s*,\s*(\d+\.?\d*)\s*,\s*(\d+\.?\d*)\]',
            r'box[:\s]*\[(\d+\.?\d*)\s*,\s*(\d+\.?\d*)\s*,\s*(\d+\.?\d*)\s*,\s*(\d+\.?\d*)\]',
        ]

        for pat in patterns:
            matches = re.findall(pat, content, re.IGNORECASE)
            for m in matches:
                x1, y1, x2, y2 = map(float, m)
                x1 = max(0, min(x1, img_w - 1))
                y1 = max(0, min(y1, img_h - 1))
                x2 = max(0, min(x2, img_w - 1))
                y2 = max(0, min(y2, img_h - 1))
                if x2 <= x1 or y2 <= y1:
                    continue
                boxes.append(("person", 0.85, (x1, y1, x2, y2)))

        if not boxes:
            lines = content.strip().split("\n")
            for line in lines:
                nums = re.findall(r"\d+\.?\d*", line)
                if len(nums) >= 4:
                    try:
                        vals = list(map(float, nums[:4]))
                        x1, y1, x2, y2 = vals
                        if x2 <= x1 or y2 <= y1:
                            continue
                        boxes.append(("person", 0.8, (x1, y1, x2, y2)))
                    except ValueError:
                        continue

        return boxes

    async def detect_persons(self, frame: np.ndarray) -> List[Dict[str, Any]]:
        return await self.detect(frame, prompt=settings.SGLANG_DETECTION_PROMPT)

    async def get_person_count(self, frame: np.ndarray) -> int:
        detections = await self.detect_persons(frame)
        return len(detections)

    async def close(self) -> None:
        await self.client.aclose()
        self._ready = False
