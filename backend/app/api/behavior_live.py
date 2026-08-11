from __future__ import annotations

import asyncio
import os
from collections import deque
from dataclasses import dataclass, field
from math import atan2, degrees, hypot
from pathlib import Path
from threading import Lock
from time import monotonic

import cv2
import mediapipe as mp
import numpy as np
import torch
from fastapi import APIRouter, File, HTTPException, UploadFile
from ultralytics import YOLO

router = APIRouter(prefix="/behavior-analysis", tags=["Behavior Detection"])

Box = tuple[float, float, float, float]


@dataclass
class TrackState:
    """Small in-memory tracker for stable IDs between sampled camera frames."""

    track_id: int
    box: Box
    last_seen: float
    previous_hip: tuple[float, float] | None = None
    previous_time: float | None = None
    movements: deque[float] = field(default_factory=lambda: deque(maxlen=30))
    sways: deque[float] = field(default_factory=lambda: deque(maxlen=30))


class MultiPersonPoseTracker:
    """YOLO person detection plus one MediaPipe pose pass for each detected person."""

    _TRACK_TTL_SECONDS = 12.0
    _MATCH_IOU = 0.18

    def __init__(self) -> None:
        self.pose = mp.solutions.pose.Pose(
            static_image_mode=True,
            model_complexity=1,
            min_detection_confidence=0.4,
        )
        self.model: YOLO | None = None
        self.device: int | str = 0 if torch.cuda.is_available() else "cpu"
        self.lock = Lock()
        self.tracks: dict[int, TrackState] = {}
        self.next_track_id = 1
        self.confidence_threshold = float(os.getenv("BEHAVIOR_YOLO_CONFIDENCE", "0.25"))
        self.max_people = max(1, min(int(os.getenv("BEHAVIOR_MAX_PEOPLE", "6")), 12))

    def _model_path(self) -> str:
        configured = os.getenv("BEHAVIOR_YOLO_MODEL")
        backend_root = Path(__file__).resolve().parents[2]
        candidates = [
            Path(configured).expanduser() if configured else None,
            backend_root / "models" / "yolov8n.pt",
            backend_root.parent / "yolov8n.pt",
        ]
        for candidate in candidates:
            if candidate and candidate.is_file():
                return str(candidate)
        # Ultralytics downloads this small model only if no configured local model exists.
        return "yolov8n.pt"

    def _ensure_model(self) -> YOLO:
        if self.model is None:
            self.model = YOLO(self._model_path())
        return self.model

    def _detect_people(self, frame: np.ndarray) -> list[tuple[Box, float]]:
        prediction = self._ensure_model().predict(
            frame,
            classes=[0],  # COCO class 0 is person.
            conf=self.confidence_threshold,
            imgsz=640,
            max_det=self.max_people,
            device=self.device,
            verbose=False,
        )[0]
        if prediction.boxes is None:
            return []

        height, width = frame.shape[:2]
        detections: list[tuple[Box, float]] = []
        for candidate in prediction.boxes:
            x1, y1, x2, y2 = (float(value) for value in candidate.xyxy[0].detach().cpu().tolist())
            box = _clip_box((x1, y1, x2, y2), width, height)
            if box is None:
                continue
            confidence = float(candidate.conf[0].detach().cpu())
            detections.append((box, confidence))
        return detections

    def _assign_tracks(self, detections: list[tuple[Box, float]], now: float) -> list[tuple[TrackState, Box, float]]:
        for track_id, track in list(self.tracks.items()):
            if now - track.last_seen > self._TRACK_TTL_SECONDS:
                del self.tracks[track_id]

        candidates = [
            (_iou(box, track.box), detection_index, track_id)
            for detection_index, (box, _) in enumerate(detections)
            for track_id, track in self.tracks.items()
        ]
        assignment: dict[int, int] = {}
        used_tracks: set[int] = set()
        for overlap, detection_index, track_id in sorted(candidates, reverse=True):
            if overlap < self._MATCH_IOU or detection_index in assignment or track_id in used_tracks:
                continue
            assignment[detection_index] = track_id
            used_tracks.add(track_id)

        matches: list[tuple[TrackState, Box, float]] = []
        for detection_index, (box, confidence) in enumerate(detections):
            track_id = assignment.get(detection_index)
            if track_id is None:
                track_id = self.next_track_id
                self.next_track_id += 1
                self.tracks[track_id] = TrackState(track_id=track_id, box=box, last_seen=now)
            track = self.tracks[track_id]
            track.box = box
            track.last_seen = now
            matches.append((track, box, confidence))
        return matches

    def _pose_landmarks(self, frame: np.ndarray, box: Box) -> list[tuple[float, float, float]]:
        height, width = frame.shape[:2]
        x1, y1, x2, y2 = box
        padding_x = int((x2 - x1) * 0.08)
        padding_y = int((y2 - y1) * 0.08)
        left = max(0, int(x1) - padding_x)
        top = max(0, int(y1) - padding_y)
        right = min(width, int(x2) + padding_x)
        bottom = min(height, int(y2) + padding_y)
        crop = frame[top:bottom, left:right]
        if crop.size == 0:
            return []

        output = self.pose.process(cv2.cvtColor(crop, cv2.COLOR_BGR2RGB))
        if not output.pose_landmarks:
            return []

        crop_height, crop_width = crop.shape[:2]
        return [
            (
                float(np.clip(left + landmark.x * crop_width, 0, width - 1)),
                float(np.clip(top + landmark.y * crop_height, 0, height - 1)),
                float(landmark.visibility),
            )
            for landmark in output.pose_landmarks.landmark
        ]

    def _metrics(self, track: TrackState, landmarks: list[tuple[float, float, float]], frame_height: int, now: float) -> dict:
        if len(landmarks) < 29:
            return {
                "walking_speed": 0.0,
                "body_sway": 0.0,
                "balance_score": 0.0,
                "step_length": 0.0,
                "arm_swing": 0.0,
                "movement_stability": 0.0,
                "fall_detected": False,
                "running_detected": False,
                "posture": "Pose unavailable",
                "pose_detected": False,
            }

        visible = [(x, y) for x, y, visibility in landmarks if visibility > 0.45]
        if not visible:
            return self._metrics(track, [], frame_height, now)

        xs, ys = zip(*visible)
        body_height = max(max(ys) - min(ys), 1.0)
        hip = _midpoint(landmarks[23], landmarks[24])
        shoulder = _midpoint(landmarks[11], landmarks[12])
        ankle = _midpoint(landmarks[27], landmarks[28])
        elapsed = max(now - (track.previous_time or now), 0.05)
        speed = _distance(hip, track.previous_hip) / body_height / elapsed if track.previous_hip else 0.0
        if track.previous_hip:
            track.movements.append(speed)
            track.sways.append(abs(hip[0] - track.previous_hip[0]) / body_height)
        track.previous_hip = hip
        track.previous_time = now

        torso_angle = abs(degrees(atan2(hip[1] - shoulder[1], hip[0] - shoulder[0])) - 90)
        step_length = _distance(landmarks[27], landmarks[28]) / body_height
        arm_swing = (
            _distance(landmarks[15], landmarks[11]) + _distance(landmarks[16], landmarks[12])
        ) / (2 * body_height)
        balance = max(0.0, 100 - abs(hip[0] - ankle[0]) / body_height * 180)
        stability = max(0.0, 100 - (float(np.std(track.movements)) if len(track.movements) > 2 else 0) * 120)
        falling = torso_angle > 52 and hip[1] / frame_height > 0.48
        sitting = abs(landmarks[25][1] - landmarks[23][1]) / body_height < 0.2
        running = speed > 0.55
        return {
            "walking_speed": round(speed, 3),
            "body_sway": round(float(np.mean(track.sways)) * 100 if track.sways else 0, 2),
            "balance_score": round(balance, 1),
            "step_length": round(step_length, 3),
            "arm_swing": round(arm_swing, 3),
            "movement_stability": round(stability, 1),
            "fall_detected": falling,
            "running_detected": running,
            "posture": "Sitting" if sitting else "Standing",
            "pose_detected": True,
        }

    def analyze(self, frame: np.ndarray) -> dict:
        with self.lock:
            height, width = frame.shape[:2]
            now = monotonic()
            try:
                detections = self._detect_people(frame)
            except Exception as exc:  # Keep the camera UI responsive if a model is missing or misconfigured.
                return {
                    "detected": False,
                    "people": [],
                    "frame": {"width": width, "height": height},
                    "mode": "YOLOv8 multi-person unavailable",
                    "detail": str(exc),
                }

            now = monotonic()
            matches = self._assign_tracks(detections, now)
            people: list[dict] = []
            for track, box, detector_confidence in matches:
                landmarks = self._pose_landmarks(frame, box)
                metrics = self._metrics(track, landmarks, height, now)
                if metrics["fall_detected"]:
                    behavior, risk_level = "Falling", "critical"
                elif metrics["running_detected"]:
                    behavior, risk_level = "Running", "medium"
                elif metrics["posture"] == "Sitting":
                    behavior, risk_level = "Sitting", "low"
                elif not metrics["pose_detected"]:
                    behavior, risk_level = "Person detected", "low"
                else:
                    behavior, risk_level = "Normal", "low"

                visible = [visibility for _, _, visibility in landmarks if visibility > 0.0]
                pose_confidence = float(np.mean(visible)) if visible else detector_confidence
                people.append(
                    {
                        "tracking_id": f"TRK-{track.track_id:03d}",
                        "confidence": round((detector_confidence + pose_confidence) / 2, 2),
                        "behavior": behavior,
                        "risk_level": risk_level,
                        "box": {"x1": round(box[0]), "y1": round(box[1]), "x2": round(box[2]), "y2": round(box[3])},
                        "landmarks": [
                            {"x": round(x, 1), "y": round(y, 1), "visibility": round(visibility, 2)}
                            for x, y, visibility in landmarks
                        ],
                        "metrics": metrics,
                    }
                )

            completed_at = monotonic()
            for track, _, _ in matches:
                track.last_seen = completed_at

            accelerator = "CUDA" if self.device != "cpu" else "CPU"
            return {
                "detected": bool(people),
                "people": people,
                "frame": {"width": width, "height": height},
                "mode": f"YOLOv8 multi-person tracking + MediaPipe Pose ({accelerator})",
            }


