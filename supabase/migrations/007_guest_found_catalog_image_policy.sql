-- 007_guest_found_catalog_image_policy.sql
-- Fitur "Cari Barang Temuan" untuk Guest: guest yang login boleh melihat foto barang temuan
-- yang masih tersedia (status stored/matched) agar dapat mencocokkan secara visual sebelum
-- membuat laporan. Barang yang sudah dikembalikan/unclaimed tetap tertutup untuk guest lain.
-- Fungsi tetap menolak objek yang tidak terhubung ke baris found_items (dibuktikan test security).

CREATE OR REPLACE FUNCTION public.guest_can_view_found_image(obj_name text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.found_items fi
        LEFT JOIN public.match_results mr ON mr.found_item_id = fi.id
        LEFT JOIN public.lost_reports lr ON lr.id = mr.lost_report_id
        WHERE fi.image_url = obj_name
          AND (
              lr.guest_id = (SELECT auth.uid())
              OR fi.status IN ('stored', 'matched')
          )
    );
$$;

REVOKE ALL ON FUNCTION public.guest_can_view_found_image(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.guest_can_view_found_image(text) TO authenticated, service_role;
