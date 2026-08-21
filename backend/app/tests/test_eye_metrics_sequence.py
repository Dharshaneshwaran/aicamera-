import importlib.util
import pathlib

MOD_PATH = pathlib.Path(__file__).parents[1] / 'utils' / 'eye_metrics.py'


def load_em():
    spec = importlib.util.spec_from_file_location('eye_metrics', MOD_PATH)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def test_ear_from_points_simple():
    em = load_em()
    points = [(0, 0)] * 480
    ids = (33, 160, 158, 133, 153, 144)
    points[33] = (0.0, 0.0)
    points[133] = (4.0, 0.0)
    points[160] = (1.0, 1.0)
    points[158] = (2.0, 1.0)
    points[153] = (2.0, -1.0)
    points[144] = (1.0, -1.0)
    ear = em.ear_from_points(points, ids)
    assert ear > 0


def test_detect_blinks_from_sequence():
    # simulate timestamps in seconds with EAR values; two blinks
    samples = []
    t = 0.0
    # start open
    for _ in range(5):
        samples.append((t, 0.28))
        t += 0.1
    # blink 1: closed for 0.12s
    samples.append((t, 0.18)); t += 0.06
    samples.append((t, 0.17)); t += 0.06
    samples.append((t, 0.30)); t += 0.1
    # open for a bit
    for _ in range(10):
        samples.append((t, 0.30)); t += 0.1
    # blink 2: closed for 0.09s
    samples.append((t, 0.18)); t += 0.04
    samples.append((t, 0.16)); t += 0.05
    samples.append((t, 0.29)); t += 0.1

    em = load_em()
    blinks = em.detect_blinks_from_ear_sequence(samples)
    assert len(blinks) == 2


def test_blink_rate():
    em = load_em()
    now = 120.0
    blinks = [70.0, 90.0, 110.0, 119.5]
    rate = em.blink_rate_per_minute(blinks, now)
    assert rate > 0
