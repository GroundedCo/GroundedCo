-- The Grounded Studio: colourable rug templates, the yarn colour palette, and
-- the custom rug enquiries customers send from /studio.
-- Run this once in the Supabase SQL editor. Safe to run again.

-- ============================================================
-- 1. Palette colours (managed from /admin/studio)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.studio_colors (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 60),
  hex         TEXT NOT NULL CHECK (hex ~ '^#[0-9a-f]{6}$'),
  c           SMALLINT NOT NULL DEFAULT 0 CHECK (c BETWEEN 0 AND 100),
  m           SMALLINT NOT NULL DEFAULT 0 CHECK (m BETWEEN 0 AND 100),
  y           SMALLINT NOT NULL DEFAULT 0 CHECK (y BETWEEN 0 AND 100),
  k           SMALLINT NOT NULL DEFAULT 0 CHECK (k BETWEEN 0 AND 100),
  yarn_code   TEXT CHECK (yarn_code IS NULL OR char_length(yarn_code) <= 60),
  sort_order  INT NOT NULL DEFAULT 0,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 2. Templates (SVG files: bundled in /public or uploaded to storage)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.studio_templates (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  description   TEXT CHECK (description IS NULL OR char_length(description) <= 300),
  svg_url       TEXT NOT NULL CHECK (char_length(svg_url) BETWEEN 1 AND 500),
  storage_path  TEXT,
  region_count  INT NOT NULL DEFAULT 0,
  sort_order    INT NOT NULL DEFAULT 0,
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 3. Custom rug enquiries
-- ============================================================
CREATE TABLE IF NOT EXISTS public.studio_submissions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id     UUID REFERENCES public.studio_templates(id) ON DELETE SET NULL,
  template_name   TEXT NOT NULL CHECK (char_length(template_name) BETWEEN 1 AND 80),
  template_url    TEXT NOT NULL CHECK (char_length(template_url) <= 500),
  -- { "fills": { "r12": "#01472e", ... }, "outline": "#1a1714", "colors": [{ name, hex, c, m, y, k }] }
  design          JSONB NOT NULL,
  preview_path    TEXT,
  size            TEXT NOT NULL CHECK (char_length(size) BETWEEN 1 AND 60),
  material        TEXT NOT NULL CHECK (material IN ('nz_wool', 'tencel_silk', 'bamboo_silk', 'wool_silk_blend', 'not_sure', 'cotton')), -- cotton: retired, kept for older enquiries
  notes           TEXT CHECK (notes IS NULL OR char_length(notes) <= 2000),
  name            TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  email           TEXT NOT NULL CHECK (char_length(email) BETWEEN 5 AND 254),
  phone           TEXT CHECK (phone IS NULL OR char_length(phone) BETWEEN 10 AND 20),
  project_context TEXT CHECK (project_context IS NULL OR char_length(project_context) <= 200),
  ip_hash         TEXT CHECK (ip_hash IS NULL OR char_length(ip_hash) = 64),
  status          TEXT NOT NULL DEFAULT 'new' CHECK (status IN (
    'new', 'reviewing', 'feasible', 'quoted', 'not_feasible', 'commissioned', 'closed'
  )),
  quote_amount    INT CHECK (quote_amount IS NULL OR quote_amount >= 0),
  admin_notes     TEXT CHECK (admin_notes IS NULL OR char_length(admin_notes) <= 4000),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS studio_submissions_ip_hash_created_at_idx
  ON public.studio_submissions (ip_hash, created_at DESC) WHERE ip_hash IS NOT NULL;
CREATE INDEX IF NOT EXISTS studio_submissions_email_created_at_idx
  ON public.studio_submissions (email, created_at DESC);
CREATE INDEX IF NOT EXISTS studio_submissions_created_at_idx
  ON public.studio_submissions (created_at DESC);

ALTER TABLE public.studio_colors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.studio_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.studio_submissions ENABLE ROW LEVEL SECURITY;

-- Everyone can read the active palette and templates
DROP POLICY IF EXISTS "Public can read active studio colors" ON public.studio_colors;
CREATE POLICY "Public can read active studio colors"
  ON public.studio_colors FOR SELECT USING (is_active);

DROP POLICY IF EXISTS "Public can read active studio templates" ON public.studio_templates;
CREATE POLICY "Public can read active studio templates"
  ON public.studio_templates FOR SELECT USING (is_active);

-- Admins manage everything
DROP POLICY IF EXISTS "Admins manage studio colors" ON public.studio_colors;
CREATE POLICY "Admins manage studio colors"
  ON public.studio_colors FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));

