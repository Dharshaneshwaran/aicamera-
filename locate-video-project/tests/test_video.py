import cv2
import numpy as np
from app.utils.video_utils import create_writer, open_capture, video_metadata

def test_video_round_trip(tmp_path) -> None:
    path = tmp_path / "sample.mp4"
    writer = create_writer(path, 10.0, 32, 24)
    for _ in range(3):
        writer.write(np.zeros((24, 32, 3), dtype=np.uint8))
    writer.release()
    capture = open_capture(str(path))
    fps, width, height, frames = video_metadata(capture)
    capture.release()
    assert width == 32 and height == 24 and fps > 0 and frames >= 1
