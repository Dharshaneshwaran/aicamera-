import pytest
from pydantic import ValidationError

from app.main import app
from app.schemas.observation import ObservationCreate, ObservationReview


def test_observation_routes_registered():
    paths = {route.path for route in app.routes}
    assert "/api/v1/observations/" in paths
    assert "/api/v1/observations/{observation_id}/review" in paths


def test_observation_requires_auditable_fields():
    payload = ObservationCreate(module="face_detection", observation_type="unknown_person",
        summary="Unknown person observed near the north gate", reason="No registered face matched",
        confidence=.87, camera_id=1, evidence_url="/uploads/evidence/frame-1.jpg")
    assert payload.confidence == .87


def test_review_cannot_remain_pending():
    with pytest.raises(ValidationError):
        ObservationReview(status="pending_review", review_note="Reviewed but unchanged")
