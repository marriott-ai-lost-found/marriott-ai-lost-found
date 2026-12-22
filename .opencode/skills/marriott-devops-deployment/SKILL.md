---
name: marriott-devops-deployment
description: DevOps, environment configuration, and deployment notes for Marriott Lost & Found (local run, .env layout, Git/GitHub hygiene, running services, troubleshooting). Use when starting services, configuring environments, committing, or deploying.
---

# DevOps & Environment

## Environment files
- Root `.env` (gitignored, required by backend, seed, AI evaluation):
  - `SUPABASE_URL`, `SUPABASE_ANON_KEY` (publishable key ok), optional `SUPABASE_SERVICE_ROLE_KEY`
  - `DATABASE_URL` = `postgresql://postgres.kqwlrhbjkahkacncsrvv:<DB_PASSWORD>@aws-0-eu-west-1.pooler.supabase.com:5432/postgres`
  - optional tuning: `AI_SERVICE_URL`, `AI_TIMEOUT`, `AI_VISUAL_WEIGHT` (0.6), `AI_TEXT_WEIGHT` (0.4), `AI_HIGH_THRESHOLD` (85), `AI_MEDIUM_THRESHOLD` (65), `SIGNED_URL_TTL` (600), `MAX_UPLOAD_MB` (5), `CORS_ORIGINS`, `BACKEND_PORT` (5000).
- `frontend/.env`: only `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_BASE_URL=/api`. Copy from `frontend/.env.example` on a new machine.
- `.env.example` (root) documents every variable without secrets. Never commit `.env`, `seed_assets/`, `node_modules/`, `dist/`, logs, or test artifacts (see `.gitignore`).

## Local run (Windows, Python 3.12 at %LOCALAPPDATA%\Programs\Python\Python312\python.exe, Node 26 at C:\Program Files\nodejs)
1. First time: `python -m pip install -r backend/requirements.txt -r ai-service/requirements.txt` and `npm install` in `frontend/` and `tests/frontend/`.
2. `python supabase/apply_migrations.py` (idempotent-safe additive SQL; run only files not yet applied).
3. Start AI service (`python ai-service/app.py`), warm up models (`POST http://127.0.0.1:8001/warmup`).
4. Start backend (`python backend/run.py`), frontend (`npm run dev`).
5. Seed: `python backend/scripts/seed_demo.py`.
6. Verify: `GET http://127.0.0.1:5000/api/health` returns `database: true` and AI health.

## Git/GitHub
- Initialize git in project root; commit source, migrations, docs, tests. Never commit secrets or downloaded assets. If a remote is required, ask the user for repo URL/account before pushing.

## Deployment notes (prototype)
- Backend can be served with gunicorn/waitress behind HTTPS reverse proxy; AI service needs persistent process with models cached; frontend `npm run build` → static `dist/` with `VITE_*` env at build time.
- For hosted deployment, set env vars in the platform secret manager, use a pooler connection string, restrict CORS to the frontend origin, and keep the service role key server-side only.

## Troubleshooting
- DB auth fails: verify pooler host/region, user `postgres.<ref>`, URL-encoded password.
- `42501 permission denied` on Data API: apply migration 001.
- AI matching 503: AI service not running; first call slow while models download.
- Images blank: signed URL expired (reload) or storage policy mismatch.
- Login fails with "Email not confirmed": use seeded demo accounts (already confirmed) or confirm email via inbox.
