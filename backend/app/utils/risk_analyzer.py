from typing import Dict, Any, List


def _clamp(v: float, a: float = 0.0, b: float = 100.0) -> float:
    return max(a, min(b, v))


def _normalize_blink_rate(blink_rate: float) -> float:
    # Typical comfortable blink rate ~8-20. Deviation from 12 indicates potential abnormality.
    if blink_rate is None:
        return 0.0
    score = abs(blink_rate - 12.0) / 12.0 * 100.0
    return _clamp(score)


def _normalize_closure_duration(duration: float) -> float:
    if duration is None:
        return 0.0
    # durations above 0.5s are more concerning; map 0-2s to 0-100
    score = (duration / 2.0) * 100.0
    return _clamp(score)


def _normalize_stability(stability: float) -> float:
    if stability is None:
        return 0.0
    # stability is 0-100, where lower is worse; invert
    return _clamp(100.0 - stability)


def _normalize_ear(ear: float) -> float:
    if ear is None:
        return 0.0
    # typical EAR ~0.25-0.3; lower EAR indicates more closure
    score = max(0.0, (0.25 - ear) / 0.25) * 100.0
    return _clamp(score)


def _normalize_symmetry(symmetry: float) -> float:
    if symmetry is None:
        return 0.0
    score = (100.0 - symmetry) / 100.0 * 100.0
    return _clamp(score)


def analyze(metrics: Dict[str, Any]) -> Dict[str, Any]:
    """Compute an explainable risk score (0-100) and level from metrics.

    Uses multiple temporal features and returns breakdown of contributions.
    """
    # Extract raw metrics
    blink_rate = metrics.get('blink_rate')
    closure = metrics.get('eye_closure_duration')
    stability = metrics.get('movement_stability')
    ear = metrics.get('eye_aspect_ratio')
    symmetry = metrics.get('pupil_symmetry')

    # Normalize to 0-100 components
    comps = {}
    comps['blink_rate'] = _normalize_blink_rate(blink_rate)
    comps['closure'] = _normalize_closure_duration(closure)
    comps['stability'] = _normalize_stability(stability)
    comps['ear'] = _normalize_ear(ear)
    comps['symmetry'] = _normalize_symmetry(symmetry)

    # Weights (sum to 1.0)
    weights = {'blink_rate': 0.25, 'closure': 0.2, 'stability': 0.2, 'ear': 0.2, 'symmetry': 0.15}

    # Compute weighted score
    score = 0.0
    breakdown: List[Dict[str, Any]] = []
    key_map = {'blink_rate':'blink_rate','closure':'eye_closure_duration','stability':'movement_stability','ear':'eye_aspect_ratio','symmetry':'pupil_symmetry'}
    for k, comp in comps.items():
        w = weights.get(k, 0.0)
        contrib = comp * w
        score += contrib
        breakdown.append({'name': k, 'raw': metrics.get(key_map[k]), 'normalized': round(comp,1), 'weight': w, 'contribution': round(contrib,1)})

    score = _clamp(round(score,1))
    level = 'LOW' if score < 35 else 'MODERATE' if score < 65 else 'HIGH'

    explanation = {
        'score': score,
        'level': level,
        'breakdown': breakdown,
        'disclaimer': 'This is an AI screening estimate and not a medical or legal test.'
    }
    return explanation
