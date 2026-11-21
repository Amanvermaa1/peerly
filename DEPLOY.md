# Peerly — Deployment Guide

## Layout

```
F:\studenthub\
├── backend/    Node + Express API (port 4000)
├── frontend/   React + Vite SPA (port 5173 locally, port 80 in Docker)
├── flask/      Flask-SocketIO face-analysis service (port 5000)
└── docker-compose.yml
```

All paths below assume you are in the repository root (`F:\studenthub`).
The app is named **Peerly**; the folder name is intentionally unchanged.

---

## Local development

```bash
npm install
npm run dev       # backend + frontend
npm run dev:all   # also starts the Flask service
```

Start MongoDB separately (`docker run -d -p 27017:27017 mongo:7`) or use Atlas
and set `MONGODB_URI` in `backend/.env`.

---

## Docker Compose

```bash
docker compose up --build
```

| Service | URL |
| --- | --- |
| Frontend | http://localhost:8080 |
| Backend | http://localhost:4000/health |
| Flask | http://localhost:5000/health |
| MongoDB | localhost:27017 |

The nginx config in `frontend/nginx.conf` proxies `/api/*` to `backend:4000`
and `/socket.io/*` to `flask:5000`.

---

## Production notes

- Set a strong `ACCESS_TOKEN_SECRET_CODE` in `backend/.env`.
- Set `CORS_ORIGIN` to the deployed frontend origin.
- Provide real `GEMINI_API_KEY`, `VITE_YOUTUBE_API_KEY`, `VITE_TINYMCE_API_KEY`
  and Firebase values. Placeholder keys disable the related features.
- `frontend/Dockerfile` accepts the `VITE_*` build args declared in
  `docker-compose.yml`; Vite inlines them at build time.
- For static hosting (Vercel/Netlify), deploy the `frontend/` directory and set
  the environment variables there; route all paths to `index.html`.
- Deploy `backend/` to a Node host and `flask/` to a Python host if you do not
  use Docker Compose. Both expose `/health`.

---

## Troubleshooting

- `MongoDB connection failed` → check `MONGODB_URI` or the `mongo` service.
- `Gemini is not configured` → add `GEMINI_API_KEY` and restart the backend.
- Blank frontend → confirm the production API URL is `/api` when proxied, or
  the full backend URL when hosted separately.
- Webcam analysis unavailable → start the Flask service and set
  `VITE_API_FLASK_URL` to its Socket.IO endpoint.
