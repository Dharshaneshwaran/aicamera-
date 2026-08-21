from __future__ import annotations

import asyncio
from collections import deque
from math import hypot
from threading import Lock
from time import monotonic
from app.utils.gaze_metrics import gaze_direction_from_eye, gaze_stability_from_movements
from app.utils.risk_analyzer import analyze as analyze_risk

import cv2
import mediapipe as mp
import numpy as np
from fastapi import APIRouter, File, HTTPException, UploadFile

router = APIRouter(prefix="/eye-analysis", tags=["Eye Analysis"])
LEFT_EAR = (33, 160, 158, 133, 153, 144)
RIGHT_EAR = (362, 385, 387, 263, 373, 380)
LEFT_IRIS = (468, 469, 470, 471, 472)
RIGHT_IRIS = (473, 474, 475, 476, 477)


def _distance(a: tuple[float, float], b: tuple[float, float]) -> float:
    return hypot(a[0] - b[0], a[1] - b[1])


def _ear(points: list[tuple[float, float]], ids: tuple[int, ...]) -> float:
    horizontal = max(_distance(points[ids[0]], points[ids[3]]), 1e-6)
    return (_distance(points[ids[1]], points[ids[5]]) + _distance(points[ids[2]], points[ids[4]])) / (2 * horizontal)


def _rotate(frame: np.ndarray, angle: int) -> np.ndarray:
    return frame if angle == 0 else cv2.rotate(frame, {90: cv2.ROTATE_90_CLOCKWISE, 180: cv2.ROTATE_180, 270: cv2.ROTATE_90_COUNTERCLOCKWISE}[angle])


def _original_point(x: float, y: float, angle: int, width: int, height: int) -> tuple[float, float]:
    if angle == 90: return y, height - 1 - x
    if angle == 180: return width - 1 - x, height - 1 - y
    if angle == 270: return width - 1 - y, x
    return x, y