def _clip_box(box: Box, width: int, height: int) -> Box | None:
    x1, y1, x2, y2 = box
    clipped = (max(0.0, x1), max(0.0, y1), min(float(width - 1), x2), min(float(height - 1), y2))
    return clipped if clipped[2] - clipped[0] >= 12 and clipped[3] - clipped[1] >= 12 else None


def _iou(first: Box, second: Box) -> float:
    left, top = max(first[0], second[0]), max(first[1], second[1])
    right, bottom = min(first[2], second[2]), min(first[3], second[3])
    intersection = max(0.0, right - left) * max(0.0, bottom - top)
    first_area = max(0.0, first[2] - first[0]) * max(0.0, first[3] - first[1])
    second_area = max(0.0, second[2] - second[0]) * max(0.0, second[3] - second[1])
    return intersection / max(first_area + second_area - intersection, 1.0)


def _midpoint(first: tuple[float, float, float], second: tuple[float, float, float]) -> tuple[float, float]:
    return ((first[0] + second[0]) / 2, (first[1] + second[1]) / 2)


def _distance(first: tuple[float, float] | tuple[float, float, float], second: tuple[float, float] | None) -> float:
    if second is None:
        return 0.0
    return hypot(first[0] - second[0], first[1] - second[1])


TRACKER = MultiPersonPoseTracker()


@router.post("/frame")
async def analyze_behavior_frame(file: UploadFile = File(...)) -> dict:
    frame = cv2.imdecode(np.frombuffer(await file.read(), np.uint8), cv2.IMREAD_COLOR)
    if frame is None:
        raise HTTPException(status_code=422, detail="Invalid camera frame")
    return await asyncio.to_thread(TRACKER.analyze, frame)
