# Peerly — Run and Operate Runbook

This document covers setup, configuration, local run, container run, hosting,
migration, health checks, routine operations, backup, restore and rollback.

The app is **Peerly**. Current repository path is `F:\Projects\peerly`.
Older docs may still mention `F:\studenthub`; that path is stale.
All paths below assume the repository root containing `backend/`, `frontend/`
and `flask/`.

---

## 1. Architecture

| Component       | Local port | Role                                                              |
| --------------- | ---------- | ----------------------------------------------------------------- |
| `backend/`      | 4000       | Node 20 + Express API. Firebase Admin SDK. All privileged writes. |
| `frontend/`     | 5173       | React 18 + Vite SPA. Firebase web SDK. Read-only Firestore.       |
| `flask/`        | 5000       | Flask-SocketIO face/eye posture analysis for AI interviews.       |
| Firebase        | hosted     | Auth, Firestore, Storage, Cloud Messaging (FCM).                  |
| Docker frontend | 8080 → 80  | Nginx serves SPA and proxies `/api/` and `/socket.io/`.           |

Data rule: **clients never write Firestore directly.** Every mutation goes
through Express so ownership and author identity come from the verified ID
token. Firestore and Storage security rules enforce that.

---

## 2. Prerequisites

Install these on the operator machine:

| Tool             | Version         | Used for                                       |
| ---------------- | --------------- | ---------------------------------------------- |
| Node.js          | 20 LTS or newer | backend + frontend (Docker images use Node 20) |
| npm              | 10+             | workspace scripts                              |
| Python           | 3.11 (exact)    | Flask service. Use NumPy `2.2.6`; see §5.2.    |
| Firebase CLI     | latest          | deploy rules and indexes                       |
| Docker + Compose | latest          | optional container run                         |
| `gcloud` CLI     | latest          | optional backup/restore                        |
| `gsutil`         | latest          | optional Storage CORS and backup               |

Verify:

```powershell
node --version
npm --version
python --version
firebase --version
docker compose version
```

Get these credentials before starting:

- Firebase web app config (public).
- Firebase Admin service account JSON (secret).
- FCM VAPID public key (public).
- Gemini API key (secret, backend only).
- YouTube Data API key and TinyMCE API key (inlined into frontend bundle).
- SMTP credentials, if email reminders are enabled.
- Legacy `MONGODB_URI`, only if running the one-time migration.

---

## 3. Firebase project setup

### 3.1 Create the project

1. Open <https://console.firebase.google.com/> → **Add project**.
2. Name it, disable or enable Analytics as desired, then create.
3. Note the **Project ID**. You need it for the CLI and service account.

### 3.2 Authentication

1. **Build → Authentication → Get started**.
2. **Sign-in method** tab → enable **Email/Password**.
3. **Settings → Authorized domains** → add:
   - `localhost`
   - your deployed frontend host, e.g. `peerly.example.com`
   - `127.0.0.1` only if you browse via that address.
4. Optionally set a custom **Authorized domain** for the Vercel preview URL.

Firebase Auth is the only login system. There is no local JWT store.

### 3.3 Firestore

1. **Build → Firestore Database → Create database**.
2. Choose **Production mode**, then pick a region.
3. Region choice is permanent. Pick one close to your users.
4. Do not create collections by hand. The API and migration create them.

Index definitions live in `firestore.indexes.json`. Deploy them in §3.7.

### 3.4 Storage

1. **Build → Storage → Get started**.
2. Use the default bucket or create one. Note the bucket name.
3. Bucket path used by the app:
   - `projects/{fileName}` — project screenshots.
   - `files/{fileName}` — general files.
   - `videos/{fileName}` — videos.
   - `resumes/{fileName}` — PDF resumes, never publicly readable.

Rules live in `storage.rules`. Deploy them in §3.7.

**Storage rule warning.** Current `storage.rules` allows any signed-in user to
write, overwrite or delete any object under `/files`, `/videos`, `/projects`
and `/resumes`. Object names carry no owner binding. Tighten rules before
production: add a UID segment to each path and require
`request.auth.uid == uid`, or deny client writes and upload through Express.
Firestore rules are server-only and have no equivalent defect.

