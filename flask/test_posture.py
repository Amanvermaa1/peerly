import unittest

from posture import score_posture


class Point:
    def __init__(self, x, y):
        self.x = x
        self.y = y


class PostureScoreTests(unittest.TestCase):
    def test_upright_landmarks_score_high(self):
        landmarks = [Point(0.5, 0.5)] * 25
        landmarks[11] = Point(0.42, 0.30)
        landmarks[12] = Point(0.58, 0.30)
        landmarks[23] = Point(0.44, 0.55)
        landmarks[24] = Point(0.56, 0.55)
        self.assertEqual(score_posture(landmarks), 100.0)

    def test_slouched_landmarks_score_low(self):
        landmarks = [Point(0.5, 0.5)] * 25
        landmarks[11] = Point(0.35, 0.40)
        landmarks[12] = Point(0.55, 0.55)
        landmarks[23] = Point(0.44, 0.55)
        landmarks[24] = Point(0.56, 0.55)
        self.assertLess(score_posture(landmarks), 60)

    def test_missing_landmarks_return_zero(self):
        self.assertEqual(score_posture([]), 0.0)


if __name__ == "__main__":
    unittest.main()
