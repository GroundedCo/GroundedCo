-- The Grounded Studio request form: phone becomes optional and a
-- "Project context" answer is stored alongside each enquiry.
-- Safe to run more than once.

ALTER TABLE public.studio_submissions
  ALTER COLUMN phone DROP NOT NULL;

ALTER TABLE public.studio_submissions
  DROP CONSTRAINT IF EXISTS studio_submissions_phone_check;

ALTER TABLE public.studio_submissions
  ADD CONSTRAINT studio_submissions_phone_check
  CHECK (phone IS NULL OR char_length(phone) BETWEEN 10 AND 20);

ALTER TABLE public.studio_submissions
  ADD COLUMN IF NOT EXISTS project_context TEXT
  CHECK (project_context IS NULL OR char_length(project_context) <= 200);