**Storage CORS.** The browser uploads project screenshots directly to
Storage. Add your production origin to `frontend/cors.json` before applying:

```json
[
  {
    "origin": ["http://localhost:5173", "https://peerly.example.com"],
    "method": ["GET", "POST", "PUT", "DELETE", "HEAD"],
    "responseHeader": ["Content-Type", "Authorization"],
    "maxAgeSeconds": 3600
  }
]
```

Apply it to the bucket:

```powershell
gsutil cors set frontend\cors.json gs://YOUR_PROJECT.appspot.com
gsutil cors get gs://YOUR_PROJECT.appspot.com
```

Replace `YOUR_PROJECT` with your real bucket name. `frontend/cors.json` is
not referenced by `firebase.json`; applying it is a manual step.

### 3.5 Admin SDK credential (secret)

Two supported options:

**Option A — service account JSON in `backend/.env` (used by Docker Compose).**

1. Firebase Console → **Project settings → Service accounts**.
2. Click **Generate new private key** → **Generate key**. Download the JSON.
3. Convert it to a single line and put it in `backend/.env` as
   `FIREBASE_SERVICE_ACCOUNT_JSON`. Escape newlines inside `private_key` as
   `\n`. Do not add real quotes around the whole value beyond the JSON itself.
4. Never put this key in `frontend/.env` or any `VITE_*` variable.

**Option B — Application Default Credentials.**

1. Download the service account JSON to a path outside the repository.
2. Set `GOOGLE_APPLICATION_CREDENTIALS` to that path.
3. `backend/Config/Firebase.js` calls `admin.initializeApp()` with no explicit
   credential when `FIREBASE_SERVICE_ACCOUNT_JSON` is unset. ADC applies.

Rotate the key immediately if it ever appears in source control or a log.

### 3.6 Cloud Messaging and VAPID

1. **Project settings → Cloud Messaging**.
2. Under **Web Push certificates**, click **Generate key pair**.
3. Copy the **public key** into `frontend/.env` as `VITE_FIREBASE_VAPID_KEY`.
4. The private key stays in Firebase. Never store it in the repo.
5. FCM in browsers requires HTTPS (or `localhost`). HTTP production hosts
   cannot register push tokens.

### 3.7 Deploy rules and indexes

```powershell
firebase login
firebase projects:list
firebase use YOUR_PROJECT_ID
firebase deploy --only firestore:rules,firestore:indexes,storage
```

`firebase.json` points to `firestore.rules`, `firestore.indexes.json` and
`storage.rules`. Re-run this command whenever those files change.

Verify in the console:

- Firestore **Rules** tab shows your published rules.
- Firestore **Indexes** tab shows all indexes as **Enabled**.
- Storage **Rules** tab shows your published rules.

Rule summary:

- `users/{uid}` readable only by that UID; never client-writable.
- `users/{uid}/private/**` closed to clients.
- `movies/**` community data readable by all; writes only from Admin SDK.
- Other collections are server-only. See `firestore.rules` for the full set.
- Storage rules are broader than Firestore rules. See §3.4 warning.

---

## 4. Environment files

Never commit `.env` files. Only `.env.example` files are tracked.

### 4.1 `backend/.env`

Copy the example, then fill real values:

```powershell
Copy-Item backend\.env.example backend\.env
```

