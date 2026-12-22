---
name: marriott-backend-flask
description: Flask REST API conventions for the Marriott Lost & Found backend (blueprints, psycopg pool, Supabase JWT verification, role/property authorization, storage uploads, notifications & audit logs). Use when adding or changing backend endpoints.
---

# Backend Conventions (Flask + psycopg3 + Supabase)

- Entry `backend/run.py` → `app/__init__.py:create_app()`. Blueprints registered under `/api` in `app/routes/__init__.py`.
- Config from root `.env` via `app/config.py`. Backend connects to PostgreSQL through the session pooler `DATABASE_URL` as role `postgres` (trusted backend; RLS still protects direct Data API clients).
- DB helpers in `app/db.py`: `get_conn()` context manager (transaction commits on exit), `fetch_all`, `fetch_one`, `row`, `rows`, `jsonable`.
- Authentication: `@require_auth` / `@require_roles('admin','global_manager')` from `app/middleware/auth.py`. Token is verified against `GET {SUPABASE_URL}/auth/v1/user`; profile (role, property_id) loaded from `public.profiles`; cached 8 seconds; call `invalidate_auth_cache()` after role changes.
- **Authorization is always enforced server-side**, not only by hiding UI:
  - guest → only own reports/claims/returns/notifications (`guest_id = g.user['id']`).
  - housekeeping/admin → only rows whose `property_id` (or found item's property for claims/returns) equals `g.user['property_id']`.
  - global_manager → all properties; only role allowed to manage properties/users/audit logs.
  - housekeeping cannot change item status beyond `stored`/`unclaimed` and cannot review matches/claims.
- Errors: raise `bad_request`, `unauthorized`, `forbidden`, `not_found`, `conflict` from `app/errors.py`; handled globally as `{"error": {"message", "code", "details"}}`.
- Validation: `app/utils/validation.py` (`require_fields`, `clean_str`, `parse_date`, `validate_image` using Pillow verify + MIME/size/dimensions, `is_uuid`).
- Uploads: validate image first; storage path conventions:
  - lost: `lost-item-images/<guest_uid>/<property_id>/<report_id>.<ext>`
  - found: `found-item-images/<property_id>/<uploader_uid>/<item_id>.<ext>`
  All storage calls use the requesting user's JWT (`g.token`) so Storage RLS applies; signed URLs via `storage.create_signed_url`.
- Side effects inside the same DB transaction: `add_notification`, `notify_property_admins`, `add_audit` from `app/services/audit.py`. Every state-changing endpoint writes an audit log.
- AI matching orchestration lives in `app/services/matching.py` (embedding cache in `item_embeddings`, top-12 saved to `match_results`, upsert on `(lost_report_id, found_item_id)` preserving review status).
- Claim rules: claim requires an existing `match_results` row with `review_status='approved'`, own report, no other active claim; approval creates one `return_records` row (`claim_approved`); returns follow `ALLOWED_TRANSITIONS` in `routes/returns.py`.
- Tests: `pytest tests/backend -q` (pure unit tests) and `pytest tests/security -q` (RLS via Supabase REST with demo JWTs).
