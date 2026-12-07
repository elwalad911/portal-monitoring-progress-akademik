-- ==========================================
-- 002_rls_policies.sql
-- Kebijakan Row Level Security (RLS)
-- Portal Monitoring Progres Akademik Santri
-- IDEMPOTENT: aman dijalankan berulang
-- ==========================================

-- ==========================================
-- 1. AKTIFKAN RLS DI SELURUH TABEL
-- ==========================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kelas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mata_pelajaran ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.santri ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ustadz_pengampu ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.akademik_scores ENABLE ROW LEVEL SECURITY;

-- ==========================================
-- 2. HELPER FUNCTION: get_my_role()
-- ==========================================
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS public.user_role AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ==========================================
-- 3. POLICIES: TABEL public.profiles
-- ==========================================
DROP POLICY IF EXISTS "Super Admin full access profiles" ON public.profiles;
CREATE POLICY "Super Admin full access profiles" ON public.profiles
    FOR ALL USING (public.get_my_role() = 'super_admin');

DROP POLICY IF EXISTS "Users can read own profile" ON public.profiles;
CREATE POLICY "Users can read own profile" ON public.profiles
    FOR SELECT USING (id = auth.uid());

DROP POLICY IF EXISTS "Ustadz can read santri and wali profiles" ON public.profiles;
CREATE POLICY "Ustadz can read santri and wali profiles" ON public.profiles
    FOR SELECT USING (public.get_my_role() = 'ustadz');

-- ==========================================
-- 4. POLICIES: TABEL public.kelas (Master Data)
-- ==========================================
DROP POLICY IF EXISTS "Super Admin manage kelas" ON public.kelas;
CREATE POLICY "Super Admin manage kelas" ON public.kelas
    FOR ALL USING (public.get_my_role() = 'super_admin');

DROP POLICY IF EXISTS "Authenticated users read kelas" ON public.kelas;
CREATE POLICY "Authenticated users read kelas" ON public.kelas
    FOR SELECT USING (auth.role() = 'authenticated');

-- ==========================================
-- 5. POLICIES: TABEL public.mata_pelajaran (Master Data)
-- ==========================================
DROP POLICY IF EXISTS "Super Admin manage mapel" ON public.mata_pelajaran;
CREATE POLICY "Super Admin manage mapel" ON public.mata_pelajaran
    FOR ALL USING (public.get_my_role() = 'super_admin');

DROP POLICY IF EXISTS "Authenticated users read mapel" ON public.mata_pelajaran;
CREATE POLICY "Authenticated users read mapel" ON public.mata_pelajaran
    FOR SELECT USING (auth.role() = 'authenticated');

-- ==========================================
-- 6. POLICIES: TABEL public.ustadz_pengampu
-- ==========================================
DROP POLICY IF EXISTS "Super Admin manage pengampu" ON public.ustadz_pengampu;
CREATE POLICY "Super Admin manage pengampu" ON public.ustadz_pengampu
    FOR ALL USING (public.get_my_role() = 'super_admin');

DROP POLICY IF EXISTS "Ustadz read own assignments" ON public.ustadz_pengampu;
CREATE POLICY "Ustadz read own assignments" ON public.ustadz_pengampu
    FOR SELECT USING (ustadz_id = auth.uid());

-- ==========================================
-- 7. POLICIES: TABEL public.santri
-- ==========================================
DROP POLICY IF EXISTS "Super Admin manage santri" ON public.santri;
CREATE POLICY "Super Admin manage santri" ON public.santri
    FOR ALL USING (public.get_my_role() = 'super_admin');

DROP POLICY IF EXISTS "Ustadz read santri in assigned classes" ON public.santri;
CREATE POLICY "Ustadz read santri in assigned classes" ON public.santri
    FOR SELECT USING (
        public.get_my_role() = 'ustadz' AND
        EXISTS (
            SELECT 1 FROM public.ustadz_pengampu up
            WHERE up.ustadz_id = auth.uid()
              AND up.kelas_id = santri.kelas_id
        )
    );

DROP POLICY IF EXISTS "Santri read own data" ON public.santri;
CREATE POLICY "Santri read own data" ON public.santri
    FOR SELECT USING (profile_id = auth.uid());

DROP POLICY IF EXISTS "Wali read own child data" ON public.santri;
CREATE POLICY "Wali read own child data" ON public.santri
    FOR SELECT USING (wali_profile_id = auth.uid());

-- ==========================================
-- 8. POLICIES: TABEL public.akademik_scores (KEAMANAN INTI)
-- ==========================================
DROP POLICY IF EXISTS "Super Admin full access scores" ON public.akademik_scores;
CREATE POLICY "Super Admin full access scores" ON public.akademik_scores
    FOR ALL USING (public.get_my_role() = 'super_admin');

DROP POLICY IF EXISTS "Ustadz manage scores for assigned class and mapel" ON public.akademik_scores;
CREATE POLICY "Ustadz manage scores for assigned class and mapel" ON public.akademik_scores
    FOR ALL USING (
        public.get_my_role() = 'ustadz' AND
        EXISTS (
            SELECT 1 FROM public.ustadz_pengampu up
            JOIN public.santri s ON s.kelas_id = up.kelas_id
            WHERE up.ustadz_id = auth.uid()
              AND up.mapel_id = akademik_scores.mapel_id
              AND s.id = akademik_scores.santri_id
        )
    );

DROP POLICY IF EXISTS "Santri read own scores" ON public.akademik_scores;
CREATE POLICY "Santri read own scores" ON public.akademik_scores
    FOR SELECT USING (
        public.get_my_role() = 'santri' AND
        EXISTS (
            SELECT 1 FROM public.santri s
            WHERE s.id = akademik_scores.santri_id
              AND s.profile_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Wali read child scores" ON public.akademik_scores;
CREATE POLICY "Wali read child scores" ON public.akademik_scores
    FOR SELECT USING (
        public.get_my_role() = 'wali_santri' AND
        EXISTS (
            SELECT 1 FROM public.santri s
            WHERE s.id = akademik_scores.santri_id
              AND s.wali_profile_id = auth.uid()
        )
    );
