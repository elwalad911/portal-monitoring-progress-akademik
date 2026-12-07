-- ==========================================
-- 003_seed_data.sql
-- Seed data demo Portal Monitoring Progres Akademik Santri
--
-- IDEMPOTENT & AMAN DIJALANKAN BERULANG:
--   - Master data memakai UUID tetap
--   - Akun auth dicari lewat email, bukan UUID
--   - Relasi (profiles, santri, pengampu, nilai) di-resolve
--     dari email sehingga tidak bergantung pada UUID auth.users
--
-- Akun demo (password semua: Password123!)
--   admin@pesantren.id           -> super_admin
--   ustadz.ahmad@pesantren.id    -> ustadz
--   ustadz.siti@pesantren.id     -> ustadz
--   wali.budi@pesantren.id       -> wali_santri (wali Muhammad Zaki)
--   wali.aminah@pesantren.id     -> wali_santri (wali Farhan Maulana)
--   santri.zaki@pesantren.id     -> santri (Muhammad Zaki, 1-B)
--   santri.farhan@pesantren.id   -> santri (Farhan Maulana, 2-A)
-- ==========================================

-- ==========================================
-- 1. MASTER KELAS
-- ==========================================
INSERT INTO public.kelas (id, nama_kelas, tingkat, tahun_ajaran) VALUES
  ('11111111-1111-1111-1111-111111111101', '1-B', 1, '2025/2026'),
  ('11111111-1111-1111-1111-111111111102', '2-A', 2, '2025/2026')
ON CONFLICT (id) DO UPDATE
  SET nama_kelas = EXCLUDED.nama_kelas,
      tingkat = EXCLUDED.tingkat,
      tahun_ajaran = EXCLUDED.tahun_ajaran;

-- ==========================================
-- 2. MASTER MATA PELAJARAN (UMUM & DINIYAH)
-- ==========================================
INSERT INTO public.mata_pelajaran (id, kode_mapel, nama_mapel, kategori, kkm) VALUES
  ('22222222-2222-2222-2222-222222222201', 'DIN-NHW01', 'Nahwu (Al-Ajurrumiyah)', 'DINIYAH', 75.00),
  ('22222222-2222-2222-2222-222222222202', 'DIN-FQH01', 'Fiqih Ibadah', 'DINIYAH', 75.00),
  ('22222222-2222-2222-2222-222222222203', 'UMM-MTK01', 'Matematika', 'UMUM', 70.00),
  ('22222222-2222-2222-2222-222222222204', 'UMM-ING01', 'Bahasa Inggris', 'UMUM', 72.00),
  ('22222222-2222-2222-2222-222222222205', 'DIN-THF01', 'Tahfidz Al-Qur''an', 'DINIYAH', 80.00),
  ('22222222-2222-2222-2222-222222222206', 'UMM-IPA01', 'Ilmu Pengetahuan Alam', 'UMUM', 70.00)
ON CONFLICT (id) DO UPDATE
  SET kode_mapel = EXCLUDED.kode_mapel,
      nama_mapel = EXCLUDED.nama_mapel,
      kategori = EXCLUDED.kategori,
      kkm = EXCLUDED.kkm;

