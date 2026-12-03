-- The Grounded Studio: offer Bamboo Silk as a material.
-- Cotton is no longer offered on the site but stays allowed so older enquiries remain valid.
-- Safe to run more than once.

ALTER TABLE public.studio_submissions
  DROP CONSTRAINT IF EXISTS studio_submissions_material_check;

ALTER TABLE public.studio_submissions
  ADD CONSTRAINT studio_submissions_material_check
  CHECK (material IN ('nz_wool', 'tencel_silk', 'bamboo_silk', 'wool_silk_blend', 'not_sure', 'cotton'));
