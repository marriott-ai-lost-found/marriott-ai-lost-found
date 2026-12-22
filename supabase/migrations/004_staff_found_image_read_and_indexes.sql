-- 004_staff_found_image_read_and_indexes.sql
-- Tujuan:
--  1) Staf properti mana pun (housekeeping/admin) boleh melihat foto BARANG TEMUAN
--     untuk keperluan peninjauan kandidat lintas properti (foto barang temuan bukan data pribadi tamu).
--     Guest tetap tidak boleh membaca bucket found-item-images.
--  2) Index tambahan untuk filter tanggal & analytics.

DROP POLICY IF EXISTS "Authorized staff view found item images" ON storage.objects;
CREATE POLICY "Authorized staff view found item images"
ON storage.objects FOR SELECT TO authenticated
USING (
    bucket_id = 'found-item-images'
    AND (
        public.is_global_manager()
        OR public.current_user_role() IN ('housekeeping'::public.user_role, 'admin'::public.user_role)
    )
);

CREATE INDEX IF NOT EXISTS idx_lost_reports_created_at ON public.lost_reports (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_lost_reports_lost_date ON public.lost_reports (lost_date DESC);
CREATE INDEX IF NOT EXISTS idx_found_items_created_at ON public.found_items (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_found_items_found_date ON public.found_items (found_date DESC);
CREATE INDEX IF NOT EXISTS idx_claims_created_at ON public.claims (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_return_records_claim ON public.return_records (claim_id);