-- ==========================================
-- 3. AKUN AUTH.USERS
-- Trigger handle_new_user otomatis membuat baris profiles.
-- Dibuat hanya jika email belum terdaftar.
-- ==========================================
INSERT INTO auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
SELECT
  '00000000-0000-0000-0000-000000000000'::uuid,
  gen_random_uuid(),
  'authenticated',
  'authenticated',
  v.email,
  extensions.crypt('Password123!', extensions.gen_salt('bf')),
  NOW(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  jsonb_build_object('full_name', v.full_name, 'role', v.role),
  NOW(), NOW(), '', '', '', ''
FROM (VALUES
  ('admin@pesantren.id',         'Super Admin',         'super_admin'),
  ('ustadz.ahmad@pesantren.id',  'Ustadz Ahmad Fauzi',  'ustadz'),
  ('ustadz.siti@pesantren.id',   'Ustadzah Siti Aminah', 'ustadz'),
  ('wali.budi@pesantren.id',     'Budi Santoso',        'wali_santri'),
  ('wali.aminah@pesantren.id',   'Aminah',              'wali_santri'),
  ('santri.zaki@pesantren.id',   'Muhammad Zaki',       'santri'),
  ('santri.farhan@pesantren.id', 'Farhan Maulana',      'santri')
) AS v(email, full_name, role)
WHERE NOT EXISTS (
  SELECT 1 FROM auth.users u WHERE u.email = v.email
);

-- Identitas email (diperlukan Supabase Auth).
-- Kolom `email` pada auth.identities adalah GENERATED COLUMN, jangan diisi.
INSERT INTO auth.identities (
  id, user_id, provider_id, identity_data, provider,
  last_sign_in_at, created_at, updated_at
)
SELECT
  gen_random_uuid(),
  u.id,
  u.id,
  jsonb_build_object(
    'sub', u.id,
    'email', u.email,
    'email_verified', true,
    'phone_verified', false
  ),
  'email',
  NOW(), NOW(), NOW()
FROM auth.users u
WHERE u.email IN (
  'admin@pesantren.id',
  'ustadz.ahmad@pesantren.id',
  'ustadz.siti@pesantren.id',
  'wali.budi@pesantren.id',
  'wali.aminah@pesantren.id',
  'santri.zaki@pesantren.id',
  'santri.farhan@pesantren.id'
)
AND NOT EXISTS (
  SELECT 1 FROM auth.identities i
  WHERE i.user_id = u.id AND i.provider = 'email'
);

-- ==========================================
-- 4. PROFILES (sinkronkan nama, email, role)
-- ==========================================
INSERT INTO public.profiles (id, full_name, email, role)
SELECT
  u.id,
  v.full_name,
  v.email,
  v.role::public.user_role
FROM (VALUES
  ('admin@pesantren.id',         'Super Admin',         'super_admin'),
  ('ustadz.ahmad@pesantren.id',  'Ustadz Ahmad Fauzi',  'ustadz'),
  ('ustadz.siti@pesantren.id',   'Ustadzah Siti Aminah', 'ustadz'),
  ('wali.budi@pesantren.id',     'Budi Santoso',        'wali_santri'),
  ('wali.aminah@pesantren.id',   'Aminah',              'wali_santri'),
  ('santri.zaki@pesantren.id',   'Muhammad Zaki',       'santri'),
  ('santri.farhan@pesantren.id', 'Farhan Maulana',      'santri')
) AS v(email, full_name, role)
JOIN auth.users u ON u.email = v.email
ON CONFLICT (id) DO UPDATE
  SET full_name = EXCLUDED.full_name,
      email = EXCLUDED.email,
      role = EXCLUDED.role;

-- ==========================================
-- 5. DATA SANTRI
-- ==========================================
INSERT INTO public.santri (id, profile_id, wali_profile_id, kelas_id, nis)
SELECT
  v.santri_id,
  s.id,
  w.id,
  v.kelas_id,
  v.nis
FROM (VALUES
  ('aaaaaaaa-0000-0000-0000-000000000001'::uuid, 'santri.zaki@pesantren.id',   'wali.budi@pesantren.id',   '11111111-1111-1111-1111-111111111101'::uuid, '2025001'),
  ('aaaaaaaa-0000-0000-0000-000000000002'::uuid, 'santri.farhan@pesantren.id', 'wali.aminah@pesantren.id', '11111111-1111-1111-1111-111111111102'::uuid, '2025002')
) AS v(santri_id, santri_email, wali_email, kelas_id, nis)
JOIN auth.users s ON s.email = v.santri_email
JOIN auth.users w ON w.email = v.wali_email
ON CONFLICT (profile_id) DO UPDATE
  SET wali_profile_id = EXCLUDED.wali_profile_id,
      kelas_id = EXCLUDED.kelas_id,
      nis = EXCLUDED.nis;

-- ==========================================
-- 6. PLOTTING USTADZ PENGAMPU
-- ==========================================
INSERT INTO public.ustadz_pengampu (ustadz_id, mapel_id, kelas_id)
SELECT u.id, v.mapel_id, v.kelas_id
FROM (VALUES
  -- Ustadz Ahmad Fauzi
  ('ustadz.ahmad@pesantren.id', '22222222-2222-2222-2222-222222222201'::uuid, '11111111-1111-1111-1111-111111111101'::uuid),
  ('ustadz.ahmad@pesantren.id', '22222222-2222-2222-2222-222222222201'::uuid, '11111111-1111-1111-1111-111111111102'::uuid),
  ('ustadz.ahmad@pesantren.id', '22222222-2222-2222-2222-222222222202'::uuid, '11111111-1111-1111-1111-111111111101'::uuid),
  ('ustadz.ahmad@pesantren.id', '22222222-2222-2222-2222-222222222205'::uuid, '11111111-1111-1111-1111-111111111101'::uuid),
  -- Ustadzah Siti Aminah
  ('ustadz.siti@pesantren.id',  '22222222-2222-2222-2222-222222222203'::uuid, '11111111-1111-1111-1111-111111111101'::uuid),
  ('ustadz.siti@pesantren.id',  '22222222-2222-2222-2222-222222222203'::uuid, '11111111-1111-1111-1111-111111111102'::uuid),
  ('ustadz.siti@pesantren.id',  '22222222-2222-2222-2222-222222222204'::uuid, '11111111-1111-1111-1111-111111111101'::uuid),
  ('ustadz.siti@pesantren.id',  '22222222-2222-2222-2222-222222222204'::uuid, '11111111-1111-1111-1111-111111111102'::uuid),
  ('ustadz.siti@pesantren.id',  '22222222-2222-2222-2222-222222222206'::uuid, '11111111-1111-1111-1111-111111111101'::uuid)
) AS v(ustadz_email, mapel_id, kelas_id)
JOIN auth.users u ON u.email = v.ustadz_email
ON CONFLICT (ustadz_id, mapel_id, kelas_id) DO NOTHING;

-- ==========================================
-- 7. NILAI AKADEMIK CONTOH
-- Kolom nilai_akhir adalah GENERATED COLUMN (tidak diisi manual):
--   nilai_akhir = 0.3*harian + 0.3*uts + 0.4*uas
-- ==========================================
INSERT INTO public.akademik_scores
  (santri_id, mapel_id, ustadz_id, semester, nilai_harian, nilai_uts, nilai_uas, catatan)
SELECT
  sa.id,
  v.mapel_id,
  u.id,
  v.semester,
  v.nilai_harian,
  v.nilai_uts,
  v.nilai_uas,
  v.catatan
FROM (VALUES
  -- Muhammad Zaki - Ganjil 2025/2026 (kelas 1-B)
  ('santri.zaki@pesantren.id',   '22222222-2222-2222-2222-222222222201'::uuid, 'ustadz.ahmad@pesantren.id', 'Ganjil 2025/2026', 85, 80, 90, 'Baik dalam memahami nahwu'),
  ('santri.zaki@pesantren.id',   '22222222-2222-2222-2222-222222222202'::uuid, 'ustadz.ahmad@pesantren.id', 'Ganjil 2025/2026', 78, 75, 82, 'Perlu latihan praktik ibadah'),
  ('santri.zaki@pesantren.id',   '22222222-2222-2222-2222-222222222203'::uuid, 'ustadz.siti@pesantren.id',  'Ganjil 2025/2026', 90, 85, 95, 'Sangat baik, pertahankan'),
  ('santri.zaki@pesantren.id',   '22222222-2222-2222-2222-222222222204'::uuid, 'ustadz.siti@pesantren.id',  'Ganjil 2025/2026', 80, 78, 84, 'Kemampuan speaking meningkat'),
  ('santri.zaki@pesantren.id',   '22222222-2222-2222-2222-222222222205'::uuid, 'ustadz.ahmad@pesantren.id', 'Ganjil 2025/2026', 92, 88, 95, 'Hafalan lancar'),
  ('santri.zaki@pesantren.id',   '22222222-2222-2222-2222-222222222206'::uuid, 'ustadz.siti@pesantren.id',  'Ganjil 2025/2026', 75, 72, 80, 'Cukup baik'),
  -- Muhammad Zaki - Genap 2024/2025
  ('santri.zaki@pesantren.id',   '22222222-2222-2222-2222-222222222201'::uuid, 'ustadz.ahmad@pesantren.id', 'Genap 2024/2025',  80, 78, 85, 'Progres baik'),
  ('santri.zaki@pesantren.id',   '22222222-2222-2222-2222-222222222203'::uuid, 'ustadz.siti@pesantren.id',  'Genap 2024/2025',  82, 80, 88, 'Konsisten'),
  -- Farhan Maulana - Ganjil 2025/2026 (kelas 2-A)
  ('santri.farhan@pesantren.id', '22222222-2222-2222-2222-222222222201'::uuid, 'ustadz.ahmad@pesantren.id', 'Ganjil 2025/2026', 70, 68, 75, 'Perlu pendampingan'),
  ('santri.farhan@pesantren.id', '22222222-2222-2222-2222-222222222203'::uuid, 'ustadz.siti@pesantren.id',  'Ganjil 2025/2026', 65, 60, 72, 'Perbanyak latihan soal'),
  ('santri.farhan@pesantren.id', '22222222-2222-2222-2222-222222222204'::uuid, 'ustadz.siti@pesantren.id',  'Ganjil 2025/2026', 72, 70, 76, 'Cukup baik')
) AS v(santri_email, mapel_id, ustadz_email, semester, nilai_harian, nilai_uts, nilai_uas, catatan)
JOIN auth.users su ON su.email = v.santri_email
JOIN public.santri sa ON sa.profile_id = su.id
JOIN auth.users u ON u.email = v.ustadz_email
ON CONFLICT (santri_id, mapel_id, semester) DO UPDATE
  SET ustadz_id = EXCLUDED.ustadz_id,
      nilai_harian = EXCLUDED.nilai_harian,
      nilai_uts = EXCLUDED.nilai_uts,
      nilai_uas = EXCLUDED.nilai_uas,
      catatan = EXCLUDED.catatan;
