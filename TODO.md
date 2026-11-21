# Peerly — Status and Next Steps

## Completed

- [x] Fixed backend auth, JWT handling, uploads, Mongo connection, CORS and error responses.
- [x] Restored all routes and fixed the missing `Roadmap` import that blocked startup.
- [x] Rebuilt AI interview, roadmap, tracker, profile, community and YouTube flows against real APIs.
- [x] Added light emerald/amber theme with no blue or purple colors.
- [x] Replaced the top navbar with a responsive left sidebar.
- [x] Renamed the app from CampusCompass to Peerly.
- [x] Flattened the project into the repository root: `backend/`, `frontend/`, `flask/`.
- [x] Kept `F:\studenthub` as the workspace folder name; the app itself is Peerly.
- [x] Added Docker Compose, deployment docs and workspace scripts.
- [x] `npm run lint`, `npm run build` and backend syntax checks pass.

## Remaining work

### Configuration
- [ ] Replace placeholder API keys in `backend/.env` and `frontend/.env`:
      Gemini, YouTube, TinyMCE and Firebase.
- [ ] Replace `MAIL_FROM` with a real mailbox and configure SMTP if email reports are needed.

### Quality
- [ ] Add automated tests for auth, roadmap CRUD and interview reset flows.
- [ ] Split the large Vite bundle with route-level lazy loading.
- [ ] Update the stale `caniuse-lite` database to remove the browserslist warning.

### Features
- [ ] Improve the MediaPipe fallback so eye-contact scoring works on Python 3.14
      without the legacy `mp.solutions` API.
- [ ] Add an authenticated mobile navigation profile menu.
- [ ] Replace placeholder social links in the footer with real project links.

### Deployment
- [ ] Verify `docker compose up --build` on a machine with Docker installed.
- [ ] Deploy backend and frontend to the chosen hosts and update `CORS_ORIGIN`.