| Key                              | Required       | Notes                                                        |
| -------------------------------- | -------------- | ------------------------------------------------------------ |
| `PORT`                           | yes            | API port. Default `4000`.                                    |
| `NODE_ENV`                       | yes            | `development` or `production`.                               |
| `CORS_ORIGIN`                    | production     | Comma-separated exact origins. No wildcard with credentials. |
| `FIREBASE_SERVICE_ACCOUNT_JSON`  | yes\*          | Single-line service account JSON. Secret.                    |
| `GOOGLE_APPLICATION_CREDENTIALS` | alt            | Path to service account JSON when using ADC.                 |
| `MONGODB_URI`                    | migration only | Legacy source for `npm run migrate:firestore`.               |
| `GEMINI_API_KEY`                 | yes            | AI features. Secret.                                         |
| `GEMINI_MODEL`                   | no             | Defaults to `gemini-2.5-flash`.                              |
| `GITHUB_TOKEN`                   | no             | Raises GitHub GraphQL quota. Secret.                         |
| `ENABLE_EMAIL_REMINDERS`         | no             | `true` or `false`. Default `false`.                          |
| `ENABLE_PUSH_REMINDERS`          | no             | `true` or `false`. Default `false`.                          |
| `REMINDER_SCHEDULE`              | no             | Five-field cron. Default `0 9 * * *`.                        |
| `MAIL_HOST`, `MAIL_PORT`         | email          | SMTP server and port.                                        |
| `MAIL_USER`, `MAIL_PASSWORD`     | email          | SMTP credentials. Secret.                                    |
| `MAIL_FROM`                      | email          | Verified sender address.                                     |

`*` required unless using ADC.

### 4.2 `frontend/.env`

```powershell
Copy-Item frontend\.env.example frontend\.env
```

| Key                                 | Required | Notes                                                    |
| ----------------------------------- | -------- | -------------------------------------------------------- |
| `VITE_API_URL`                      | yes      | API base, e.g. `http://localhost:4000` or deployed host. |
| `VITE_API_FLASK_URL`                | yes      | Flask base, e.g. `http://localhost:5000`.                |
| `VITE_FIREBASE_API_KEY`             | yes      | Public web config.                                       |
| `VITE_FIREBASE_AUTH_DOMAIN`         | yes      | e.g. `PROJECT.firebaseapp.com`.                          |
| `VITE_FIREBASE_PROJECT_ID`          | yes      | Firebase Project ID.                                     |
| `VITE_FIREBASE_STORAGE_BUCKET`      | yes      | Bucket from §3.4.                                        |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | yes      | Web config.                                              |
| `VITE_FIREBASE_APP_ID`              | yes      | Web config.                                              |
| `VITE_FIREBASE_VAPID_KEY`           | FCM      | Public VAPID key from §3.6.                              |
| `VITE_YOUTUBE_API_KEY`              | no       | YouTube features.                                        |
| `VITE_TINYMCE_API_KEY`              | no       | Rich text editor.                                        |
| `VITE_GITHUB_URL`                   | no       | Footer link. Icon hidden when blank.                     |
| `VITE_LINKEDIN_URL`                 | no       | Footer link.                                             |
| `VITE_X_URL`                        | no       | Footer link.                                             |
| `VITE_DEMO_EMAIL`                   | no       | Leave blank in production.                               |
| `VITE_DEMO_PASSWORD`                | no       | **Leave blank.** Vite inlines it into the JS bundle.     |

**Security:** anything prefixed `VITE_` is public. Never put a service
account, SMTP password, Gemini key or real demo password there. The demo
auto-login feature ships its configured password to every browser; leave both
demo variables empty on any deployed environment.

---

## 5. Local development

### 5.1 Install dependencies

```powershell
npm run install:all
```

### 5.2 Flask environment

Use Python 3.11. `mediapipe<0.11` is required because the code uses the
legacy `mp.solutions` API. On MediaPipe 1.x the app falls back to OpenCV Haar
cascades and prints a warning.

**Before installing.** `flask/requirements.txt` pins `numpy==2.5.5`, which
requires Python `>=3.12`. It cannot install on Python 3.11. Either patch the
pin to `numpy==2.2.6` (requires `>=3.10`) or move to Python 3.12 and re-verify
the MediaPipe fallback. Keep Python 3.11 with the NumPy downgrade: MediaPipe
`0.10.x` does not support Python 3.12.

Also note `gunicorn==27.0.1` has removed the `eventlet` worker used by
`flask/Dockerfile`. Pin `gunicorn<26` with eventlet, or switch to a supported
worker and update `async_mode` in `flask/app.py` to match.

Patch `flask/requirements.txt` first: change `numpy==2.5.5` to
`numpy==2.2.6`. Then:

