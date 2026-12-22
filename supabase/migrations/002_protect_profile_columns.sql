-- 002_protect_profile_columns.sql
-- F-01: Cegah eskalasi hak akses. User hanya boleh mengubah full_name & phone miliknya.
-- Perubahan role, property_id, email hanya boleh oleh Global Manager (via JWT)
-- atau koneksi backend tepercaya (role postgres / service_role).

CREATE OR REPLACE FUNCTION public.guard_profile_privileges()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
    IF NEW.role IS DISTINCT FROM OLD.role
       OR NEW.property_id IS DISTINCT FROM OLD.property_id
       OR NEW.email IS DISTINCT FROM OLD.email
       OR NEW.id IS DISTINCT FROM OLD.id
    THEN
        -- Koneksi backend langsung / service role selalu diizinkan.
        IF current_user IN ('postgres', 'service_role', 'supabase_admin') THEN
            RETURN NEW;
        END IF;
        -- Global Manager yang terautentikasi via JWT boleh mengubah.
        IF public.is_global_manager() THEN
            RETURN NEW;
        END IF;
        RAISE EXCEPTION 'Hanya Global Manager yang boleh mengubah role, property assignment, atau email'
            USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_profile_privileges ON public.profiles;
CREATE TRIGGER trg_guard_profile_privileges
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.guard_profile_privileges();
