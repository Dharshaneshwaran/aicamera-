from PIL import Image
from app.models.processor import LocateProcessor
from app.services.prompt_parser import normalize_prompt

def test_normalize_prompt() -> None:
    assert normalize_prompt(" Locate   red shirt ") == "red shirt"

def test_parse_normalized_box() -> None:
    boxes = LocateProcessor.parse("[[0.1, 0.2, 0.8, 0.9]] confidence 0.95", 100, 200, "person")
    assert boxes[0]["coordinates"] == {"x1": 10.0, "y1": 40.0, "x2": 80.0, "y2": 180.0}

def test_parse_native_box_tokens() -> None:
    boxes = LocateProcessor.parse("<box><100><200><800><900></box>", 100, 200, "person")
    assert boxes[0]["coordinates"] == {"x1": 10.0, "y1": 40.0, "x2": 80.0, "y2": 180.0}

def test_duplicate_native_boxes_are_suppressed() -> None:
    raw = "<box><100><200><800><900></box>" * 10
    boxes = LocateProcessor.parse(raw, 100, 200, "person")
    assert len(boxes) == 1

def test_tiny_boxes_are_suppressed() -> None:
    boxes = LocateProcessor.parse("<box><800><800><820><820></box>", 1000, 1000, "person")
    assert boxes == []

def test_annotation_size() -> None:
    from app.utils.bbox_utils import annotate
    source = Image.new("RGB", (32, 24))
    assert annotate(source, []).size == source.size
