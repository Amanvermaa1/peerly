"""Pure helpers for mapping Socket.IO sids to interview rooms."""

SID_ROOMS = {}


def room_from_payload(payload):
    """Return ``interview:{interviewId}`` for a non-empty string id."""
    if not isinstance(payload, dict):
        return None
    interview_id = payload.get("interviewId")
    if not isinstance(interview_id, str) or not interview_id.strip():
        return None
    return f"interview:{interview_id}"


def set_room(sid, room):
    """Store the room for a sid, removing stale state when room is None."""
    if room is None:
        SID_ROOMS.pop(sid, None)
    else:
        SID_ROOMS[sid] = room


def get_room(sid):
    """Return the room currently mapped to a sid."""
    return SID_ROOMS.get(sid)


def clear_room(sid, room=None):
    """Clear a sid's room, optionally only when it matches ``room``."""
    if room is None or SID_ROOMS.get(sid) == room:
        SID_ROOMS.pop(sid, None)
