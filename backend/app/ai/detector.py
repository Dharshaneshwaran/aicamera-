from __future__ import annotations

import logging
import time
from typing import Any, Dict, List, Optional, Tuple

import cv2
import numpy as np

from app.core.config import settings

logger = logging.getLogger(__name__)


class YOLODetector:
    def __init__(self, model_path: Optional[str] = None):
        self.model_path = model_path or settings.yolo_model_full_path
        self.model = None
        self.confidence_threshold = settings.YOLO_CONFIDENCE_THRESHOLD
        self._load_model()

    def _load_model(self) -> None:
        try:
            from ultralytics import YOLO
            self.model = YOLO(self.model_path)
            logger.info(
                "YOLO model loaded successfully",
                extra={"model_path": self.model_path},
            )
        except Exception as e:
            logger.error("Failed to load YOLO model", extra={"error": str(e)})
            raise

    def detect(self, frame: np.ndarray) -> List[Dict[str, Any]]:
        if self.model is None:
            return []

        results = self.model(frame, verbose=False)
        detections = []

        for result in results:
            boxes = result.boxes
            if boxes is None:
                continue

            for i in range(len(boxes)):
                conf = float(boxes.conf[i])
                if conf < self.confidence_threshold:
                    continue

                cls_id = int(boxes.cls[i])
                cls_name = result.names[cls_id] if result.names else str(cls_id)

                if cls_name.lower() != "person":
                    continue

                x1, y1, x2, y2 = map(int, boxes.xyxy[i].tolist())
                detections.append({
                    "bbox": [x1, y1, x2, y2],
                    "confidence": conf,
                    "class_id": cls_id,
                    "class_name": cls_name,
                })

        return detections

    def detect_persons(self, frame: np.ndarray) -> List[Dict[str, Any]]:
        return self.detect(frame)

    def get_person_count(self, frame: np.ndarray) -> int:
        return len(self.detect(frame))


class MediaPipePoseEstimator:
    def __init__(self):
        self.pose = None
        self._load_model()

    def _load_model(self) -> None:
        try:
            import mediapipe as mp
            self.mp_pose = mp.solutions.pose
            self.pose = self.mp_pose.Pose(
                static_image_mode=False,
                model_complexity=settings.MEDIAPIPE_MODEL_COMPLEXITY,
                smooth_landmarks=True,
                enable_segmentation=False,
                min_detection_confidence=0.5,
                min_tracking_confidence=0.5,
            )
            logger.info("MediaPipe Pose model loaded successfully")
        except Exception as e:
            logger.error(
                "Failed to load MediaPipe Pose model",
                extra={"error": str(e)},
            )
            self.pose = None

    def estimate(self, frame: np.ndarray) -> Optional[Dict[str, Any]]:
        if self.pose is None:
            return None

        rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        results = self.pose.process(rgb_frame)

        if results.pose_landmarks is None:
            return None

        landmarks = []
        for lm in results.pose_landmarks.landmark:
            landmarks.append({
                "x": lm.x,
                "y": lm.y,
                "z": lm.z,
                "visibility": lm.visibility,
            })

        world_landmarks = []
        if results.pose_world_landmarks:
            for lm in results.pose_world_landmarks.landmark:
                world_landmarks.append({
                    "x": lm.x,
                    "y": lm.y,
                    "z": lm.z,
                    "visibility": lm.visibility,
                })

        return {
            "landmarks": landmarks,
            "world_landmarks": world_landmarks,
            "pose_score": results.pose_landmarks.landmark[0].visibility
            if results.pose_landmarks
            else 0.0,
        }

    def close(self) -> None:
        if self.pose:
            self.pose.close()
