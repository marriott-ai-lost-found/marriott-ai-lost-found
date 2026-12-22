-- 009_claim_certificates.sql
-- Surat Tanda Kehilangan (STK) untuk klaim yang disetujui admin:
--   * claims.certificate_code  : kode verifikasi unik yang ditunjukkan tamu ke resepsionis
--   * claims.certificate_issued_at : waktu surat diterbitkan (saat klaim disetujui)
--   * public.email_outbox      : arsip & antrean pengiriman surat lewat email (Resend/SMTP)

ALTER TABLE public.claims ADD COLUMN IF NOT EXISTS certificate_code text;
ALTER TABLE public.claims ADD COLUMN IF NOT EXISTS certificate_issued_at timestamptz;

CREATE UNIQUE INDEX IF NOT EXISTS claims_certificate_code_key
    ON public.claims (certificate_code) WHERE certificate_code IS NOT NULL;

-- Terbitkan kode untuk klaim yang sudah disetujui sebelum migrasi ini.
UPDATE public.claims
SET certificate_code = 'STK-' || to_char(COALESCE(reviewed_at, now()), 'YYYY') || '-' ||
                       upper(substr(md5(id::text || random()::text), 1, 6)),
    certificate_issued_at = COALESCE(certificate_issued_at, reviewed_at, now())
WHERE status = 'approved' AND certificate_code IS NULL;

CREATE TABLE IF NOT EXISTS public.email_outbox (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    template text NOT NULL,
    claim_id uuid REFERENCES public.claims(id) ON DELETE SET NULL,
    to_email text,
    subject text NOT NULL,
    body_text text,
    body_html text,
    status text NOT NULL DEFAULT 'not_configured',
    provider text,
    provider_message_id text,
    error text,
    created_at timestamptz NOT NULL DEFAULT now(),
    sent_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_email_outbox_claim ON public.email_outbox (claim_id, created_at DESC);

-- Outbox hanya untuk backend (koneksi postgres); klien Supabase tidak boleh mengaksesnya.
ALTER TABLE public.email_outbox ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON public.email_outbox FROM anon, authenticated;
GRANT ALL PRIVILEGES ON public.email_outbox TO service_role;
