-- 006_guest_matched_found_image_read.sql
-- Tujuan: tamu boleh melihat foto barang temuan HANYA jika barang tersebut merupakan
-- kandidat AI matching untuk laporan kehilangan miliknya sendiri (ditampilkan pada kartu kandidat).
-- Staf (housekeeping/admin) & Global Manager tetap dapat melihat semua foto barang temuan (migrasi 004).
-- Guest tidak dapat melihat foto barang temuan lain yang tidak terkait laporannya.

CREATE OR REPLACE FUNCTION public.guest_can_view_found_image(obj_name text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.match_results mr
        JOIN public.lost_reports lr ON lr.id = mr.lost_report_id
        JOIN public.found_items fi ON fi.id = mr.found_item_id
        WHERE lr.guest_id = (SELECT auth.uid())
          AND fi.image_url = obj_name
    );
$$;

REVOKE ALL ON FUNCTION public.guest_can_view_found_image(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.guest_can_view_found_image(text) TO authenticated, service_role;

DROP POLICY IF EXISTS "Authorized staff view found item images" ON storage.objects;
CREATE POLICY "Authorized staff view found item images"
ON storage.objects FOR SELECT TO authenticated
USING (
    bucket_id = 'found-item-images'
    AND (
        public.is_global_manager()
        OR public.current_user_role() IN ('housekeeping'::public.user_role, 'admin'::public.user_role)
        OR public.guest_can_view_found_image(name)
    )
);
