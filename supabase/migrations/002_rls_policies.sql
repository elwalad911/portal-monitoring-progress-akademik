-- ==========================================
-- 002_rls_policies.sql
-- Kebijakan Row Level Security (RLS)
-- Portal Monitoring Progres Akademik Santri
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
-- Mengambil role user yang sedang login dari public.profiles
-- ==========================================
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS public.user_role AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ==========================================
-- 3. POLICIES: TABEL public.profiles
-- ==========================================
-- Super Admin: akses penuh (ALL)
CREATE POLICY "Super Admin full access profiles" ON public.profiles
    FOR ALL USING (public.get_my_role() = 'super_admin');

-- User bisa membaca profil sendiri
CREATE POLICY "Users can read own profile" ON public.profiles
    FOR SELECT USING (id = auth.uid());

-- Ustadz bisa membaca profil santri dan wali
CREATE POLICY "Ustadz can read santri and wali profiles" ON public.profiles
    FOR SELECT USING (public.get_my_role() = 'ustadz');

-- ==========================================
-- 4. POLICIES: TABEL public.kelas (Master Data)
-- ==========================================
-- Super Admin: kelola kelas
CREATE POLICY "Super Admin manage kelas" ON public.kelas
    FOR ALL USING (public.get_my_role() = 'super_admin');

-- User terautentikasi boleh baca kelas
CREATE POLICY "Authenticated users read kelas" ON public.kelas
    FOR SELECT USING (auth.role() = 'authenticated');

-- ==========================================
-- 5. POLICIES: TABEL public.mata_pelajaran (Master Data)
-- ==========================================
-- Super Admin: kelola mata pelajaran
CREATE POLICY "Super Admin manage mapel" ON public.mata_pelajaran
    FOR ALL USING (public.get_my_role() = 'super_admin');

-- User terautentikasi boleh baca mata pelajaran
CREATE POLICY "Authenticated users read mapel" ON public.mata_pelajaran
    FOR SELECT USING (auth.role() = 'authenticated');

-- ==========================================
-- 6. POLICIES: TABEL public.ustadz_pengampu
-- ==========================================
-- Super Admin: kelola plotting pengampu
CREATE POLICY "Super Admin manage pengampu" ON public.ustadz_pengampu
    FOR ALL USING (public.get_my_role() = 'super_admin');

-- Ustadz baca own assignments
CREATE POLICY "Ustadz read own assignments" ON public.ustadz_pengampu
    FOR SELECT USING (ustadz_id = auth.uid());

-- ==========================================
-- 7. POLICIES: TABEL public.santri
-- ==========================================
-- Super Admin: kelola data santri
CREATE POLICY "Super Admin manage santri" ON public.santri
    FOR ALL USING (public.get_my_role() = 'super_admin');

-- Ustadz baca santri di kelas yang diampunya
CREATE POLICY "Ustadz read santri in assigned classes" ON public.santri
    FOR SELECT USING (
        public.get_my_role() = 'ustadz' AND
        EXISTS (
            SELECT 1 FROM public.ustadz_pengampu up
            WHERE up.ustadz_id = auth.uid()
              AND up.kelas_id = santri.kelas_id
        )
    );

-- Santri baca data sendiri
CREATE POLICY "Santri read own data" ON public.santri
    FOR SELECT USING (profile_id = auth.uid());

-- Wali baca data anak kandungnya
CREATE POLICY "Wali read own child data" ON public.santri
    FOR SELECT USING (wali_profile_id = auth.uid());

-- ==========================================
-- 8. POLICIES: TABEL public.akademik_scores (KEAMANAN INTI)
-- ==========================================
-- Super Admin: akses penuh pada nilai
CREATE POLICY "Super Admin full access scores" ON public.akademik_scores
    FOR ALL USING (public.get_my_role() = 'super_admin');

-- Ustadz: kelola nilai hanya untuk kelas & mapel yang diampu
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

-- Santri: baca own scores saja (read-only)
CREATE POLICY "Santri read own scores" ON public.akademik_scores
    FOR SELECT USING (
        public.get_my_role() = 'santri' AND
        EXISTS (
            SELECT 1 FROM public.santri s
            WHERE s.id = akademik_scores.santri_id
              AND s.profile_id = auth.uid()
        )
    );

-- Wali Santri: baca scores anak kandungnya saja (read-only)
CREATE POLICY "Wali read child scores" ON public.akademik_scores
    FOR SELECT USING (
        public.get_my_role() = 'wali_santri' AND
        EXISTS (
            SELECT 1 FROM public.santri s
            WHERE s.id = akademik_scores.santri_id
              AND s.wali_profile_id = auth.uid()
        )
    );