```powershell
python -m venv flask\.venv
.\flask\.venv\Scripts\Activate.ps1
pip install -r flask\requirements.txt
```

### 5.3 Start

```powershell
npm run dev       # backend + frontend
npm run dev:all   # backend + frontend + Flask
```

| URL                            | Target       |
| ------------------------------ | ------------ |
| <http://localhost:5173>        | frontend     |
| <http://localhost:4000>        | API          |
| <http://localhost:4000/health> | API health   |
| <http://localhost:5000/health> | Flask health |

Stop with `Ctrl+C`. `concurrently -k` stops all child processes.

---

## 6. Health checks and smoke tests

Run these after every start or deploy.

```powershell
# API process is up
curl http://localhost:4000/health

# API process detail
curl http://localhost:4000/health/live

# Firestore Admin SDK connectivity
curl http://localhost:4000/health/ready

# Flask
curl http://localhost:5000/health
```

Expected:

- `/health` → `OK`
- `/health/live` → JSON with `status: UP`, `uptime`, `timestamp`
- `/health/ready` → `{"status":"UP","database":"CONNECTED"}`
- `503 DOWN / DISCONNECTED` means bad service account, wrong project, or
  Firestore API disabled. Check `FIREBASE_SERVICE_ACCOUNT_JSON` first.

Browser smoke list:

1. Sign up a new user. Confirm the doc appears at `users/{uid}` in Firestore.
2. Sign in and out. Confirm protected routes redirect when signed out.
3. Create a project. Confirm the screenshot lands in Storage
   `projects/{fileName}`.
4. Open an AI interview. Confirm Flask connects over `/socket.io/`.
5. Enable notifications on HTTPS or localhost. Confirm a token doc appears
   under `users/{uid}/private/tokens/{token}`.
6. Call each API group once: `/api/user`, `/api/notes`, `/api/groups`,
   `/api/projects`, `/api/events`, `/api/activities`, `/api/notifications`.

---

## 7. Tests, lint and build

```powershell
npm test                       # backend unit tests (12 tests)
npm --prefix frontend run lint
npm run build                  # frontend production build
```

The frontend build writes `frontend/dist/`. Expected non-blocking warnings:

- `lottie-web` uses `eval`.
- `index-*.js` and `LandingPage-*.js` exceed 500 kB.
- npm audit reports advisories in transitive dependencies.

Review `npm audit` separately and upgrade packages on a maintenance window.

---

## 8. One-time Mongo → Firestore migration

Run this only once, from a trusted machine with access to both databases.

Prerequisites:

- Real `MONGODB_URI` and `FIREBASE_SERVICE_ACCOUNT_JSON` in `backend/.env`.
- Every Mongo user already exists in Firebase Auth. Matching is by stored
  `firebaseUid`, then email (case-insensitive). Unmatched users are skipped.
- Firestore rules and indexes already deployed (§3.7).

Order:

```powershell
cd backend
npm run migrate:firestore -- --dry-run
npm run migrate:firestore
```

Then:

1. Review skipped users in the dry-run output. Create their Auth accounts
   and rerun.
2. Verify document counts in the Firebase Console.
3. Restart the API. New writes now go through Express + Admin SDK.
4. Keep the legacy Mongo instance until all reads are verified.
5. Remove `MONGODB_URI` from `backend/.env` and stop Mongo.

Full collection map and cutover notes: `backend/scripts/README.md`.
The script never deletes Mongo data. Do not run it against production twice
without a fresh backup; target IDs are overwritten with `merge: false`.

---

## 9. Docker Compose

Create a root `.env` file with the frontend build variables. These are
inlined into the JS bundle at image build time:

```dotenv
VITE_YOUTUBE_API_KEY=
VITE_TINYMCE_API_KEY=
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_FIREBASE_VAPID_KEY=
```

Backend secrets come from `backend/.env` via `env_file`. Already populated by
§4.1.

**Three blockers before `docker compose up --build`:**

1. `flask/requirements.txt` pins NumPy `2.5.5`; the image is Python 3.11.
   Change the pin to `numpy==2.2.6` (§5.2), otherwise the image build fails.
