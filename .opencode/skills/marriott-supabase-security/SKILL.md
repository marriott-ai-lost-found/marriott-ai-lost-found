---
name: marriott-supabase-security
description: Supabase database, RLS, Storage, and secrets handling for the Marriott Lost & Found project (existing 9-table schema, migrations 001-005, pooler connection, storage path rules, anti-escalation trigger). Use before touching SQL, policies, storage, or credentials.
---

# Supabase & Security Rules

## Database
- Project ref `kqwlrhbjkahkacncsrvv`, region pooler `aws-0-eu-west-1.pooler.supabase.com`.
- Direct host `db.<ref>.supabase.co` is IPv6-only → always use the session pooler URL in `.env` (`DATABASE_URL`), user `postgres.<ref>`.
- 9 existing tables in `public`: properties, profiles, lost_reports, found_items, match_results, claims, return_records, notifications, audit_logs (+ `item_embeddings` cache added by migration 005). All have RLS enabled. Do not drop/recreate; never delete existing data.
- Migrations are additive SQL files in `supabase/migrations/`; apply with `python supabase/apply_migrations.py [files...]`. Applied so far:
  - 001 grants: anon revoked; authenticated SELECT/INSERT/UPDATE/DELETE with RLS; service_role ALL; execute grants for trigger functions.
  - 002 trigger `trg_guard_profile_privileges`: blocks changes to `profiles.role`, `property_id`, `email`, `id` unless Global Manager (JWT) or direct backend role (postgres/service_role).
  - 003 storage policy fix for lost-item-images: path `<guest_uid>/<property_id>/<file>`; staff of `folder[2]` property can read.
  - 004 staff can read found-item-images across properties; date indexes.
  - 005 `item_embeddings` cache: RLS enabled, no policies, not granted to anon/authenticated (backend only).

## Storage
- Private buckets `lost-item-images` and `found-item-images` (5 MB, jpeg/png/webp).
- Never make buckets public. Access only via Storage RLS with user JWT or short-lived signed URLs created after backend authorization.
- Do not confuse guest user UUID with property UUID in path checks (this was the original F-03 bug).

## Secrets
- All secrets live in root `.env` (gitignored). Never commit `.env`; `frontend/.env` holds only the publishable key.
- Never print or log the database password, service role key, or tokens. Never expose `DATABASE_URL` or secret keys to the frontend.
- Tests verifying security live in `tests/security/test_rls.py`.

## Role model
- `profiles.role` ∈ guest, housekeeping, admin, global_manager; staff accounts are created/assigned only by Global Manager or seed script. New signups always become `guest` via `handle_new_user()`.
