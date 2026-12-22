-- 003_fix_lost_image_storage_policy.sql
-- F-03: Policy SELECT lost-item-images membandingkan folder[1] (UUID guest) dengan property_id.
-- Konvensi path baru: lost-item-images/<guest_uid>/<property_id>/<filename>
--   foldername(name) -> { guest_uid, property_id }
-- Akses baca: pemilik, Global Manager, atau staf properti (admin/housekeeping) dari properti terkait.

DROP POLICY IF EXISTS "Guest uploads own lost item images" ON storage.objects;
CREATE POLICY "Guest uploads own lost item images"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
    bucket_id = 'lost-item-images'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
    AND (storage.foldername(name))[2] IS NOT NULL
    AND (storage.foldername(name))[2] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    AND public.current_user_role() = 'guest'::public.user_role
);

DROP POLICY IF EXISTS "Users can view authorized lost item images" ON storage.objects;
CREATE POLICY "Users can view authorized lost item images"
ON storage.objects FOR SELECT TO authenticated
USING (
    bucket_id = 'lost-item-images'
    AND (
        (storage.foldername(name))[1] = (SELECT auth.uid())::text
        OR public.is_global_manager()
        OR public.is_property_staff(((storage.foldername(name))[2])::uuid)
    )
);

DROP POLICY IF EXISTS "Uploader can delete own lost item images" ON storage.objects;
CREATE POLICY "Uploader can delete own lost item images"
ON storage.objects FOR DELETE TO authenticated
USING (
    bucket_id = 'lost-item-images'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
);