2. `flask/Dockerfile` runs `gunicorn -k eventlet`; Gunicorn 27 removed that
   worker. Pin `gunicorn<26` or change the worker and `async_mode` together.
3. `docker-compose.yml:23` sets `VITE_API_URL: /api`. Client code appends
   `/api/...` (for example `AuthSlice.js:102`), producing `/api/api/user`.
   Set `VITE_API_URL: ""` and rebuild. Nginx already proxies `/api/` to the
   backend, so the empty base is correct. Keep `VITE_API_FLASK_URL: /socket.io`.

Build and start:

```powershell
docker compose up --build
docker compose ps
docker compose logs -f backend
```

| Service          | Host URL                |
| ---------------- | ----------------------- |
| frontend + Nginx | <http://localhost:8080> |
| backend          | <http://localhost:4000> |
| Flask            | <http://localhost:5000> |

Nginx proxies `/api/` to `backend:4000` and `/socket.io/` to `flask:5000`
with WebSocket upgrade headers.

Operations:

```powershell
docker compose restart backend
docker compose down
docker compose down -v        # deletes local volumes; do not use for data you need
docker compose up --build -d  # detached
```

Change any `VITE_*` value → rebuild the frontend image. Editing a running
container has no effect.

---

## 10. Hosting deployment

### 10.1 Backend on Vercel

`backend/vercel.json` uses `@vercel/node` with `index.js` as the function.
`index.js` skips `app.listen()` when `process.env.VERCEL` is set.

1. Import the `backend/` directory as a Vercel project.
2. Add every `backend/.env` key as a Vercel environment variable.
3. Set `CORS_ORIGIN` to the frontend origin.
4. Set `NODE_ENV=production`.
5. Deploy, then call `https://<backend-host>/health/ready`.

Note: Vercel functions are stateless. Schedulers in `Mail.js` and
`PushController.js` are not reliable on serverless; run reminders from the
Docker backend or a dedicated worker instead.

### 10.2 Frontend on Vercel

`frontend/vercel.json` uses `@vercel/static-build` with `distDir: dist` and
rewrites all paths to `/index.html`.

1. Import the `frontend/` directory as a Vercel project.
2. Add all `frontend/.env` values as Vercel environment variables.
3. Set `VITE_API_URL` to the deployed backend origin.
4. Set `VITE_API_FLASK_URL` to the deployed Flask origin.
5. Deploy, then open a deep link such as `/project/test` and confirm the SPA
   loads, not a 404.

### 10.3 Flask service

Flask is not configured for Vercel. Run it on a container host, a VM, or
behind the Docker Nginx proxy. It needs `libgl1` and `libglib2.0-0` at
runtime (already in `flask/Dockerfile`). Expose port 5000 only to Nginx or a
private network; Socket.IO CORS is currently `*` in `flask/app.py:16`.

### 10.4 Post-deploy checklist

- Auth **Authorized domains** contains the frontend host.
- Storage CORS contains the frontend host.
- `CORS_ORIGIN` on backend exactly matches the frontend origin.
- Frontend and backend `VITE_FIREBASE_*` values point at the same project.
- VAPID key matches the Firebase project.
- Site uses HTTPS. Browser push fails otherwise.

---

## 11. Routine operations

### Reminder schedulers

Started in `backend/index.js`:

- `MailController.startMailScheduler()` when defined.
- `startPushScheduler()` unconditionally.

Control them with `ENABLE_EMAIL_REMINDERS`, `ENABLE_PUSH_REMINDERS` and
`REMINDER_SCHEDULE`. Cron format is five fields, e.g. `0 9 * * *` for 09:00
daily. An invalid value can throw at startup; validate before changing.

### Rate limiting

`/api/*` is limited to 300 requests per 15 minutes per client
(`backend/index.js:33-39`). Raise the limit only after checking abuse logs.

### CORS

`CORS_ORIGIN` accepts a comma-separated list. Example:

```dotenv
CORS_ORIGIN=https://peerly.example.com,https://staging.peerly.example.com
```

Keep it explicit in production. Leaving it unset reflects any origin while
sending credentials.

