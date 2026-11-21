# .\venv\Scripts\activate

from flask import Flask, jsonify, request
from flask_socketio import SocketIO, join_room, leave_room
import cv2
import mediapipe as mp
import base64
import numpy as np
from datetime import datetime
from posture import score_posture
from session import clear_room, get_room, room_from_payload, set_room
from eye_contact import score_haar_eye_contact

# Initialize Flask and Socket.IO
app = Flask(__name__)
socketio = SocketIO(app, cors_allowed_origins="*", async_mode="eventlet")

# Initialize MediaPipe components. MediaPipe 1.x removed the legacy
# `mp.solutions` API, so fall back to OpenCV's Haar cascade when it is not
# available. Face detection keeps working; eye-contact scoring uses a
# Haar eye cascade in the fallback path.
LEGACY_MEDIAPIPE = hasattr(mp, "solutions")
if LEGACY_MEDIAPIPE:
    mp_face_detection = mp.solutions.face_detection
    mp_face_mesh = mp.solutions.face_mesh
    mp_pose = mp.solutions.pose
    face_detection = mp_face_detection.FaceDetection(min_detection_confidence=0.6)
    face_mesh = mp_face_mesh.FaceMesh(min_detection_confidence=0.5)
    pose = mp_pose.Pose(min_detection_confidence=0.5, min_tracking_confidence=0.5)
else:
    pose = None
    face_cascade = cv2.CascadeClassifier(
        cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
    )
    eye_cascade = cv2.CascadeClassifier(
        cv2.data.haarcascades + "haarcascade_eye.xml"
    )
    print(
        "Warning: MediaPipe legacy solutions are unavailable; "
        "using OpenCV face and eye detection for eye-contact scoring."
    )


@app.route("/health")
def health_check():
    """Health check endpoint for Render."""
    return jsonify({"status": "ok", "message": "Server is running"}), 200



def calculate_eye_contact_percentage(face_landmarks, image_width, image_height):
    """Estimate eye contact based on landmark distances."""
    try:
        left_eye = face_landmarks.landmark[159]  # left eye center
        right_eye = face_landmarks.landmark[386]  # right eye center

        dx = abs(left_eye.x - right_eye.x) * image_width
        dy = abs(left_eye.y - right_eye.y) * image_height

        # Ideal distances (tune for your setup)
        ideal_dx = 60
        ideal_dy = 10

        dx_score = max(0, 1 - abs(dx - ideal_dx) / ideal_dx)
        dy_score = max(0, 1 - abs(dy - ideal_dy) / ideal_dy)
        return round(((dx_score + dy_score) / 2) * 100, 2)
    except Exception:
        return 0.0


def calculate_posture_score(pose_landmarks, image_width, image_height):
    """Score upper-body posture from MediaPipe pose landmarks."""
    return score_posture(pose_landmarks.landmark, image_width, image_height)


def process_frame(data):
    """Decode and analyze frame for face + eye contact."""
    try:
        # Decode base64 image
        raw = data.get("image", "")
        if "," not in raw:
            return {"error": "Invalid image data"}
        img_data = base64.b64decode(raw.split(",", 1)[1])
        image = cv2.imdecode(np.frombuffer(img_data, np.uint8), cv2.IMREAD_COLOR)
        if image is None:
            return {"error": "Failed to decode image"}

        height, width, _ = image.shape
        image_rgb = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)

        faces = []

        if LEGACY_MEDIAPIPE:
            face_results = face_detection.process(image_rgb)
            mesh_results = face_mesh.process(image_rgb)

            if face_results.detections:
                for idx, detection in enumerate(face_results.detections):
                    box = detection.location_data.relative_bounding_box
                    x = int(box.xmin * width)
                    y = int(box.ymin * height)
                    w = int(box.width * width)
                    h = int(box.height * height)
                    confidence = detection.score[0]

                    eye_contact_score = 0.0
                    landmarks = getattr(mesh_results, "multi_face_landmarks", None)
                    if landmarks and idx < len(landmarks):
                        eye_contact_score = calculate_eye_contact_percentage(
                            landmarks[idx], width, height
                        )

                    faces.append({
                        "x": x,
                        "y": y,
                        "width": w,
                        "height": h,
                        "confidence": round(float(confidence), 2),
                        "eye_contact_percentage": eye_contact_score,
                    })
        elif face_cascade is not None:
            gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
            detections = face_cascade.detectMultiScale(
                gray, scaleFactor=1.1, minNeighbors=5, minSize=(60, 60)
            )
            for (x, y, w, h) in detections:
                eyes = []
                if eye_cascade is not None and not eye_cascade.empty():
                    eye_detections = eye_cascade.detectMultiScale(
                        gray[y:y + h, x:x + w],
                        scaleFactor=1.1,
                        minNeighbors=5,
                        minSize=(15, 15),
                    )
                    eyes = [
                        (int(x + ex), int(y + ey), int(ew), int(eh))
                        for ex, ey, ew, eh in eye_detections
                    ]
                faces.append({
                    "x": int(x),
                    "y": int(y),
                    "width": int(w),
                    "height": int(h),
                    "confidence": 1.0,
                    "eye_contact_percentage": score_haar_eye_contact(
                        (int(x), int(y), int(w), int(h)), eyes
                    ),
                })

        posture_score = None
        if pose is not None:
            pose_results = pose.process(image_rgb)
            if pose_results.pose_landmarks:
                posture_score = calculate_posture_score(
                    pose_results.pose_landmarks, width, height
                )

        warnings = []
        if not faces:
            warnings.append("No face detected")
        elif len(faces) > 1:
            warnings.append("Multiple faces detected")
        if posture_score is not None and posture_score < 60:
            warnings.append("Slouched posture detected. Sit up straight.")

        return {
            "faces": faces,
            "total_faces": len(faces),
            "posture_score": posture_score,
            "warnings": warnings,
            "timestamp": datetime.now().isoformat()
        }

    except Exception as e:
        return {"error": str(e)}


@socketio.on("join_interview")
def join_interview(data):
    """Join the socket to the room for the requested interview."""
    room = room_from_payload(data)
    if room is None:
        return
    old_room = get_room(request.sid)
    if old_room and old_room != room:
        leave_room(old_room)
    join_room(room)
    set_room(request.sid, room)


@socketio.on("leave_interview")
def leave_interview(data):
    """Leave the room for the requested interview."""
    room = room_from_payload(data)
    if room is None:
        return
    leave_room(room)
    clear_room(request.sid, room)


@socketio.on("disconnect")
def handle_disconnect():
    """Drop room state when a socket disconnects."""
    clear_room(request.sid)


@socketio.on("video_frame")
def handle_frame(data):
    """Handle video frame events from the client."""
    result = process_frame(data)
    socketio.emit("face_data", result, to=get_room(request.sid) or request.sid)


if __name__ == "__main__":
    socketio.run(app, host="0.0.0.0", port=5000, debug=True)
