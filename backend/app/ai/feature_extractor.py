from __future__ import annotations

import json
import logging
import math
from typing import Any, Dict, List, Optional, Tuple

import numpy as np

logger = logging.getLogger(__name__)

LEFT_SHOULDER = 11
RIGHT_SHOULDER = 12
LEFT_ELBOW = 13
RIGHT_ELBOW = 14
LEFT_WRIST = 15
RIGHT_WRIST = 16
LEFT_HIP = 23
RIGHT_HIP = 24
LEFT_KNEE = 25
RIGHT_KNEE = 26
LEFT_ANKLE = 27
RIGHT_ANKLE = 28
LEFT_HEEL = 29
RIGHT_HEEL = 31
LEFT_FOOT_INDEX = 31
RIGHT_FOOT_INDEX = 32
NOSE = 0


class FeatureExtractor:
    def __init__(self):
        self.previous_landmarks: Optional[Dict[str, Any]] = None
        self.frame_count = 0
        self.positions_history: List[Dict[str, Any]] = []

    def extract_features(
        self,
        landmarks: List[Dict[str, Any]],
        world_landmarks: Optional[List[Dict[str, Any]]] = None,
        fps: float = 30.0,
    ) -> Dict[str, Any]:
        self.frame_count += 1

        features: Dict[str, Any] = {
            "walking_speed": 0.0,
            "body_sway": 0.0,
            "arm_swing": 0.0,
            "step_length": 0.0,
            "balance_score": 1.0,
            "movement_stability": 1.0,
            "anomaly_flags": [],
        }

        if not landmarks or len(landmarks) < 33:
            return features

        wl = world_landmarks or landmarks

        features["walking_speed"] = self._compute_walking_speed(wl, fps)
        features["body_sway"] = self._compute_body_sway(wl)
        features["arm_swing"] = self._compute_arm_swing(landmarks)
        features["step_length"] = self._compute_step_length(wl)
        features["balance_score"] = self._compute_balance_score(wl)
        features["movement_stability"] = self._compute_movement_stability(wl, fps)
        features["anomaly_flags"] = self._detect_anomalies(features)

        self.previous_landmarks = landmarks
        self.positions_history.append({
            "frame": self.frame_count,
            "hip_center": self._get_hip_center(wl),
            "features": features,
        })

        if len(self.positions_history) > 300:
            self.positions_history.pop(0)

        return features

    def _compute_walking_speed(
        self,
        world_landmarks: List[Dict[str, Any]],
        fps: float,
    ) -> float:
        if not self.previous_landmarks:
            return 0.0

        try:
            current_hip = self._get_hip_center(world_landmarks)
            prev_world = getattr(self, "_prev_world", None)
            if prev_world is None:
                self._prev_world = world_landmarks
                return 0.0

            prev_hip = self._get_hip_center(prev_world)
            self._prev_world = world_landmarks

            dx = current_hip["x"] - prev_hip["x"]
            dz = current_hip["z"] - prev_hip["z"]
            distance = math.sqrt(dx**2 + dz**2)

            speed = distance * fps
            return round(abs(speed), 4)
        except Exception:
            return 0.0

    def _compute_body_sway(
        self,
        world_landmarks: List[Dict[str, Any]],
    ) -> float:
        try:
            left_shoulder = world_landmarks[LEFT_SHOULDER]
            right_shoulder = world_landmarks[RIGHT_SHOULDER]
            left_hip = world_landmarks[LEFT_HIP]
            right_hip = world_landmarks[RIGHT_HIP]

            shoulder_center_x = (left_shoulder["x"] + right_shoulder["x"]) / 2
            hip_center_x = (left_hip["x"] + right_hip["x"]) / 2

            sway = abs(shoulder_center_x - hip_center_x)
            return round(sway, 4)
        except Exception:
            return 0.0

    def _compute_arm_swing(self, landmarks: List[Dict[str, Any]]) -> float:
        try:
            left_wrist = landmarks[LEFT_WRIST]
            left_hip = landmarks[LEFT_HIP]
            right_wrist = landmarks[RIGHT_WRIST]
            right_hip = landmarks[RIGHT_HIP]

            left_swing = abs(left_wrist["y"] - left_hip["y"])
            right_swing = abs(right_wrist["y"] - right_hip["y"])

            return round((left_swing + right_swing) / 2, 4)
        except Exception:
            return 0.0

    def _compute_step_length(
        self,
        world_landmarks: List[Dict[str, Any]],
    ) -> float:
        try:
            left_heel = world_landmarks[LEFT_HEEL]
            right_heel = world_landmarks[RIGHT_HEEL]

            dx = abs(left_heel["x"] - right_heel["x"])
            dz = abs(left_heel["z"] - right_heel["z"])
            step = math.sqrt(dx**2 + dz**2)
            return round(step, 4)
        except Exception:
            return 0.0

    def _compute_balance_score(
        self,
        world_landmarks: List[Dict[str, Any]],
    ) -> float:
        try:
            nose = world_landmarks[NOSE]
            left_ankle = world_landmarks[LEFT_ANKLE]
            right_ankle = world_landmarks[RIGHT_ANKLE]

            ankle_center_x = (left_ankle["x"] + right_ankle["x"]) / 2

            lateral_deviation = abs(nose["x"] - ankle_center_x)

            balance = max(0.0, 1.0 - lateral_deviation * 2.0)
            return round(balance, 4)
        except Exception:
            return 1.0

    def _compute_movement_stability(
        self,
        world_landmarks: List[Dict[str, Any]],
        fps: float,
    ) -> float:
        if len(self.positions_history) < 5:
            return 1.0

        recent = self.positions_history[-5:]
        hip_x_positions = [p["hip_center"]["x"] for p in recent]

        if len(hip_x_positions) < 2:
            return 1.0

        std_dev = np.std(hip_x_positions)
        stability = max(0.0, 1.0 - std_dev * 5.0)
        return round(stability, 4)

    def _get_hip_center(
        self,
        world_landmarks: List[Dict[str, Any]],
    ) -> Dict[str, float]:
        left_hip = world_landmarks[LEFT_HIP]
        right_hip = world_landmarks[RIGHT_HIP]
        return {
            "x": (left_hip["x"] + right_hip["x"]) / 2,
            "y": (left_hip["y"] + right_hip["y"]) / 2,
            "z": (left_hip["z"] + right_hip["z"]) / 2,
        }

    def _detect_anomalies(
        self,
        features: Dict[str, Any],
    ) -> List[str]:
        anomalies = []

        if features["balance_score"] < 0.3:
            anomalies.append("poor_balance")
        if features["movement_stability"] < 0.3:
            anomalies.append("unstable_movement")
        if features["body_sway"] > 0.15:
            anomalies.append("excessive_sway")
        if features["walking_speed"] > 2.0:
            anomalies.append("high_speed")
        if features["arm_swing"] < 0.02:
            anomalies.append("reduced_arm_swing")

        return anomalies

    def compute_risk_score(
        self,
        features: Dict[str, Any],
    ) -> Tuple[float, str, List[str]]:
        score = 0.0
        risk_factors = []

        balance = features.get("balance_score", 1.0)
        if balance < 0.3:
            score += 40
            risk_factors.append("critical_balance")
        elif balance < 0.6:
            score += 20
            risk_factors.append("poor_balance")

        stability = features.get("movement_stability", 1.0)
        if stability < 0.3:
            score += 30
            risk_factors.append("critical_instability")
        elif stability < 0.6:
            score += 15
            risk_factors.append("unstable_gait")

        sway = features.get("body_sway", 0.0)
        if sway > 0.15:
            score += 20
            risk_factors.append("excessive_sway")
        elif sway > 0.08:
            score += 10
            risk_factors.append("moderate_sway")

        speed = features.get("walking_speed", 0.0)
        if speed > 2.0:
            score += 15
            risk_factors.append("high_speed")
        elif speed < 0.1 and self.frame_count > 30:
            score += 5
            risk_factors.append("low_mobility")

        arm_swing = features.get("arm_swing", 0.0)
        if arm_swing < 0.01:
            score += 10
            risk_factors.append("abnormal_arm_position")

        score = min(100.0, score)

        if score >= 75:
            level = "critical"
        elif score >= 50:
            level = "high"
        elif score >= 25:
            level = "medium"
        else:
            level = "low"

        return round(score, 2), level, risk_factors

    def reset(self) -> None:
        self.previous_landmarks = None
        self.frame_count = 0
        self.positions_history.clear()
        self._prev_world = None
