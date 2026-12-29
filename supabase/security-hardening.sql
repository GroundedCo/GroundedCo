-- ============================================================
-- Security hardening (December 2026 audit)
-- Run once in the Supabase SQL editor. Safe to re-run.
--
-- 1. Staff accounts (profiles) can no longer be read by visitors.
--    Found live: the public key could read the admin's email and name.
-- 2. Admin checks go through one function, so a policy on profiles no
--    longer looks itself up (which Postgres reports as infinite recursion).
-- 3. Only admins can add, replace or delete product photos. Before this,
--    any signed-in account could, and sign-up is open.
-- 4. Hidden products and carousel homes are no longer readable by visitors.
-- 5. The sign-up trigger runs with a fixed search_path.
--
-- After running: in Supabase Auth settings, turn off "Allow new users to
-- sign up" (GOTRUE_DISABLE_SIGNUP=true when self-hosted). Admin accounts
-- are created with create-admin.sql, so nothing needs public sign-up.
-- ============================================================

-- One place that answers "is the signed-in user an admin?"
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;

-- ------------------------------------------------------------
-- 1 and 2. Profiles: every existing policy is replaced, including
-- any added in the dashboard that let visitors read the table.
-- ------------------------------------------------------------
DO $$
DECLARE
  policy_name TEXT;
BEGIN
  FOR policy_name IN
    SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = 'profiles'
  LOOP
    EXECUTE format('DROP POLICY %I ON public.profiles', policy_name);
  END LOOP;
END $$;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.profiles FROM anon;

CREATE POLICY "Users can read own profile"
  ON public.profiles FOR SELECT TO authenticated
  USING (id = auth.uid());

CREATE POLICY "Admins can read all profiles"
  ON public.profiles FOR SELECT TO authenticated
  USING (public.is_admin());

CREATE POLICY "Admins can update profiles"
  ON public.profiles FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ------------------------------------------------------------
-- 3. Product photos: anyone may view, only admins may change
-- ------------------------------------------------------------
DROP POLICY IF EXISTS "Authenticated users can upload product images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update product images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete product images" ON storage.objects;
DROP POLICY IF EXISTS "Admins manage product images" ON storage.objects;

CREATE POLICY "Admins manage product images"
  ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'product-images' AND public.is_admin())
  WITH CHECK (bucket_id = 'product-images' AND public.is_admin());

-- ------------------------------------------------------------
-- 4. Visitors see visible products only; admins see everything
-- ------------------------------------------------------------
DROP POLICY IF EXISTS "Public can read visible featured products" ON public.featured_products;
CREATE POLICY "Public can read visible featured products"
  ON public.featured_products FOR SELECT
  USING (is_visible OR public.is_admin());

DROP POLICY IF EXISTS "Public can read visible carousel products" ON public.carousel_products;
CREATE POLICY "Public can read visible carousel products"
  ON public.carousel_products FOR SELECT
  USING (is_visible OR public.is_admin());

-- ------------------------------------------------------------
-- 5. Sign-up trigger with a fixed search_path
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''));
  RETURN NEW;
END;
$$;