DROP POLICY IF EXISTS "Admins manage studio templates" ON public.studio_templates;
CREATE POLICY "Admins manage studio templates"
  ON public.studio_templates FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));

-- Submissions are written only by the Route Handler (service role key)
DROP POLICY IF EXISTS "Admins can read studio submissions" ON public.studio_submissions;
CREATE POLICY "Admins can read studio submissions"
  ON public.studio_submissions FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));

DROP POLICY IF EXISTS "Admins can update studio submissions" ON public.studio_submissions;
CREATE POLICY "Admins can update studio submissions"
  ON public.studio_submissions FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));

-- ============================================================
-- 4. Storage
-- ============================================================
-- Template SVGs uploaded by admins (public, so the studio can fetch them)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('studio-templates', 'studio-templates', TRUE, 3145728, ARRAY['image/svg+xml'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Design previews attached to enquiries (private: customer data). A design traced
-- from a customer's photo also stores its pattern (SVG) and the photo (JPEG).
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('studio-previews', 'studio-previews', FALSE, 4194304, ARRAY['image/png', 'image/jpeg', 'image/svg+xml'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Admins manage studio template files" ON storage.objects;
CREATE POLICY "Admins manage studio template files"
  ON storage.objects FOR ALL TO authenticated
  USING (
    bucket_id = 'studio-templates'
    AND EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
  )
  WITH CHECK (
    bucket_id = 'studio-templates'
    AND EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
  );

DROP POLICY IF EXISTS "Admins can read studio previews" ON storage.objects;
CREATE POLICY "Admins can read studio previews"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'studio-previews'
    AND EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
  );

-- ============================================================
-- 5. Starter palette and templates (only when the tables are empty)
-- ============================================================
INSERT INTO public.studio_colors (name, hex, c, m, y, k, sort_order)
SELECT * FROM (VALUES
  ('Forest',        '#01472e', 99,  0, 35, 72, 10),
  ('Moss',          '#a3b18a',  8,  0, 22, 31, 20),
  ('Sage',          '#ccd5ae',  4,  0, 18, 16, 30),
  ('Olive Mist',    '#e9edc9',  2,  0, 15,  7, 40),
  ('Cream',         '#fefae0',  0,  2, 12,  0, 50),
  ('Wool White',    '#f7f3ec',  0,  2,  5,  3, 60),
  ('Muted Earth',   '#7d5a3c',  0, 28, 52, 51, 70),
  ('Terracotta',    '#b5653f',  0, 44, 65, 29, 80),
  ('Ochre',         '#c99a3c',  0, 23, 70, 21, 90),
  ('Maroon',        '#800000',  0,100,100, 50,100),
  ('Indigo',        '#2f3e5c', 49, 33,  0, 64,110),
  ('Charcoal',      '#3a3632',  0,  7, 14, 77,120),
  ('Deep Obsidian', '#1a1714',  0, 12, 23, 90,130)
) AS v(name, hex, c, m, y, k, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM public.studio_colors);

INSERT INTO public.studio_templates (name, description, svg_url, region_count, sort_order)
SELECT * FROM (VALUES
  ('Woven Diamonds',  'Interlocking diamonds inside a braided geometric border.', '/studio/templates/woven-diamonds.svg', 503, 10),
  ('Ornate Oval',     'A bold arabesque medallion framed by scrolling vines.',  '/studio/templates/ornate-oval.svg',      22, 20),
  ('High Desert',     'Birds, mountains and stepped motifs in a tribal field.',  '/studio/templates/high-desert.svg',     252, 30),
  ('Garden of Vines', 'A detailed floral field with blossoms and climbing vines.', '/studio/templates/garden-of-vines.svg', 588, 40)
) AS v(name, description, svg_url, region_count, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM public.studio_templates);
