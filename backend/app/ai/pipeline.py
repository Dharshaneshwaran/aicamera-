from __future__ import annotations

import asyncio
import json
import logging
import time
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

import cv2
import numpy as np

from app.ai.detector import MediaPipePoseEstimator, YOLODetector
from app.ai.feature_extractor import FeatureExtractor
from app.core.config import settings

logger = logging.getLogger(__name__)


class AIPipeline:
    def __init__(self):
        self.yolo = YOLODetector()
        self.pose_estimator = MediaPipePoseEstimator()
        self.feature_extractor = FeatureExtractor()
        self.is_running = False
        self.processing_interval = settings.AI_PROCESSING_INTERVAL

    async def process_frame(
        self,
        frame: np.ndarray,
        camera_id: int,
        fps: float = 30.0,
    ) -> Dict[str, Any]:
        start_time = time.time()

        detections = self.yolo.detect_persons(frame)
        person_count = len(detections)

        pose_data = None
        features = {}
        risk_score = None
        risk_level = "low"
        risk_factors = []

        if person_count > 0:
            pose_data = self.pose_estimator.estimate(frame)

            if pose_data and pose_data.get("landmarks"):
                features = self.feature_extractor.extract_features(
                    landmarks=pose_data["landmarks"],
                    world_landmarks=pose_data.get("world_landmarks"),
                    fps=fps,
                )

                risk_score, risk_level, risk_factors = (
                    self.feature_extractor.compute_risk_score(features)
                )

        processing_time = (time.time() - start_time) * 1000

        result = {
            "camera_id": camera_id,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "person_count": person_count,
            "detections": detections,
            "pose_available": pose_data is not None,
            "pose_landmarks": json.dumps(pose_data["landmarks"]) if pose_data else None,
            "pose_world_landmarks": (
                json.dumps(pose_data["world_landmarks"]) if pose_data and pose_data.get("world_landmarks") else None
            ),
            "features": features,
            "risk_score": risk_score,
            "risk_level": risk_level,
            "risk_factors": risk_factors,
            "processing_time_ms": round(processing_time, 2),
            "frame_shape": frame.shape if frame is not None else None,
        }

        logger.debug(
            "Frame processed",
            extra={
                "camera_id": camera_id,
                "persons": person_count,
                "risk_score": risk_score,
                "processing_ms": round(processing_time, 2),
            },
        )

        return result

    async def process_camera_stream(
        self,
        cap: cv2.VideoCapture,
        camera_id: int,
        callback=None,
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
            self.feature_extractor.reset()

    def stop(self) -> None:
        self.is_running = False

    async def cleanup(self) -> None:
        self.stop()
        if self.pose_estimator:
            self.pose_estimator.close()
