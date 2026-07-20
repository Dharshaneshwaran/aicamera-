from __future__ import annotations

import cv2
import numpy as np
from fastapi import APIRouter, File, HTTPException, UploadFile

router = APIRouter(prefix="/eye-analysis", tags=["Eye Analysis"])
FACE = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
FACE_ALT = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_alt2.xml")
EYE = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_eye_tree_eyeglasses.xml")


def _rotate(image: np.ndarray, angle: int) -> np.ndarray:
    if angle == 90:
        return cv2.rotate(image, cv2.ROTATE_90_CLOCKWISE)
    if angle == 180:
        return cv2.rotate(image, cv2.ROTATE_180)
    if angle == 270:
        return cv2.rotate(image, cv2.ROTATE_90_COUNTERCLOCKWISE)
    return image


def _original_point(x: float, y: float, angle: int, width: int, height: int) -> tuple[float, float]:
    if angle == 90:
        return y, height - 1 - x
    if angle == 180:
        return width - 1 - x, height - 1 - y
    if angle == 270:
        return width - 1 - y, x
    return x, y


def _original_box(rect: tuple[int, int, int, int], angle: int, width: int, height: int) -> dict[str, int]:
    x, y, w, h = rect
    points = [_original_point(px, py, angle, width, height) for px, py in ((x, y), (x + w, y), (x, y + h), (x + w, y + h))]
    xs, ys = zip(*points)
    return {"x1": max(0, round(min(xs))), "y1": max(0, round(min(ys))),
            "x2": min(width, round(max(xs))), "y2": min(height, round(max(ys)))}


def _find_face(gray: np.ndarray) -> tuple[int, np.ndarray, tuple[int, int, int, int]] | None:
    candidates = []
    for angle in (0, 90, 270, 180):
        rotated = _rotate(gray, angle)
        enhanced = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8)).apply(rotated)
        minimum = max(48, min(enhanced.shape[:2]) // 8)
        for detector in (FACE, FACE_ALT):
            faces = detector.detectMultiScale(enhanced, scaleFactor=1.08, minNeighbors=4, minSize=(minimum, minimum))
            for rect in faces:
                candidates.append((rect[2] * rect[3], angle, enhanced, tuple(int(v) for v in rect)))
        if candidates:
            break
    if not candidates:
        return None
    _, angle, enhanced, rect = max(candidates, key=lambda item: item[0])
    return angle, enhanced, rect


@router.post("/frame")
async def analyze_eye_frame(file: UploadFile = File(...)) -> dict:
    frame = cv2.imdecode(np.frombuffer(await file.read(), np.uint8), cv2.IMREAD_COLOR)
    if frame is None:
        raise HTTPException(status_code=422, detail="Invalid camera frame")
    original_gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    height, width = original_gray.shape
    found = _find_face(original_gray)
    base = {"lighting_quality": round(float(original_gray.mean()) / 255 * 100, 1),
            "frame": {"width": width, "height": height}}
    if not found:
        return {**base, "detected": False, "face": None, "eyes": [], "orientation": None}

    angle, gray, face_rect = found
    x, y, w, h = face_rect
    upper = gray[y:y + max(1, int(h * .68)), x:x + w]
    minimum_eye = max(12, w // 10)
    detected = EYE.detectMultiScale(upper, scaleFactor=1.06, minNeighbors=4, minSize=(minimum_eye, minimum_eye))
    candidates = [tuple(int(v) for v in item) for item in detected if item[1] < h * .48]
    candidates = sorted(candidates, key=lambda item: item[2] * item[3], reverse=True)[:2]
    candidates.sort(key=lambda item: item[0])
    eyes = []
    for index, (ex, ey, ew, eh) in enumerate(candidates):
        absolute = (x + ex, y + ey, ew, eh)
        roi = upper[ey:ey + eh, ex:ex + ew]
        blur = cv2.GaussianBlur(roi, (7, 7), 0)
        _, dark = cv2.threshold(blur, int(np.percentile(blur, 18)), 255, cv2.THRESH_BINARY_INV)
        contours, _ = cv2.findContours(dark, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        valid = [c for c in contours if 3 <= cv2.contourArea(c) <= ew * eh * .28]
        pupil = None
        if valid:
            (px, py), radius = cv2.minEnclosingCircle(max(valid, key=cv2.contourArea))
            ox, oy = _original_point(x + ex + px, y + ey + py, angle, width, height)
            pupil = {"x": round(ox, 1), "y": round(oy, 1), "diameter_px": round(radius * 2, 1)}
        eyes.append({"side": "left" if index == 0 else "right", "box": _original_box(absolute, angle, width, height), "pupil": pupil})

    return {**base, "detected": True, "face": _original_box(face_rect, angle, width, height), "eyes": eyes,
            "confidence": round(min(.98, .68 + len(eyes) * .14), 2), "orientation": angle}
