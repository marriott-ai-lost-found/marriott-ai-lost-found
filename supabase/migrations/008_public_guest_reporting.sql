-- 008_public_guest_reporting.sql
-- Alur baru: tamu tidak perlu membuat akun untuk melapor barang hilang.
-- Laporan tamu tanpa akun disimpan atas nama profil tamu internal "walk-in" (guest_id tetap terisi,
-- sehingga RLS, Storage policy, dan alur klaim/pengembalian yang ada tetap berlaku), lalu
-- dilengkapi token pelacakan acak (bearer secret untuk halaman publik /track/:token).

ALTER TABLE public.lost_reports ADD COLUMN IF NOT EXISTS tracking_token uuid;
UPDATE public.lost_reports SET tracking_token = gen_random_uuid() WHERE tracking_token IS NULL;
ALTER TABLE public.lost_reports ALTER COLUMN tracking_token SET DEFAULT gen_random_uuid();
ALTER TABLE public.lost_reports ALTER COLUMN tracking_token SET NOT NULL;

ALTER TABLE public.lost_reports ADD COLUMN IF NOT EXISTS is_anonymous boolean NOT NULL DEFAULT false;

CREATE UNIQUE INDEX IF NOT EXISTS lost_reports_tracking_token_key ON public.lost_reports (tracking_token);
