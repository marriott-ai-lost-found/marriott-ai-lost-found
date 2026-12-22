---
name: marriott-testing-playwright
description: Testing workflow for Marriott Lost & Found using Playwright (real browser E2E across all four roles, screenshots, console/network error checks, responsive viewports), pytest unit tests, and RLS security tests. Use when running or extending tests.
---

# Testing Playbook

## Prasyarat runtime
1. AI service: `cd ai-service && python app.py` (port 8001). First request downloads models; call `POST /warmup` once.
2. Backend: `cd backend && python run.py` (port 5000).
3. Frontend: `cd frontend && npm run dev` (port 5173, proxies `/api` → 5000).
4. Seed demo data once: `python backend/scripts/seed_demo.py` (creates properties, demo accounts `*@marriott-demo.test` with password `Marriott#2026`, images, reports, matches, claims, returns, backdated trends). Summary in `docs/seed_summary.json`.

## Test commands
- Unit tests (scoring/engine): `python -m pytest tests/backend -q`
- RLS & Storage security via Supabase REST with user JWTs: `python -m pytest tests/security -q`
- E2E: `cd tests/frontend && npm install && npx playwright test` (uses installed Chrome `channel: 'chrome'`, baseURL http://127.0.0.1:5173, workers=1, serial specs 01–06).
- AI evaluation: `python ai-service/evaluation/evaluate.py`.

## E2E conventions (tests/frontend/specs/)
- `helpers.ts`: `login(page, email)`, `logout`, `asset(name)` from `seed_assets/`, `trackErrors(page)` + `expectNoErrors` (fails on pageerror, console errors, and any `/api/` response ≥ 400), `shot(page, name)` → `screenshots/<name>.png`.
- Role coverage: 01 auth/access guards, 02 guest (report + upload + AI matching + claim + notifications), 03 housekeeping (found item create/update), 04 admin (reports, matches, claim verification, returns, property isolation), 05 global manager (dashboard, analytics filters + CSV export, properties CRUD, users, audit), 06 responsive (390×844 mobile & 820×1180 tablet; checks no horizontal overflow).
- Specs are designed to be re-runnable: steps that mutate demo state (claim, claim review, return updates) check whether the action/button is still available before acting.
- Never claim a feature works without a passing Playwright run; inspect screenshots and error trackers.