class EyeTracker:
    def __init__(self) -> None:
        self.mesh = mp.solutions.face_mesh.FaceMesh(static_image_mode=False, max_num_faces=1,
            refine_landmarks=True, min_detection_confidence=.5, min_tracking_confidence=.5)
        self.lock = Lock()
        self.started = monotonic()
        self.blinks: deque[float] = deque()
        self.closed_since: float | None = None
        self.was_closed = False
        self.previous_iris: tuple[float, float] | None = None
        self.movements: deque[float] = deque(maxlen=40)

    def analyze(self, frame: np.ndarray) -> dict:
        with self.lock:
            return self._analyze(frame)

    def _analyze(self, frame: np.ndarray) -> dict:
        height, width = frame.shape[:2]
        result = None
        angle = 0
        rotated = frame
        for candidate in (0, 90, 270, 180):
            rotated = _rotate(frame, candidate)
            result = self.mesh.process(cv2.cvtColor(rotated, cv2.COLOR_BGR2RGB))
            if result.multi_face_landmarks:
                angle = candidate
                break
        lighting = round(float(cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY).mean()) / 255 * 100, 1)
        base = {"lighting_quality": lighting, "frame": {"width": width, "height": height}}
        if not result or not result.multi_face_landmarks:
            self.closed_since = None
            self.was_closed = False
            return {**base, "detected": False, "face": None, "eyes": [], "metrics": None, "orientation": None}

        rh, rw = rotated.shape[:2]
        rotated_points = [(lm.x * rw, lm.y * rh) for lm in result.multi_face_landmarks[0].landmark]
        points = [_original_point(x, y, angle, width, height) for x, y in rotated_points]
        xs, ys = zip(*points[:468])
        face_width = max(xs) - min(xs)
        face = {"x1": round(min(xs)), "y1": round(min(ys)), "x2": round(max(xs)), "y2": round(max(ys))}
        left_ear, right_ear = _ear(points, LEFT_EAR), _ear(points, RIGHT_EAR)
        average_ear = (left_ear + right_ear) / 2
        now = monotonic()
        closed = average_ear < .205
        if closed and not self.was_closed:
            self.closed_since = now
        if not closed and self.was_closed and self.closed_since is not None:
            duration = now - self.closed_since
            if .06 <= duration <= 1.2:
                self.blinks.append(now)
            self.closed_since = None
        self.was_closed = closed
        while self.blinks and self.blinks[0] < now - 60:
            self.blinks.popleft()
        elapsed_minutes = max((now - self.started) / 60, 1 / 6)
        blink_rate = round(len(self.blinks) / min(elapsed_minutes, 1), 1)
        closure_duration = round(now - self.closed_since, 2) if self.closed_since else 0.0

        eyes = []
        iris_centers = []
        diameters = []
        for side, eye_ids, iris_ids in (("left", LEFT_EAR, LEFT_IRIS), ("right", RIGHT_EAR, RIGHT_IRIS)):
            eye_points = [points[i] for i in eye_ids]
            iris_points = [points[i] for i in iris_ids]
            ix = sum(p[0] for p in iris_points) / len(iris_points)
            iy = sum(p[1] for p in iris_points) / len(iris_points)
            diameter = max(_distance(iris_points[1], iris_points[3]), _distance(iris_points[2], iris_points[4]))
            iris_centers.append((ix, iy)); diameters.append(diameter)
            margin = max(4, diameter)
            exs, eys = zip(*eye_points)
            eyes.append({"side": side, "box": {"x1": round(min(exs) - margin), "y1": round(min(eys) - margin), "x2": round(max(exs) + margin), "y2": round(max(eys) + margin)},
                         "pupil": {"x": round(ix, 1), "y": round(iy, 1), "diameter_px": round(diameter, 1)}})

        iris_mid = ((iris_centers[0][0] + iris_centers[1][0]) / 2, (iris_centers[0][1] + iris_centers[1][1]) / 2)
        if self.previous_iris:
            self.movements.append(_distance(iris_mid, self.previous_iris) / max(face_width, 1))
        self.previous_iris = iris_mid
        movement = float(np.mean(self.movements)) if self.movements else 0.0
        # use helper to compute stability
        stability = gaze_stability_from_movements(list(self.movements))
        # determine gaze direction using iris center and eye boxes (prefer vertical if present)
        # pick left eye for coarse gaze
        gaze = 'Center'
        try:
            left_eye = eyes[0]
            if left_eye.get('pupil'):
                gaze = gaze_direction_from_eye((left_eye['pupil']['x'], left_eye['pupil']['y']), left_eye['box'])
        except Exception:
            gaze = 'Center'
        symmetry = round(min(diameters) / max(max(diameters), 1e-6) * 100, 1)
        status = "Eyes Closed" if closed else "Possible Fatigue" if closure_duration > 1.5 or (now - self.started > 20 and blink_rate > 30) else "Looking Away" if gaze != "Center" else "Normal"
        metrics = {"blink_rate": blink_rate, "blink_count": len(self.blinks), "eye_closure_duration": closure_duration,
               "eyes_closed": closed, "eye_aspect_ratio": round(average_ear, 3), "gaze_direction": gaze,
               "movement_stability": stability, "pupil_symmetry": symmetry,
               "pupil_diameter_px": round(sum(diameters) / len(diameters), 1), "session_seconds": round(now - self.started, 1),
               "status": status}
        try:
            risk = analyze_risk(metrics)
            metrics['risk_score'] = risk['score']
            metrics['risk_level'] = risk['level']
            metrics['risk_breakdown'] = risk['breakdown']
            metrics['risk_disclaimer'] = risk['disclaimer']
        except Exception:
            # on any error computing risk, ensure we don't crash the analysis
            pass
        return {**base, "detected": True, "face": face, "eyes": eyes, "confidence": .95, "orientation": angle, "metrics": metrics}


TRACKER = EyeTracker()


@router.post("/frame")
async def analyze_eye_frame(file: UploadFile = File(...)) -> dict:
    frame = cv2.imdecode(np.frombuffer(await file.read(), np.uint8), cv2.IMREAD_COLOR)
    if frame is None:
        raise HTTPException(status_code=422, detail="Invalid camera frame")
    return await asyncio.to_thread(TRACKER.analyze, frame)
