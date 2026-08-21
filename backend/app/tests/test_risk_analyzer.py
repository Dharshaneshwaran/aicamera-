import importlib.util
import pathlib

MOD_PATH = pathlib.Path(__file__).parents[1] / 'utils' / 'risk_analyzer.py'


def load_ra():
    spec = importlib.util.spec_from_file_location('risk_analyzer', MOD_PATH)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def test_risk_analyzer_low():
    ra = load_ra()
    metrics = {'blink_rate': 12, 'eye_closure_duration': 0.1, 'movement_stability': 95, 'eye_aspect_ratio': 0.28, 'pupil_symmetry': 98}
    r = ra.analyze(metrics)
    assert r['score'] >= 0 and r['score'] <= 100
    assert r['level'] in ('LOW', 'MODERATE', 'HIGH')


def test_risk_analyzer_high():
    ra = load_ra()
    metrics = {'blink_rate': 40, 'eye_closure_duration': 1.5, 'movement_stability': 30, 'eye_aspect_ratio': 0.09, 'pupil_symmetry': 60}
    r = ra.analyze(metrics)
    assert r['score'] >= 0 and r['score'] <= 100
    assert r['level'] in ('LOW', 'MODERATE', 'HIGH')
