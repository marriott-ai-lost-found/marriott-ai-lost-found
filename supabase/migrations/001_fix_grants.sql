-- 001_fix_grants.sql
-- F-02: authenticated & service_role kehilangan hak DML; anon memiliki TRUNCATE.
-- Additive & non-destructive: hanya mengatur privileges, RLS tetap aktif.

-- 1. Anon tidak boleh menyentuh tabel aplikasi sama sekali.
REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA public FROM anon;
REVOKE ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public FROM anon;
REVOKE ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA public FROM anon;

-- 2. Authenticated: DML secukupnya; RLS yang membatasi baris.
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- 3. Service role (backend tepercaya via Data API) mendapat akses penuh.
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO service_role;

-- 4. Default privileges untuk objek baru yang dibuat role postgres di schema public.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
    REVOKE ALL ON TABLES FROM anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
    GRANT ALL ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
    GRANT USAGE, SELECT ON SEQUENCES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
    GRANT ALL ON SEQUENCES TO service_role;

-- 5. Hardening fungsi helper: bukan lagi executable oleh PUBLIC/anon.
REVOKE EXECUTE ON FUNCTION public.current_user_property() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.current_user_role() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.is_global_manager() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.is_property_staff(uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.generate_lost_report_code() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.generate_found_item_code() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.update_updated_at() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.current_user_property() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_global_manager() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_property_staff(uuid) TO authenticated, service_role;

-- Trigger functions dijalankan dengan hak pemanggil (SECURITY INVOKER),
-- sehingga role yang melakukan INSERT/UPDATE tetap membutuhkan EXECUTE.
GRANT EXECUTE ON FUNCTION public.generate_lost_report_code() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.generate_found_item_code() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.update_updated_at() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO supabase_auth_admin, service_role;
