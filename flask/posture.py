"""Pure upper-body posture scoring shared by the Flask app and its tests."""

import math

SHOULDER_LEFT = 11
SHOULDER_RIGHT = 12
HIP_LEFT = 23
HIP_RIGHT = 24


def _tilt_degrees(a, b, image_width, image_height):
    dx = abs(b.x - a.x) * image_width
    dy = abs(b.y - a.y) * image_height
    if dx < 1:
        return 90.0
    return math.degrees(math.atan2(dy, dx))


def score_posture(landmarks, image_width=640, image_height=480):
    """Return 0-100 from shoulder and hip alignment. No MediaPipe needed."""
    try:
        shoulders = (landmarks[SHOULDER_LEFT], landmarks[SHOULDER_RIGHT])
        hips = (landmarks[HIP_LEFT], landmarks[HIP_RIGHT])
        shoulder_tilt = _tilt_degrees(*shoulders, image_width, image_height)
        hip_tilt = _tilt_degrees(*hips, image_width, image_height)
        score = 100 - (shoulder_tilt + hip_tilt) * 1.5
        return round(max(0.0, min(100.0, score)), 2)
    except (IndexError, AttributeError, TypeError, ValueError):
        return 0.0
