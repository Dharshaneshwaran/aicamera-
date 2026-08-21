from math import hypot
from typing import List, Tuple


def distance(a: tuple[float, float], b: tuple[float, float]) -> float:
    return hypot(a[0] - b[0], a[1] - b[1])


def ear_from_points(points: List[tuple[float, float]], ids: Tuple[int, ...]) -> float:
    horizontal = max(distance(points[ids[0]], points[ids[3]]), 1e-6)
    return (distance(points[ids[1]], points[ids[5]]) + distance(points[ids[2]], points[ids[4]])) / (2 * horizontal)


def detect_blinks_from_ear_sequence(samples: List[tuple[float, float]], *,
                                    threshold: float = 0.205,
                                    min_duration: float = 0.06,
                                    max_duration: float = 1.2) -> List[float]:
    """Given a list of (timestamp, ear) samples (monotonic seconds), return blink timestamps.

    A blink is counted when EAR falls below `threshold` and then rises above it again
    and the closed duration is between min_duration and max_duration.
    """
    blinks: List[float] = []
    closed_since = None
    was_closed = False
    for t, ear in samples:
        closed = ear < threshold
        if closed and not was_closed:
            closed_since = t
        if not closed and was_closed and closed_since is not None:
            duration = t - closed_since
            if min_duration <= duration <= max_duration:
                blinks.append(t)
            closed_since = None
        was_closed = closed
    return blinks


def blink_rate_per_minute(blink_timestamps: List[float], now: float, window_seconds: float = 60.0) -> float:
    window_start = now - window_seconds
    count = sum(1 for t in blink_timestamps if t >= window_start)
    minutes = max(window_seconds / 60.0, 1.0/6.0)
    return round(count / minutes, 1)