### Logs

```powershell
docker compose logs -f backend
docker compose logs -f flask
docker compose logs -f frontend
```

Backend logs include AI failures as `Roadmap generation failed:` and
unhandled errors as `Unhandled request error:`. Do not log `.env` contents.

### Routine maintenance

- Rotate Firebase service account and SMTP passwords on a schedule.
- Re-run `firebase deploy --only firestore:rules,firestore:indexes,storage`
  after any rules change.
- Re-apply Storage CORS after replacing the bucket.
- Review `npm audit` monthly and upgrade with a full test pass. Current
  baseline: backend 4 critical / 23 high, frontend 2 critical / 21 high,
  root 4 high. Treat upgrade as a tracked remediation task.
- Restrict the YouTube API key by HTTP referrer, API and quota. It ships in
  the browser bundle via `VITE_YOUTUBE_API_KEY`.
- Re-run lint, tests and build before every release.

---

## 12. Backup and restore

Create a dedicated backup bucket, e.g. `gs://peerly-backups`.

### Firestore export

```powershell
gcloud firestore export gs://peerly-backups/firestore/2026-11-22 --project=YOUR_PROJECT_ID
```

Schedule this daily. Keep at least 7 daily and 4 weekly exports.

### Firestore restore

Restoring replaces or merges collection data. Test in a staging project first.

```powershell
gcloud firestore import gs://peerly-backups/firestore/2026-11-22 --project=YOUR_PROJECT_ID
```

### Storage backup

```powershell
gsutil -m rsync -r gs://YOUR_PROJECT.appspot.com .\backup\storage
```

Restore:

```powershell
gsutil -m rsync -r -d .\backup\storage gs://YOUR_PROJECT.appspot.com
```

`-d` deletes remote objects not present locally. Use with care.

### Auth backup

Firebase Auth has no simple export. Keep the user list via the Admin SDK or
the console, and rely on the Firestore `users/{uid}` export for profile data.
A new Firebase project requires users to sign in again to recreate UIDs.

---

## 13. Rollback

| Layer     | Rollback action                                                              |
| --------- | ---------------------------------------------------------------------------- |
| Frontend  | Redeploy the previous Vercel deployment, or rebuild the previous image tag.  |
| Backend   | Redeploy the previous Vercel deployment or image tag. Keep rules compatible. |
| Firestore | Import the last known-good export (§12). Merge where possible.               |
| Storage   | `gsutil rsync -d` from the last backup.                                      |
| Rules     | Restore the previous rules file and re-run `firebase deploy`.                |
| Migration | No automated reverse. Keep Mongo intact until cutover is verified.           |

Firestore has no schema migration to roll back. Code changes that reinterpret
existing fields need a compatible read path, not a DB downgrade.

---

## 14. Troubleshooting

