# Peerly — Status and Next Steps

## Completed

- [x] Ported backend auth to Firebase Auth and persistence to Firestore; uploads use Firebase Storage.
- [x] Restored all routes and fixed the missing `Roadmap` import that blocked startup.
- [x] Rebuilt AI interview, roadmap, tracker, profile, community and YouTube flows against real APIs.
- [x] Added light emerald/amber theme with no blue or purple colors.
- [x] Replaced the top navbar with a responsive left sidebar.
- [x] Renamed the app from CampusCompass to Peerly.
- [x] Flattened the project into the repository root: `backend/`, `frontend/`, `flask/`.
- [x] Kept `F:\studenthub` as the workspace folder name; the app itself is Peerly.
- [x] Added Docker Compose, deployment docs and workspace scripts.
- [x] `npm run lint`, `npm run build` and backend syntax checks pass.
- [x] Added roadmap data-transition tests alongside auth, reset and activity tests.
- [x] Removed the unused Radix toast stack; `react-toastify` is the only toast system.
- [x] Labeled Internshala job listings as an experimental unofficial scrape.

## Remaining work

### Configuration
- [ ] Replace placeholder API keys in `backend/.env` and `frontend/.env`:
      Gemini, YouTube, TinyMCE and Firebase.
- [ ] Put the real Firebase Admin service account JSON in `backend/.env` and
      deploy `firestore.rules`, `storage.rules` and `firestore.indexes.json`.
- [ ] Generate a VAPID key pair and set `VITE_FIREBASE_VAPID_KEY`.
- [ ] Replace `MAIL_FROM` with a real mailbox and configure SMTP if email reports are needed.
- [ ] Set `VITE_GITHUB_URL`, `VITE_LINKEDIN_URL` and `VITE_X_URL` for footer social links.

### Migration
- [ ] Run `npm run migrate:firestore -- --dry-run`, review skipped users, then
      run the real import. See `backend/scripts/README.md`.
- [ ] Verify Firestore reads and FCM delivery on a deployed HTTPS host.

### Quality
- [x] Added automated tests for auth, roadmap CRUD and interview reset flows.
- [x] Split the large Vite bundle with route-level lazy loading.
- [x] `caniuse-lite` is current; the browserslist warning does not reproduce.

### Features
- [ ] Tune the Haar eye-contact fallback on a real camera.
- [x] Add an authenticated mobile navigation profile menu.
- [ ] Set real project URLs for the footer social links.

### Deployment
- [ ] Verify `docker compose up --build` on a machine with Docker installed.
- [ ] Deploy backend and frontend to the chosen hosts and update `CORS_ORIGIN`.
