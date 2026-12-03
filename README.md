# Peerly

A student career platform that brings coding progress, resumes, events, communities, AI interviews and personalized learning roadmaps into one place.

> The workspace folder remains `F:\studenthub`; the application itself is Peerly.

Peerly is a full-stack app made of three services:

| Service     | Stack                                        | Default port | Purpose                                                                   |
| ----------- | -------------------------------------------- | ------------ | ------------------------------------------------------------------------- |
| `frontend/` | React 18 + Vite + Redux Toolkit + Tailwind   | `5173`       | Web UI                                                                    |
| `backend/`  | Node.js + Express + Firebase Admin SDK       | `4000`       | Auth verification, Firestore persistence, AI orchestration, external APIs |
| `flask/`    | Python + Flask-SocketIO + OpenCV + MediaPipe | `5000`       | Real-time face/eye-contact analysis during AI interviews                  |

---

## Features

### Account and profile

- Email/password signup and login with Firebase Authentication. Express verifies the ID token on every request.
- Profile editing: display name and platform handles (GitHub, LeetCode, Codeforces).
- Profile dashboard with GitHub, LeetCode and Codeforces statistics, contribution heatmaps, language proficiency and DSA topic analysis.

### Question tracker

- Follow coding sheets, mark questions solved/unsolved and track progress.
- Rich-text notes per question and general notes (TinyMCE).
- Explore public sheets, view sheet details, and analyze solved questions by topic/difficulty/platform.

### AI mock interviews

- Generate role-specific technical and behavioral questions with Gemini.
- Answer questions, receive AI feedback and numeric scores.
- Save interviews and review past scores.
- Optional webcam-based face detection and eye-contact scoring streamed over Socket.IO to the Flask service.
- Retry/reset an interview to practice again.

### Resume analyzer and jobs

- Upload a PDF resume (max 5 MB).
- Gemini parses the resume, then produces an ATS-style summary, match percentage, missing keywords, strengths and suggestions.
- Fetch real-time internship listings from the external jobs provider.

### Personalized roadmaps

- Generate a 5–8 stage learning plan from your goal, skill level, weekly time and learning style.
- Roadmaps are saved with your Firestore user profile (not browser storage).
- Mark stages complete; progress percentage is persisted.
- Export a roadmap as JSON.

### AI guide

- Chat assistant that uses your resume and platform statistics as context (all Gemini calls go through the backend).

### Events and community

- Event tracker for hackathons, contests and campus activities.
- Firebase-backed community posts, comments, ratings and group chat preview.
- Discover and contribute to open-source issues filtered by technology.

### Learning hub

- YouTube Data API powered video discovery and watch page.
- AI study-guide helper backed by the backend.

### Leaderboard

- Ranks students using resume completeness, connected platforms and solved-question counts.

---

## Prerequisites

- Node.js **20+** and npm 10+
- A Firebase project with Authentication, Firestore and Storage enabled
- Python **3.11** (only for the Flask face-analysis service)
- Git
- Optional API keys: Google Gemini, YouTube Data API v3, GitHub token, Firebase web config, TinyMCE, SMTP email

---

## Quick start (local development)

### 1. Get the code

```bash
git clone <your-repo-url> studenthub
cd studenthub
```

> If you received this as a folder instead of a clone, just `cd` into `F:\studenthub`.

### 2. Configure Firebase

Create a Firebase project, enable Email/Password Auth, Firestore and Storage,
then place the web config in `frontend/.env` and the Admin service account JSON
in `backend/.env`. See `backend/scripts/README.md` when migrating existing data.

### 3. Configure and start the backend

```bash
cd backend
npm install
cp .env .env.local   # optional; .env already contains safe local defaults
npm run dev          # or: npm start
```

The API now listens on <http://localhost:4000>.

Check it:

```bash
curl http://localhost:4000/health
curl http://localhost:4000/health/ready
```

### 4. Configure and start the frontend

