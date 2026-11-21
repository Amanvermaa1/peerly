# Peerly

A student career platform that brings coding progress, resumes, events, communities, AI interviews and personalized learning roadmaps into one place.

> The workspace folder remains `F:\studenthub`; the application itself is Peerly.

Peerly is a full-stack app made of three services:

| Service     | Stack                                        | Default port | Purpose                                                  |
| ----------- | -------------------------------------------- | ------------ | -------------------------------------------------------- |
| `frontend/` | React 18 + Vite + Redux Toolkit + Tailwind   | `5173`       | Web UI                                                   |
| `backend/`  | Node.js + Express + MongoDB (Mongoose)       | `4000`       | Auth, persistence, AI orchestration, external APIs       |
| `flask/`    | Python + Flask-SocketIO + OpenCV + MediaPipe | `5000`       | Real-time face/eye-contact analysis during AI interviews |

---

## Features

### Account and profile

- Email/password signup and login with JWT (7-day expiry by default).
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
- Roadmaps are saved to your MongoDB account (not browser storage).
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
- MongoDB **7+** (local install or Docker)
- Python **3.10+** (only for the Flask face-analysis service)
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

### 2. Start MongoDB

```bash
# Docker (recommended)
docker run -d --name peerly-mongo -p 27017:27017 mongo:7
```

Or use an existing local MongoDB / MongoDB Atlas URI.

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
| MongoDB        | `localhost:27017`       |

The frontend container proxies `/api/*` to the backend and `/socket.io/*` to Flask, so Vite build args are set to relative URLs in `docker-compose.yml`.

Stop and remove containers:

```bash
docker compose down
```

To keep the database too, omit the `-v` flag; to delete it, run `docker compose down -v`.

---

## Environment variables

### `backend/.env`

| Variable                                                               | Default                 | Description                                   |
| ---------------------------------------------------------------------- | ----------------------- | --------------------------------------------- |
| `PORT`                                                                 | `4000`                  | Express port                                  |
| `NODE_ENV`                                                             | `development`           | Runtime mode                                  |
| `CORS_ORIGIN`                                                          | `http://localhost:5173` | Comma-separated allowed origins               |
| `MONGODB_URI`                                                          | local MongoDB           | Mongoose connection string                    |
| `ACCESS_TOKEN_SECRET_CODE`                                             | generated local secret  | JWT signing secret — **change in production** |
| `JWT_EXPIRES_IN`                                                       | `7d`                    | Token lifetime                                |
| `GEMINI_API_KEY`                                                       | placeholder             | Primary Gemini key                            |
| `GEMINI_MODEL`                                                         | `gemini-2.5-flash`      | Model used for generation                     |
| `GITHUB_TOKEN`                                                         | placeholder             | GitHub API token (optional)                   |
| `ENABLE_EMAIL_REMINDERS`                                               | `false`                 | Enables the cron mail job only when `true`    |
| `REMINDER_SCHEDULE`                                                    | `0 9 * * *`             | Cron schedule for reminders                   |
| `MAIL_HOST`, `MAIL_PORT`, `MAIL_USER`, `MAIL_PASSWORD`, `MAIL_FROM`    | SMTP defaults           | Email reminder transport                      |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | empty                   | Reserved for uploads                          |

Legacy `GEMINI_API_KEY1`–`GEMINI_API_KEY4` variables are still accepted as fallbacks by the shared Gemini helper, but new code should use `GEMINI_API_KEY`.

### `frontend/.env`

| Variable                                | Default                 | Description                               |
| --------------------------------------- | ----------------------- | ----------------------------------------- |
| `VITE_API_URL`                          | `http://localhost:4000` | Express API base URL                      |
| `VITE_API_FLASK_URL`                    | `http://localhost:5000` | Flask/Socket.IO base URL                  |
| `VITE_FIREBASE_*`                       | placeholders            | Firebase web app config                   |
| `VITE_YOUTUBE_API_KEY`                  | placeholder             | YouTube Data API v3 key                   |
| `VITE_TINYMCE_API_KEY`                  | placeholder             | TinyMCE editor key                        |
| `VITE_DEMO_EMAIL`, `VITE_DEMO_PASSWORD` | empty                   | Optional demo login shown on sign-in page |

> Vite exposes every `VITE_*` variable to the browser. Never put secret server credentials there. All Gemini calls go through the backend.

---

## API overview

All routes are mounted under `/api`. Most require `Authorization: Bearer <token>`.

| Prefix             | Areas                                                                                                   |
| ------------------ | ------------------------------------------------------------------------------------------------------- |
| `/api/user`        | signup, login, read/update profile                                                                      |
| `/api/roadmap`     | generate, list, read, update progress, delete roadmaps (`/api/create/roadmap` is a compatibility alias) |
| `/api/aiinterview` | create, list, read, submit answers, confidence, reset, delete                                           |
| `/api/resume`      | PDF resume analysis                                                                                     |
| `/api/aiagent`     | personalized AI guide                                                                                   |
| `/api/profile`     | GitHub, LeetCode and Codeforces statistics                                                              |
| `/api/sheets`      | coding sheets, follow/unfollow, solved questions                                                        |
| `/api/notes`       | create/update/read/delete notes                                                                         |
| `/api/jobs`        | internship listings                                                                                     |
| `/api/contribute`  | open-source issues                                                                                      |
| `/api/leaderboard` | ranked students                                                                                         |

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

- **Backend on Vercel**: `backend/vercel.json` treats `index.js` as a serverless function. Set all environment variables in the Vercel dashboard and use an external MongoDB URI.
- **Frontend on Vercel/Netlify**: build `frontend/` with `npm run build` and publish `dist/`. Set `VITE_API_URL` to the deployed backend URL before building.
- **Docker**: build args for `VITE_*` variables are baked into the static bundle at image-build time; pass them with `docker compose build` or CI env vars.
- Generate a strong `ACCESS_TOKEN_SECRET_CODE` for production, e.g. `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.
- Keep real API keys out of Git. `.env` files should remain untracked.

---

## Troubleshooting

| Problem                                                      | Fix                                                                                                                      |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `MongoDB connection failed`                                  | Start MongoDB or set `MONGODB_URI` correctly. `/health/ready` will return `503` until connected.                         |
| `Gemini is not configured`                                   | Set a real `GEMINI_API_KEY` in `backend/.env` and restart the backend.                                                   |
| Login fails with `Please login` / `Invalid or expired token` | Clear browser `localStorage` (`token`, `persisted-auth`) and sign in again.                                              |
| Face analysis does not start                                 | Start the Flask service and make sure `VITE_API_FLASK_URL` points to it.                                                 |
| `pip.exe` is blocked by Windows policy                       | Use `python -m pip install -r requirements.txt` from the activated venv instead of `pip install ...`.                    |
| MediaPipe legacy-solutions warning                           | The Flask service falls back to OpenCV face detection; install `mediapipe<0.11` on Python ≤3.11 for eye-contact scoring. |
| YouTube/TinyMCE features are empty                           | Add the corresponding `VITE_*` key and restart the Vite dev server.                                                      |
| CORS errors in the browser                                   | Set `CORS_ORIGIN` in `backend/.env` to your frontend origin.                                                             |
| Build fails on fresh Docker image                            | Make sure `package-lock.json` files are present; they are committed.                                                     |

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
