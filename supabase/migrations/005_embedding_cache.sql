-- 005_embedding_cache.sql
-- Cache embedding AI (image CLIP + text multilingual) agar matching berulang cepat
-- dan tidak perlu mengunduh ulang foto. Hanya diakses backend (RLS aktif, tanpa policy untuk
-- anon/authenticated). Tidak mengubah tabel yang sudah ada.

CREATE TABLE IF NOT EXISTS public.item_embeddings (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    lost_report_id uuid UNIQUE REFERENCES public.lost_reports(id) ON DELETE CASCADE,
    found_item_id uuid UNIQUE REFERENCES public.found_items(id) ON DELETE CASCADE,
    image_model text,
    text_model text,
    image_embedding jsonb,
    text_embedding jsonb,
    image_sha256 text,
    text_sha256 text,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now(),
    CONSTRAINT item_embeddings_one_target CHECK ((lost_report_id IS NOT NULL) <> (found_item_id IS NOT NULL))
);

ALTER TABLE public.item_embeddings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.item_embeddings FROM anon, authenticated;
GRANT ALL ON TABLE public.item_embeddings TO service_role;

DROP TRIGGER IF EXISTS update_item_embeddings_timestamp ON public.item_embeddings;
CREATE TRIGGER update_item_embeddings_timestamp
    BEFORE UPDATE ON public.item_embeddings
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
