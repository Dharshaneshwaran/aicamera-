import importlib.util
import pathlib

MOD_PATH = pathlib.Path(__file__).parents[1] / 'api' / 'eye_analysis_v3.py'


def load_module():
    spec = importlib.util.spec_from_file_location('eye_analysis_v3', MOD_PATH)
    mod = importlib.util.module_from_spec(spec)
    # Insert lightweight stubs for heavy native deps so helpers can be imported in tests
    import sys, types
    if 'cv2' not in sys.modules:
        sys.modules['cv2'] = types.ModuleType('cv2')
    if 'mediapipe' not in sys.modules:
        mp = types.ModuleType('mediapipe')
        sol = types.SimpleNamespace()
        # minimal face_mesh stub
        class FaceMeshStub:
            def __init__(self, *a, **k):
                pass
            def process(self, *a, **k):
                return None
        sol.face_mesh = types.SimpleNamespace(FaceMesh=FaceMeshStub)
        mp.solutions = sol
        sys.modules['mediapipe'] = mp
    if 'numpy' not in sys.modules:
        sys.modules['numpy'] = types.ModuleType('numpy')
    if 'fastapi' not in sys.modules:
        fa = types.ModuleType('fastapi')
        class APIRouter:
            def __init__(self, *a, **k):
                pass
            def include_router(self, *a, **k):
                pass
            def post(self, *a, **k):
                def _dec(f):
                    return f
                return _dec
        fa.APIRouter = APIRouter
        fa.HTTPException = Exception
        fa.File = lambda *a, **k: None
        fa.UploadFile = object
        sys.modules['fastapi'] = fa
    spec.loader.exec_module(mod)
    return mod


def test_distance():
    e3 = load_module()
    a = (0.0, 0.0)
    b = (3.0, 4.0)
    assert abs(e3._distance(a, b) - 5.0) < 1e-6


def test_ear_positive():
    e3 = load_module()
    # Create a synthetic eye with horizontal width 4 and vertical distances 1 and 1
    points = [(0, 0)] * 480
    # indices used by LEFT_EAR in module
    ids = (33, 160, 158, 133, 153, 144)
    # place points to produce expected EAR
    points[33] = (0.0, 0.0)
    points[133] = (4.0, 0.0)  # horizontal opposite
    points[160] = (1.0, 1.0)
    points[158] = (2.0, 1.0)
    points[153] = (2.0, -1.0)
    points[144] = (1.0, -1.0)
    ear = e3._ear(points, ids)
    assert ear > 0
