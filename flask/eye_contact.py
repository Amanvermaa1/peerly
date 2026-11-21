"""Pure heuristic for scoring Haar eye detections. No cv2 import."""

TARGET_SPREAD = 0.45
TARGET_HEIGHT = 0.35


def _center(box):
    x, y, width, height = box
    return x + width / 2, y + height / 2


def score_haar_eye_contact(face_box, eye_boxes):
    """Return 0-100 from two eyes spread horizontally in a face's upper half.

    ``face_box`` and ``eye_boxes`` are ``(x, y, width, height)`` tuples in the
    same coordinate space.
    """
    try:
        fx, fy, fw, fh = face_box
        if fw <= 0 or fh <= 0 or not eye_boxes:
            return 0.0

        candidates = []
        for eye in eye_boxes:
            ex, ey = _center(eye)
            if fx <= ex <= fx + fw and fy <= ey <= fy + fh / 2:
                candidates.append((ex, eye))
        if len(candidates) < 2:
            return 0.0

        candidates.sort(key=lambda item: item[0])
        left_eye = candidates[0][1]
        right_eye = candidates[-1][1]
        left_x, left_y = _center(left_eye)
        right_x, right_y = _center(right_eye)

        spread = abs(right_x - left_x) / fw
        vertical = ((left_y + right_y) / 2 - fy) / fh
        spread_score = max(0.0, 1 - abs(spread - TARGET_SPREAD) / TARGET_SPREAD)
        vertical_score = max(0.0, 1 - abs(vertical - TARGET_HEIGHT) / TARGET_HEIGHT)
        return round(max(0.0, min(100.0, (spread_score + vertical_score) * 50)), 2)
    except (TypeError, ValueError, IndexError, ZeroDivisionError):
        return 0.0
