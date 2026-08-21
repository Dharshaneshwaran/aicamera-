import importlib.util
import pathlib

MOD_PATH = pathlib.Path(__file__).parents[1] / 'utils' / 'gaze_metrics.py'


def load_gaze():
    spec = importlib.util.spec_from_file_location('gaze_metrics', MOD_PATH)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def test_gaze_direction_center():
    gm = load_gaze()
    box = {'x1': 10, 'y1': 10, 'x2': 50, 'y2': 30}
    iris = (30, 20)
    assert gm.gaze_direction_from_eye(iris, box) == 'CENTER'


def test_gaze_direction_left_right_up_down():
    gm = load_gaze()
    box = {'x1': 10, 'y1': 10, 'x2': 50, 'y2': 30}
    assert gm.gaze_direction_from_eye((12, 20), box) == 'LEFT'
    assert gm.gaze_direction_from_eye((48, 20), box) == 'RIGHT'
    assert gm.gaze_direction_from_eye((30, 11), box) == 'UP'
    assert gm.gaze_direction_from_eye((30, 29), box) == 'DOWN'


def test_gaze_stability():
    gm = load_gaze()
    movements = [0.0, 0.001, 0.002]
    s = gm.gaze_stability_from_movements(movements)
    assert s <= 100.0 and s >= 0.0
