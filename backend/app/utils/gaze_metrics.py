from typing import Tuple, List


def gaze_direction_from_eye(iris: Tuple[float, float], box: dict) -> str:
    """Return one of 'LEFT','RIGHT','CENTER','UP','DOWN' based on iris position in eye box.

    iris: (x,y)
    box: {'x1','y1','x2','y2'}
    Uses simple proportional thresholds.
    """
    x1, y1, x2, y2 = box['x1'], box['y1'], box['x2'], box['y2']
    width = max(x2 - x1, 1)
    height = max(y2 - y1, 1)
    x_ratio = (iris[0] - x1) / width
    y_ratio = (iris[1] - y1) / height
    # vertical has priority if clearly up/down
    if y_ratio < 0.28:
        return 'UP'
    if y_ratio > 0.72:
        return 'DOWN'
    if x_ratio < 0.35:
        return 'LEFT'
    if x_ratio > 0.65:
        return 'RIGHT'
    return 'CENTER'


def gaze_stability_from_movements(movements: List[float], scale: float = 900.0) -> float:
    """Compute a stability score 0-100 from normalized movement magnitudes.

    Lower movement -> higher stability.
    """
    if not movements:
        return 100.0
    avg = sum(movements) / len(movements)
    stability = max(0.0, min(100.0, 100.0 - avg * scale))
    return round(stability, 1)
