-- ==========================================
-- seed.sql
-- Data dummy awal untuk pengembangan & demo
-- Portal Monitoring Progres Akademik Santri
-- ==========================================

-- ==========================================
-- 1. SEED MASTER KELAS
-- ==========================================
INSERT INTO public.kelas (id, nama_kelas, tingkat, tahun_ajaran) VALUES
('11111111-1111-1111-1111-111111111101', '1-B', 1, '2025/2026'),
('11111111-1111-1111-1111-111111111102', '2-A', 2, '2025/2026');

-- ==========================================
-- 2. SEED MASTER MATA PELAJARAN (UMUM & DINIYAH)
-- ==========================================
INSERT INTO public.mata_pelajaran (id, kode_mapel, nama_mapel, kategori, kkm) VALUES
('22222222-2222-2222-2222-222222222201', 'DIN-NHW01', 'Nahwu (Al-Ajurrumiyah)', 'DINIYAH', 75.00),
('22222222-2222-2222-2222-222222222202', 'DIN-FQH01', 'Fiqih Ibadah', 'DINIYAH', 75.00),
('22222222-2222-2222-2222-222222222203', 'UMM-MTK01', 'Matematika', 'UMUM', 70.00),
('22222222-2222-2222-2222-222222222204', 'UMM-ING01', 'Bahasa Inggris', 'UMUM', 72.00);

-- ==========================================
-- 3. CATATAN PEMBUATAN AKUN DEMO
-- ==========================================
-- Buat 5 akun pengguna melalui menu Authentication -> Users di Supabase Dashboard
-- dengan metadata {"role": "..."} (atau ubah kolom role di tabel profiles setelah registrasi):
--
-- 1. admin@pesantren.id        (role: super_admin)
-- 2. ustadz.ahmad@pesantren.id (role: ustadz)  -> mengampu Nahwu di kelas 1-B
-- 3. wali.budi@pesantren.id    (role: wali_santri) -> orang tua Muhammad Zaki
-- 4. santri.zaki@pesantren.id  (role: santri)     -> anak dari Wali Budi
-- 5. santri.farhan@pesantren.id (role: santri)    -> santri lain (uji isolasi RLS)
--
-- Password default untuk semua akun demo: Password123!
--
-- Setelah akun dibuat, hubungkan data santri dan wali di tabel public.profiles 
-- dan public.santri sesuai kebutuhan demo.