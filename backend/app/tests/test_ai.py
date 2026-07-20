from __future__ import annotations

import numpy as np
import pytest

from app.ai.locate_detector import LocateAnythingDetector


@pytest.mark.asyncio
async def test_detector_initialization():
    detector = LocateAnythingDetector(api_url="http://localhost:30000")
    assert detector.api_url == "http://localhost:30000"
    assert detector.model == "nvidia/LocateAnything-3B"
    await detector.close()


def test_encode_frame():
    detector = LocateAnythingDetector(api_url="http://localhost:30000")
    frame = np.zeros((480, 640, 3), dtype=np.uint8)
    b64 = detector._encode_frame(frame)
    assert isinstance(b64, str)
    assert len(b64) > 0


def test_parse_empty_response():
    detector = LocateAnythingDetector(api_url="http://localhost:30000")
    boxes = detector._extract_boxes("No people found in this image.", 640, 480)
    assert boxes == []


def test_parse_bracket_boxes():
    detector = LocateAnythingDetector(api_url="http://localhost:30000")
    content = "Found 2 people:\n[100, 200, 300, 400]\n[50, 60, 150, 200]"
    boxes = detector._extract_boxes(content, 640, 480)
    assert len(boxes) == 2


def test_parse_with_labels():
    detector = LocateAnythingDetector(api_url="http://localhost:30000")
    content = "person: [120, 130, 240, 350] with confidence 0.92"
    boxes = detector._extract_boxes(content, 640, 480)
    assert len(boxes) >= 1


def test_detect_empty_frame():
    detector = LocateAnythingDetector(api_url="http://localhost:30000")
    frame = np.zeros((480, 640, 3), dtype=np.uint8)
    result = detector._parse_response("No detections", frame.shape)
    assert result == []
