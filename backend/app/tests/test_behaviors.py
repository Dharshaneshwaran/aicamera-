from __future__ import annotations

import pytest
from pydantic import ValidationError

from app.main import app
from app.schemas.behavior import BehaviorEventCreate


def test_behavior_routes_are_registered():
    paths = {route.path for route in app.routes}
    assert "/api/v1/behaviors/events" in paths
    assert "/api/v1/behaviors/overview" in paths
    assert "/api/v1/behaviors/timeline" in paths
    assert "/api/v1/behaviors/analytics" in paths


def test_behavior_payload_accepts_adapter_metrics():
    payload = BehaviorEventCreate(
        camera_id=1, tracking_id="TRK-1001", behavior="normal",
        confidence=0.94, risk_level="low", walking_speed=1.2,
        balance_score=91, bbox_x1=10, bbox_y1=20, bbox_x2=100, bbox_y2=220,
    )
    assert payload.tracking_id == "TRK-1001"
    assert payload.walking_speed == 1.2


def test_behavior_payload_rejects_partial_box():
    with pytest.raises(ValidationError):
        BehaviorEventCreate(
            camera_id=1, tracking_id="TRK-1002", confidence=0.8,
            bbox_x1=10, bbox_y1=20,
        )
