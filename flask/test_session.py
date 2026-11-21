import unittest

from eye_contact import score_haar_eye_contact
from session import SID_ROOMS, clear_room, get_room, room_from_payload, set_room


class RoomHelperTests(unittest.TestCase):
    def setUp(self):
        SID_ROOMS.clear()

    def test_room_from_payload(self):
        self.assertEqual(room_from_payload({"interviewId": "abc-1"}), "interview:abc-1")

    def test_room_from_payload_rejects_missing_and_invalid_ids(self):
        self.assertIsNone(room_from_payload({}))
        self.assertIsNone(room_from_payload({"interviewId": ""}))
        self.assertIsNone(room_from_payload({"interviewId": "   "}))
        self.assertIsNone(room_from_payload({"interviewId": 42}))
        self.assertIsNone(room_from_payload(None))

    def test_sid_room_mapping(self):
        set_room("sid-1", "interview:abc-1")
        self.assertEqual(get_room("sid-1"), "interview:abc-1")
        clear_room("sid-1", "interview:other")
        self.assertEqual(get_room("sid-1"), "interview:abc-1")
        clear_room("sid-1")
        self.assertIsNone(get_room("sid-1"))


class HaarEyeScoreTests(unittest.TestCase):
    def test_ideal_eye_positions_score_high(self):
        face = (100, 100, 200, 200)
        eyes = [(130, 165, 20, 10), (220, 165, 20, 10)]
        self.assertEqual(score_haar_eye_contact(face, eyes), 100.0)

    def test_single_eye_scores_zero(self):
        face = (100, 100, 200, 200)
        eyes = [(130, 165, 20, 10)]
        self.assertEqual(score_haar_eye_contact(face, eyes), 0.0)

    def test_eyes_below_upper_half_score_zero(self):
        face = (100, 100, 200, 200)
        eyes = [(130, 265, 20, 10), (220, 265, 20, 10)]
        self.assertEqual(score_haar_eye_contact(face, eyes), 0.0)


if __name__ == "__main__":
    unittest.main()
