from __future__ import annotations

import cv2
import numpy as np
from fastapi import APIRouter, File, HTTPException, UploadFile

router = APIRouter(prefix="/eye-analysis", tags=["Eye Analysis"])


def _box(x: int, y: int, w: int, h: int) -> dict[str, int]:
    return {"x1": x, "y1": y, "x2": x + w, "y2": y + h}


@router.post("/frame")
async def analyze_eye_frame(file: UploadFile = File(...)) -> dict:
    payload = await file.read()
    frame = cv2.imdecode(np.frombuffer(payload, np.uint8), cv2.IMREAD_COLOR)
    if frame is None:
        raise HTTPException(status_code=422, detail="Invalid camera frame")

    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    face_detector = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
    eye_detector = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_eye_tree_eyeglasses.xml")
    faces = face_detector.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(80, 80))
    if len(faces) == 0:
        return {"detected": False, "face": None, "eyes": [], "lighting_quality": round(float(gray.mean()) / 255 * 100, 1)}

    x, y, w, h = max(faces, key=lambda item: item[2] * item[3])
    upper_gray = gray[y:y + int(h * .62), x:x + w]
    detected_eyes = eye_detector.detectMultiScale(upper_gray, scaleFactor=1.08, minNeighbors=6, minSize=(20, 14))
    candidates = sorted(detected_eyes, key=lambda item: item[2] * item[3], reverse=True)[:2]
    candidates.sort(key=lambda item: item[0])
    eyes = []
    for index, (ex, ey, ew, eh) in enumerate(candidates):
        roi = upper_gray[ey:ey + eh, ex:ex + ew]
        blur = cv2.GaussianBlur(roi, (7, 7), 0)
        _, dark = cv2.threshold(blur, max(20, int(np.percentile(blur, 22))), 255, cv2.THRESH_BINARY_INV)
        contours, _ = cv2.findContours(dark, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        pupil = None
        valid = [c for c in contours if 4 <= cv2.contourArea(c) <= ew * eh * .35]
        if valid:
            (px, py), radius = cv2.minEnclosingCircle(max(valid, key=cv2.contourArea))
            pupil = {"x": round(x + ex + px, 1), "y": round(y + ey + py, 1), "diameter_px": round(radius * 2, 1)}
        eyes.append({"side": "left" if index == 0 else "right", "box": _box(x + ex, y + ey, ew, eh), "pupil": pupil})

    confidence = min(.99, .72 + len(eyes) * .12)
    return {
        "detected": True,
        "face": _box(int(x), int(y), int(w), int(h)),
        "eyes": eyes,
        "confidence": round(confidence, 2),
        "lighting_quality": round(float(gray.mean()) / 255 * 100, 1),
        "frame": {"width": int(frame.shape[1]), "height": int(frame.shape[0])},
    }
