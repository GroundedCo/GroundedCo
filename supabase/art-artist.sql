-- Art & The Artist (/art-and-the-artist): the artisans, the carpets, and the
-- pairings that join one of each. One pairing at a time is shown on the page.
-- Managed from /admin/art-artist.
-- Run this once in the Supabase SQL editor. Safe to run again.

-- ============================================================
-- 1. Artisans
-- ============================================================
CREATE TABLE IF NOT EXISTS public.artisans (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name           TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  name_ml        TEXT CHECK (name_ml IS NULL OR char_length(name_ml) <= 120),
  years_at_loom  SMALLINT CHECK (years_at_loom IS NULL OR years_at_loom BETWEEN 1 AND 80),
  photo_url      TEXT CHECK (photo_url IS NULL OR char_length(photo_url) <= 500),
  description    TEXT CHECK (description IS NULL OR char_length(description) <= 1000),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 2. Carpets
-- ============================================================
CREATE TABLE IF NOT EXISTS public.carpets (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name         TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  name_ml      TEXT CHECK (name_ml IS NULL OR char_length(name_ml) <= 120),
  photo_url    TEXT NOT NULL CHECK (char_length(photo_url) BETWEEN 1 AND 500),
  description  TEXT CHECK (description IS NULL OR char_length(description) <= 1000),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 3. Pairings: one carpet with the artisan who made it
--    (a carpet or artisan in use can't be deleted until its pairing is)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.art_pairings (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  carpet_id   UUID NOT NULL REFERENCES public.carpets(id) ON DELETE RESTRICT,
  artisan_id  UUID NOT NULL REFERENCES public.artisans(id) ON DELETE RESTRICT,
  is_live     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (carpet_id, artisan_id)
);

-- Only one pairing can be live
CREATE UNIQUE INDEX IF NOT EXISTS art_pairings_one_live_idx
  ON public.art_pairings (is_live) WHERE is_live;

-- Swaps the live pairing in one step, so the page is never left with none or two.
-- Runs as the caller: the admin-only policies below still decide who may do it.
CREATE OR REPLACE FUNCTION public.show_art_pairing(pairing_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  UPDATE art_pairings SET is_live = FALSE WHERE is_live AND id <> pairing_id;
  UPDATE art_pairings SET is_live = TRUE WHERE id = pairing_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'That pairing could not be found.';
  END IF;
END;
$$;

-- ============================================================
-- 4. Access: visitors read only what is on display; admins manage everything
-- ============================================================
ALTER TABLE public.artisans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carpets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.art_pairings ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.artisans, public.carpets, public.art_pairings TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.artisans, public.carpets, public.art_pairings TO authenticated;
REVOKE ALL ON FUNCTION public.show_art_pairing(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.show_art_pairing(UUID) TO authenticated;

DROP POLICY IF EXISTS "Public can read the live pairing" ON public.art_pairings;
CREATE POLICY "Public can read the live pairing"
  ON public.art_pairings FOR SELECT USING (is_live);

DROP POLICY IF EXISTS "Public can read the artisan on display" ON public.artisans;
CREATE POLICY "Public can read the artisan on display"
  ON public.artisans FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.art_pairings p WHERE p.artisan_id = artisans.id AND p.is_live));

DROP POLICY IF EXISTS "Public can read the carpet on display" ON public.carpets;
CREATE POLICY "Public can read the carpet on display"
  ON public.carpets FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.art_pairings p WHERE p.carpet_id = carpets.id AND p.is_live));

DROP POLICY IF EXISTS "Admins manage artisans" ON public.artisans;
CREATE POLICY "Admins manage artisans"
  ON public.artisans FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));

DROP POLICY IF EXISTS "Admins manage carpets" ON public.carpets;
CREATE POLICY "Admins manage carpets"
  ON public.carpets FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));

DROP POLICY IF EXISTS "Admins manage art pairings" ON public.art_pairings;
CREATE POLICY "Admins manage art pairings"
  ON public.art_pairings FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));

-- Let the API see the new tables straight away
NOTIFY pgrst, 'reload schema';
