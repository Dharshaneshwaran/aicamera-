from __future__ import annotations

import asyncio
import json
import logging
import time
from datetime import datetime, timezone
from typing import Any, Callable, Dict, List, Optional

import cv2
import numpy as np

from app.ai.locate_detector import LocateAnythingDetector
from app.core.config import settings

logger = logging.getLogger(__name__)


class AIPipeline:
    def __init__(self):
        self.detector = LocateAnythingDetector()
        self.is_running = False
        self.processing_interval = settings.AI_PROCESSING_INTERVAL

    async def process_frame(
        self,
        frame: np.ndarray,
        camera_id: int,
        fps: float = 30.0,
    ) -> Dict[str, Any]:
        start_time = time.time()

        detections = await self.detector.detect_persons(frame)
        person_count = len(detections)

        avg_confidence = 0.0
        if detections:
            avg_confidence = sum(d["confidence"] for d in detections) / len(detections)

        risk_score = round((1.0 - avg_confidence) * 100, 2) if avg_confidence > 0 else None
        risk_factors = []
        if risk_score is not None and risk_score >= settings.RISK_SCORE_HIGH_THRESHOLD:
            risk_factors.append("low_detection_confidence")
        if person_count == 0:
            risk_factors.append("no_persons_detected")

        risk_level = "low"
        if risk_score is not None:
            if risk_score >= settings.RISK_SCORE_HIGH_THRESHOLD:
                risk_level = "high"
            elif risk_score >= settings.RISK_SCORE_MEDIUM_THRESHOLD:
                risk_level = "medium"

        processing_time = (time.time() - start_time) * 1000

        result = {
            "camera_id": camera_id,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "person_count": person_count,
            "detections": detections,
            "avg_confidence": round(avg_confidence, 4),
            "risk_score": risk_score,
            "risk_level": risk_level,
            "risk_factors": risk_factors,
            "processing_time_ms": round(processing_time, 2),
            "frame_shape": list(frame.shape) if frame is not None else None,
        }

        logger.debug(
            "Frame processed by LocateAnything pipeline",
            extra={
                "camera_id": camera_id,
                "persons": person_count,
                "avg_confidence": avg_confidence,
                "risk_score": risk_score,
                "processing_ms": round(processing_time, 2),
            },
        )

        return result

    async def process_camera_stream(
        self,
        cap: cv2.VideoCapture,
        camera_id: int,
        callback: Optional[Callable] = None,
    ) -> None:
        self.is_running = True
        frame_count = 0
        fps = cap.get(cv2.CAP_PROP_FPS) or 30.0

        try:
            while self.is_running:
                ret, frame = cap.read()
                if not ret:
                    logger.warning(
                        "Failed to read frame from camera",
                        extra={"camera_id": camera_id},
                    )
                    await asyncio.sleep(0.1)
                    continue

                frame_count += 1

                if frame_count % max(1, int(fps * self.processing_interval)) != 0:
                    continue

                result = await self.process_frame(frame, camera_id, fps)

                if callback:
                    await callback(result)

                await asyncio.sleep(0.01)

        except asyncio.CancelledError:
            logger.info(
                "Camera stream processing cancelled",
                extra={"camera_id": camera_id},
            )
        except Exception as e:
            logger.error(
                "Error processing camera stream",
                extra={"camera_id": camera_id, "error": str(e)},
            )
        finally:
            self.is_running = False

    def stop(self) -> None:
        self.is_running = False

    async def cleanup(self) -> None:
        self.stop()
        await self.detector.close()