In a new terminal:

```bash
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173>. `frontend/.env` already points to the backend on port `4000`.

### 5. (Optional) Start the face-analysis service

The AI interview screen works without it, but webcam analysis will not run.

```bash
cd flask
python -m venv venv
# Windows
venv\Scripts\activate
# macOS/Linux
source venv/bin/activate

pip install -r requirements.txt
python app.py
```

It listens on <http://localhost:5000> and is reached from the browser via `VITE_API_FLASK_URL`.

### 6. Add your own API keys

The checked-in `.env` files use placeholders for external services. Replace them with your own values:

- **Gemini**: `backend/.env` → `GEMINI_API_KEY` (required for AI features)
- **YouTube**: `frontend/.env` → `VITE_YOUTUBE_API_KEY`
- **GitHub**: `backend/.env` → `GITHUB_TOKEN` (raises GraphQL rate limits)
- **Firebase**: `frontend/.env` → all `VITE_FIREBASE_*` values
- **TinyMCE**: `frontend/.env` → `VITE_TINYMCE_API_KEY`
- **Email reminders**: `backend/.env` → set `ENABLE_EMAIL_REMINDERS=true` and fill the `MAIL_*` values

Restart the affected service after changing environment variables. Vite also needs a dev-server restart when `frontend/.env` changes.

---

## Run everything with Docker Compose

From the repository root:

```bash
docker compose up --build
```

Services:

| Service        | URL                     |
| -------------- | ----------------------- |
| Frontend       | <http://localhost:8080> |
| Backend API    | <http://localhost:4000> |
| Flask analysis | <http://localhost:5000> |

The frontend container proxies `/api/*` to the backend and `/socket.io/*` to Flask, so Vite build args are set to relative URLs in `docker-compose.yml`.

Stop and remove containers:

```bash
docker compose down
```

Application data lives in Firestore, not in a container volume. See `backend/scripts/README.md` for the one-way Mongo import script.

---

## Environment variables

### `backend/.env`

| Variable                                                            | Default                 | Description                                                |
| ------------------------------------------------------------------- | ----------------------- | ---------------------------------------------------------- |
| `PORT`                                                              | `4000`                  | Express port                                               |
| `NODE_ENV`                                                          | `development`           | Runtime mode                                               |
| `CORS_ORIGIN`                                                       | `http://localhost:5173` | Comma-separated allowed origins                            |
| `MONGODB_URI`                                                       | none                    | Migration source only; used by `npm run migrate:firestore` |
| `FIREBASE_SERVICE_ACCOUNT_JSON`                                     | none                    | Admin SDK service account as one-line JSON                 |
| `GEMINI_API_KEY`                                                    | placeholder             | Primary Gemini key                                         |
| `GEMINI_MODEL`                                                      | `gemini-2.5-flash`      | Model used for generation                                  |
| `GITHUB_TOKEN`                                                      | placeholder             | GitHub API token (optional)                                |
| `ENABLE_EMAIL_REMINDERS`                                            | `false`                 | Enables the cron mail job only when `true`                 |
| `ENABLE_PUSH_REMINDERS`                                             | `false`                 | Enables the FCM deadline cron only when `true`             |
| `REMINDER_SCHEDULE`                                                 | `0 9 * * *`             | Cron schedule for reminders                                |
| `MAIL_HOST`, `MAIL_PORT`, `MAIL_USER`, `MAIL_PASSWORD`, `MAIL_FROM` | SMTP defaults           | Email reminder transport                                   |

`FIREBASE_SERVICE_ACCOUNT_JSON` is a secret. Put the real value in `backend/.env` only. `GOOGLE_APPLICATION_CREDENTIALS` is accepted as an alternative. Express verifies the Firebase ID token from `Authorization: Bearer <token>`, ensures a `users/{uid}` profile, and uses the UID as the API user id.

Legacy `GEMINI_API_KEY1`–`GEMINI_API_KEY4` variables are still accepted as fallbacks by the shared Gemini helper, but new code should use `GEMINI_API_KEY`.

### `frontend/.env`

| Variable                                | Default                 | Description                               |
| --------------------------------------- | ----------------------- | ----------------------------------------- |
| `VITE_API_URL`                          | `http://localhost:4000` | Express API base URL                      |
| `VITE_API_FLASK_URL`                    | `http://localhost:5000` | Flask/Socket.IO base URL                  |
| `VITE_FIREBASE_API_KEY`                 | none                    | Firebase web API key                      |
| `VITE_FIREBASE_AUTH_DOMAIN`             | none                    | Firebase auth domain                      |
| `VITE_FIREBASE_PROJECT_ID`              | none                    | Firebase project ID                       |
| `VITE_FIREBASE_STORAGE_BUCKET`          | none                    | Firebase Storage bucket                   |
| `VITE_FIREBASE_MESSAGING_SENDER_ID`     | none                    | Cloud Messaging sender ID                 |
| `VITE_FIREBASE_APP_ID`                  | none                    | Firebase web app ID                       |
| `VITE_FIREBASE_MEASUREMENT_ID`          | none                    | Analytics measurement ID                  |
| `VITE_FIREBASE_VAPID_KEY`               | none                    | Web push VAPID public key                 |
| `VITE_YOUTUBE_API_KEY`                  | placeholder             | YouTube Data API v3 key                   |
| `VITE_TINYMCE_API_KEY`                  | placeholder             | TinyMCE editor key                        |
| `VITE_DEMO_EMAIL`, `VITE_DEMO_PASSWORD` | empty                   | Optional demo login shown on sign-in page |

Copy `frontend/.env.example` to `frontend/.env`. Sign-up and sign-in use Firebase Auth directly; the Express API no longer has `/api/user/signup` or `/api/user/login`.

> Vite exposes every `VITE_*` variable to the browser. Never put secret server credentials there. All Gemini calls go through the backend.

### Web push (FCM) setup

1. In Firebase Console → Project settings → Cloud Messaging → Web configuration, generate a VAPID key pair. Copy the public key to `VITE_FIREBASE_VAPID_KEY` in `frontend/.env`.
2. Put the Admin service account JSON in `FIREBASE_SERVICE_ACCOUNT_JSON` in `backend/.env`. Both values must belong to the same Firebase project.
3. Serve the app over HTTPS or `localhost`. Sign in, then click **Enable notifications** in the sidebar. The browser grants permission, registers `firebase-messaging-sw.js`, and stores the token under `users/{uid}/private/tokens` in Firestore.
4. Server code sends push messages with `sendPushToUser(uid, { title, body, data })` from `backend/Services/PushNotification.js`. Invalid tokens are removed automatically.
5. Set `ENABLE_PUSH_REMINDERS=true` in `backend/.env` to run the deadline cron. It checks upcoming `registrationDeadline` values every 15 minutes and sends one reminder per event/user/day.

Foreground messages are delivered through `onForegroundNotification(handler)` in `frontend/src/firebase/notifications.js`. Background messages are handled by the service worker. Real delivery needs a provisioned service account and VAPID key; there is no live verification in this repository.

The Flask posture runtime targets Python 3.11 and uses MediaPipe Pose. It is defined in `flask/Dockerfile` and `flask/requirements.txt`.

---

## API overview

All routes are mounted under `/api`. Most require `Authorization: Bearer <firebase-id-token>`.

| Prefix               | Areas                                                                                                   |
| -------------------- | ------------------------------------------------------------------------------------------------------- |
| `/api/user`          | read/update Firestore user profile                                                                      |
| `/api/roadmap`       | generate, list, read, update progress, delete roadmaps (`/api/create/roadmap` is a compatibility alias) |
| `/api/aiinterview`   | create, list, read, submit answers, confidence, reset, delete                                           |
| `/api/resume`        | PDF resume analysis                                                                                     |
| `/api/aiagent`       | personalized AI guide                                                                                   |
| `/api/profile`       | GitHub, LeetCode and Codeforces statistics                                                              |
| `/api/sheets`        | coding sheets, follow/unfollow, solved questions                                                        |
| `/api/notes`         | create/update/read/delete notes                                                                         |
| `/api/jobs`          | experimental Internshala internship listings (unofficial scrape)                                        |
| `/api/contribute`    | open-source issues                                                                                      |
| `/api/leaderboard`   | ranked students                                                                                         |
| `/api/notifications` | register and remove web push tokens                                                                     |

Health checks: `/health`, `/health/live`, `/health/ready`.

---

## Useful commands

```bash
# Backend
cd backend
npm run dev
npm start

# Frontend
cd frontend
npm run dev
npm run build
npm run preview
npm run lint

# Flask
cd flask
python app.py

# Docker
docker compose up --build
docker compose logs -f backend
docker compose down
```

---

## Deployment notes

- **Backend on Vercel**: `backend/vercel.json` treats `index.js` as a serverless function. Set `FIREBASE_SERVICE_ACCOUNT_JSON` and the other backend variables in the Vercel dashboard; no database service is needed.
- **Frontend on Vercel/Netlify**: build `frontend/` with `npm run build` and publish `dist/`. Set `VITE_API_URL` to the deployed backend URL before building.
- **Render full stack**: deploy the repository with `render.yaml`. It creates a static frontend plus Docker web services for the Express API and Flask vision service. Add `FIREBASE_SERVICE_ACCOUNT_JSON`, `GEMINI_API_KEY`, and `GITHUB_TOKEN` as secret environment variables.
- **Docker**: build args for `VITE_*` variables are baked into the static bundle at image-build time; pass them with `docker compose build` or CI env vars.
- Deploy `firestore.rules` and `storage.rules` with the Firebase project. Client rules are read-only on public collections; writes go through Express.
- Keep real API keys out of Git. `.env` files should remain untracked.

---

## Troubleshooting

| Problem                                                      | Fix                                                                                                                                         |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `/health/ready` returns `503`                                | Check `FIREBASE_SERVICE_ACCOUNT_JSON` in `backend/.env`, that Firestore is enabled, and that the service account has Datastore User access. |
| `Gemini is not configured`                                   | Set a real `GEMINI_API_KEY` in `backend/.env` and restart the backend.                                                                      |
| Login fails with `Please login` / `Invalid or expired token` | Clear browser `localStorage` (`token`, `persisted-auth`) and sign in again.                                                                 |
| Face analysis does not start                                 | Start the Flask service and make sure `VITE_API_FLASK_URL` points to it.                                                                    |
| `pip.exe` is blocked by Windows policy                       | Use `python -m pip install -r requirements.txt` from the activated venv instead of `pip install ...`.                                       |
| MediaPipe legacy-solutions warning                           | The Flask service falls back to OpenCV face detection; install `mediapipe<0.11` on Python ≤3.11 for eye-contact scoring.                    |
| YouTube/TinyMCE features are empty                           | Add the corresponding `VITE_*` key and restart the Vite dev server.                                                                         |
| CORS errors in the browser                                   | Set `CORS_ORIGIN` in `backend/.env` to your frontend origin.                                                                                |
| Build fails on fresh Docker image                            | Make sure `package-lock.json` files are present; they are committed.                                                                        |

---

## Project structure

```
F:\studenthub\
├── backend/        Express API, controllers, models, routes, middleware, utils
├── frontend/       React/Vite application
├── flask/          OpenCV/MediaPipe Socket.IO service
├── docker-compose.yml
├── README.md       Setup and feature guide
├── DEPLOY.md       Deployment guide
└── TODO.md         Current status and next steps
```

---

> Peerly is not just a tracker — it is a personal guide from campus chaos to career clarity.
