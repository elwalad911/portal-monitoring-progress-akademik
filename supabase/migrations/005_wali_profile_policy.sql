-- ==========================================
-- 005_wali_profile_policy.sql
-- Izinkan wali membaca profil anaknya sendiri.
--
-- Tanpa policy ini, query wali untuk nama anak
-- mengembalikan profiles = NULL karena RLS pada
-- public.profiles hanya mengizinkan profile miliknya.
-- ==========================================

DROP POLICY IF EXISTS "Wali read own child profile" ON public.profiles;

CREATE POLICY "Wali read own child profile" ON public.profiles
  FOR SELECT USING (
    EXISTS (
      SELECT 1
      FROM public.santri s
      WHERE s.profile_id = public.profiles.id
        AND s.wali_profile_id = auth.uid()
    )
  );
