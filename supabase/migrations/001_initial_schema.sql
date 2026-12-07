-- ==========================================
-- 001_initial_schema.sql
-- Portal Monitoring Progres Akademik Santri
-- IDEMPOTENT: aman dijalankan berulang
-- ==========================================

-- ==========================================
-- 0. RESET (bersihkan object lama bila ada)
-- ==========================================
DROP TABLE IF EXISTS public.akademik_scores CASCADE;
DROP TABLE IF EXISTS public.ustadz_pengampu CASCADE;
DROP TABLE IF EXISTS public.santri CASCADE;
DROP TABLE IF EXISTS public.mata_pelajaran CASCADE;
DROP TABLE IF EXISTS public.kelas CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;
DROP TYPE IF EXISTS public.user_role CASCADE;
DROP TYPE IF EXISTS public.mapel_kategori CASCADE;

-- ==========================================
-- 1. ENUM TYPES
-- ==========================================
CREATE TYPE public.user_role AS ENUM ('super_admin', 'ustadz', 'santri', 'wali_santri');
CREATE TYPE public.mapel_kategori AS ENUM ('UMUM', 'DINIYAH');

-- ==========================================
-- 2. TABLES DEFINITION
-- ==========================================

-- Tabel profiles (1:1 dengan auth.users)
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    role public.user_role NOT NULL DEFAULT 'santri',
    phone VARCHAR(20),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabel kelas (master rombongan belajar)
CREATE TABLE public.kelas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nama_kelas VARCHAR(50) UNIQUE NOT NULL,
    tingkat INT NOT NULL,
    tahun_ajaran VARCHAR(20) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabel mata_pelajaran (kurikulum UMUM & DINIYAH)
CREATE TABLE public.mata_pelajaran (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    kode_mapel VARCHAR(20) UNIQUE NOT NULL,
    nama_mapel VARCHAR(100) NOT NULL,
    kategori public.mapel_kategori NOT NULL,
    kkm NUMERIC(5,2) NOT NULL DEFAULT 70.00,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabel santri (relasi ke profiles, kelas, dan wali)
CREATE TABLE public.santri (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id UUID UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    wali_profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    kelas_id UUID REFERENCES public.kelas(id) ON DELETE SET NULL,
    nis VARCHAR(30) UNIQUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabel ustadz_pengampu (junction: ustadz mengajar mapel di kelas)
CREATE TABLE public.ustadz_pengampu (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ustadz_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    mapel_id UUID REFERENCES public.mata_pelajaran(id) ON DELETE CASCADE NOT NULL,
    kelas_id UUID REFERENCES public.kelas(id) ON DELETE CASCADE NOT NULL,
    UNIQUE(ustadz_id, mapel_id, kelas_id)
);

-- Tabel akademik_scores (transaksi nilai inti)
CREATE TABLE public.akademik_scores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    santri_id UUID REFERENCES public.santri(id) ON DELETE CASCADE NOT NULL,
    mapel_id UUID REFERENCES public.mata_pelajaran(id) ON DELETE CASCADE NOT NULL,
    ustadz_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL NOT NULL,
    semester VARCHAR(30) NOT NULL,
    nilai_harian NUMERIC(5,2) CHECK (nilai_harian BETWEEN 0 AND 100) DEFAULT 0,
    nilai_uts NUMERIC(5,2) CHECK (nilai_uts BETWEEN 0 AND 100) DEFAULT 0,
    nilai_uas NUMERIC(5,2) CHECK (nilai_uas BETWEEN 0 AND 100) DEFAULT 0,
    nilai_akhir NUMERIC(5,2) GENERATED ALWAYS AS (
        ROUND((nilai_harian * 0.3) + (nilai_uts * 0.3) + (nilai_uas * 0.4), 2)
    ) STORED,
    catatan TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(santri_id, mapel_id, semester)
);

-- ==========================================
-- 3. INDEXING (OPTIMASI PERFORMA QUERY)
-- ==========================================
CREATE INDEX idx_profiles_role ON public.profiles(role);
CREATE INDEX idx_santri_wali ON public.santri(wali_profile_id);
CREATE INDEX idx_santri_kelas ON public.santri(kelas_id);
CREATE INDEX idx_pengampu_ustadz ON public.ustadz_pengampu(ustadz_id);
CREATE INDEX idx_scores_santri_semester ON public.akademik_scores(santri_id, semester);
CREATE INDEX idx_scores_mapel ON public.akademik_scores(mapel_id);

-- ==========================================
-- 4. TRIGGER AUTO-SYNC auth.users KE public.profiles
-- ==========================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    COALESCE((NEW.raw_user_meta_data->>'role')::public.user_role, 'santri')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- ==========================================
-- 5. TRIGGER AUTO-UPDATE updated_at COLUMN
-- ==========================================
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles;
CREATE TRIGGER update_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE PROCEDURE public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_scores_updated_at ON public.akademik_scores;
CREATE TRIGGER update_scores_updated_at
    BEFORE UPDATE ON public.akademik_scores
    FOR EACH ROW EXECUTE PROCEDURE public.update_updated_at_column();