| Symptom                        | Likely cause                                                                                       | Action                                                                                                                             |
| ------------------------------ | -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `/health/ready` returns 503    | Bad service account, wrong project, Firestore API off                                              | Check env key name, JSON validity, and Firebase console.                                                                           |
| Firebase init error at startup | Missing credential env var, missing `GOOGLE_APPLICATION_CREDENTIALS` file, or malformed inline JSON | Check `backend/.env`; set one credential source, use an existing path, and match the web project ID.                                |
| Every `/api/*` returns 403     | Backend cannot verify Firebase ID tokens                                                           | Restore the service account; backend now fails fast when the credential is missing or its path is invalid.                        |
| Roadmap routes return 404      | Fixed: router now serves `/api/roadmap` plus legacy aliases                                        | Restart backend after pulling the fix.                                                                                             |
| CORS error in browser          | `CORS_ORIGIN` missing or wrong                                                                     | Set exact frontend origin, no trailing slash.                                                                                      |
| Storage upload blocked by CORS | Production origin missing from `frontend/cors.json`                                                | Add origin and re-run `gsutil cors set`.                                                                                           |
| Push toggle does nothing       | Placeholder or invalid VAPID key is ignored by the client                                          | Add the real public key from Firebase console, then restart Vite (§3.6).                                                          |
| FCM token not registered       | HTTP site or domain not authorized                                                                 | Check §3.6 and §10.4.                                                                                                              |
| Push not delivered             | Service account lacks messaging permission, or token stale                                         | Re-check IAM, re-register on client, inspect token docs.                                                                           |
| AI features return 502         | Missing/invalid `GEMINI_API_KEY`                                                                   | Set a real key in `backend/.env` and restart.                                                                                      |
| Interview score dropped to 0   | Gemini failure recorded as score 0 in `interviewController.js:138-158`                             | Fix pending; reset that interview after AI recovers.                                                                               |
| Login page shows demo account  | `VITE_DEMO_EMAIL` / `VITE_DEMO_PASSWORD` set                                                       | Clear both and rebuild.                                                                                                            |
| Blank first screen             | Auth init awaits a profile fetch with no timeout                                                   | Check API reachability; fix pending in `frontend/src/Features/Auth/authInit.js`.                                                   |
| Broken favicon on nested route | Relative `href="campus.png"` in `frontend/index.html:5`                                            | Change to `/campus.png`.                                                                                                           |
| Deep link 404                  | Missing SPA rewrite                                                                                | Add catch-all → `/index.html` (already in Vercel and Nginx configs).                                                               |
| Flask falls back to Haar       | MediaPipe 1.x installed                                                                            | Install Python 3.11 with `mediapipe<0.11`.                                                                                         |
| Migration skips users          | Auth accounts missing                                                                              | Create them in Firebase Auth and rerun the migration.                                                                              |

---

## 15. Known issues affecting operations

These are confirmed by the line-by-line audit and are **not fixed** in this
runbook:

1. **P0 — Roadmap 404.** `backend/Routes/roadmapRoute.js:15-19` declares
   `/roadmap`, `/roadmap/:id`, etc., while `backend/index.js:93` mounts it at
   `/api/roadmap`. Effective paths are `/api/roadmap/roadmap`. All roadmap UI
   calls fail until the router paths or mount point change.
2. **P0 — Flask image cannot build.** `numpy==2.5.5` needs Python `>=3.12`
   but `flask/Dockerfile` uses `python:3.11-slim`. Gunicorn 27 also removed
   the `eventlet` worker used in its CMD. Both need fixes before Docker run.
3. **P1 — dotenv order.** `backend/index.js:7` and the migration script load
   dotenv after ES module imports. When credentials exist only in `.env`,
   Firebase may initialize before they load. Export env vars in the shell or
   move `import "dotenv/config"` to the first line.
4. **P1 — Docker API base doubles `/api`.** `docker-compose.yml:23` sets
   `VITE_API_URL: /api`; clients append `/api/...`. Requests hit
   `/api/api/...`. Set it to `""` and rebuild (§9).
5. **P1 — demo password exposure.** `VITE_DEMO_PASSWORD` is inlined into the
   browser bundle. Leave it empty in every deployed environment.
6. **P1 — AI failure scoring.** `interviewController.js:138-158` saves
   `score: 0` on Gemini failure and lowers `finalScore`. Reset affected
   interviews after the AI recovers.
7. **P1 — Storage rules allow cross-user writes/deletes.** See §3.4 warning.
8. **P1 — Flask socket rooms have no authorization.** `flask/app.py:16,178-211`
   allows any origin to join any room by `interviewId`. Verify Firebase ID
   tokens on connect/join and restrict CORS origins.
9. **P1 — dependency advisories.** Backend, frontend and root lockfiles all
   contain critical/high advisories (§11).
10. **P2 — production Storage CORS** missing from `frontend/cors.json`.
11. **P2 — CORS reflection** when `CORS_ORIGIN` is unset.
12. **P2 — unvalidated Firestore path IDs** in `ActivityController.js` and
    `NotesController.js`.
13. **Legacy tree.** `CampusCompass/` is ignored and non-canonical, but still
    contains hardcoded Gmail, Gemini, TinyMCE and YouTube keys. Do not copy it
    into any live app; rotate those credentials if ever used.

Apply code fixes before treating this runbook as a production sign-off.
