from __future__ import annotations

import numpy as np
import pytest

from app.ai.detector import MediaPipePoseEstimator
from app.ai.feature_extractor import FeatureExtractor


@pytest.fixture
def feature_extractor():
    return FeatureExtractor()


def create_dummy_landmarks(
    num_landmarks: int = 33,
    base_x: float = 0.5,
    base_y: float = 0.5,
    base_z: float = 0.0,
) -> list[dict]:
    landmarks = []
    for i in range(num_landmarks):
        landmarks.append({
            "x": base_x + (i * 0.01),
            "y": base_y - (i * 0.01),
            "z": base_z + (i * 0.005),
            "visibility": 0.9,
        })
    return landmarks


def test_feature_extractor_initial_state(feature_extractor):
    assert feature_extractor.frame_count == 0
    assert feature_extractor.previous_landmarks is None
    assert len(feature_extractor.positions_history) == 0


def test_extract_features_with_landmarks(feature_extractor):
    landmarks = create_dummy_landmarks()
    features = feature_extractor.extract_features(landmarks, landmarks, fps=30.0)

    assert "walking_speed" in features
    assert "body_sway" in features
    assert "arm_swing" in features
    assert "step_length" in features
    assert "balance_score" in features
    assert "movement_stability" in features
    assert "anomaly_flags" in features
    assert feature_extractor.frame_count == 1


def test_extract_features_without_landmarks(feature_extractor):
    features = feature_extractor.extract_features([], fps=30.0)

    assert features["walking_speed"] == 0.0
    assert features["arm_swing"] == 0.0
    assert features["balance_score"] == 1.0
    assert features["movement_stability"] == 1.0


def test_risk_score_low_risk(feature_extractor):
    stable_landmarks = create_dummy_landmarks(base_x=0.5, base_y=0.5, base_z=0.0)
    features = feature_extractor.extract_features(stable_landmarks, stable_landmarks, fps=30.0)
    score, level, factors = feature_extractor.compute_risk_score(features)

    assert isinstance(score, float)
    assert level in ["low", "medium", "high", "critical"]
    assert isinstance(factors, list)


def test_reset(feature_extractor):
    landmarks = create_dummy_landmarks()
    feature_extractor.extract_features(landmarks, landmarks, fps=30.0)
    assert feature_extractor.frame_count > 0

    feature_extractor.reset()
    assert feature_extractor.frame_count == 0
    assert feature_extractor.previous_landmarks is None
    assert len(feature_extractor.positions_history) == 0


@pytest.mark.asyncio
async def test_pose_estimator_initialization():
    estimator = MediaPipePoseEstimator()
    assert estimator.pose is not None
    estimator.close()


def test_poses_available():
    try:
        import mediapipe as mp
        assert hasattr(mp, "solutions")
        assert hasattr(mp.solutions, "pose")
    except ImportError:
        pytest.skip("MediaPipe not installed")
