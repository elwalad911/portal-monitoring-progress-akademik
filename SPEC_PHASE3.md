# PHASE 3: DATA SEEDING & MIGRATION

## Objective
Membuat data awal (seed data) untuk testing dan development:
- Master kelas
- Master mata pelajaran
- Data ustadz
- Data santri
- Relasi pengampu (ustadz -> kelas -> mapel)
- Relasi santri -> wali

## Database Schema (from migration)

### Tables
1. **kelas** - Master kelas
   - id (uuid, pk)
   - nama_kelas (text)
   - tingkat (int)
   - tahun_ajaran (text)
   - created_at (timestamptz)

2. **mata_pelajaran** - Master mata pelajaran
   - id (uuid, pk)
   - kode_mapel (text, unique)
   - nama_mapel (text)
   - kategori (text: "UMUM" | "DINIYAH")
   - kkm (int)
   - created_at (timestamptz)

3. **profiles** - User profile
   - id (uuid, pk)
   - full_name (text)
   - email (text)
   - role (text: "super_admin" | "ustadz" | "santri" | "wali")
   - created_at (timestamptz)

4. **ustadz** - Data ustadz
   - id (uuid, pk, profiles.id)
   - created_at (timestamptz)

5. **santri** - Data santri
   - id (uuid, pk)
   - profile_id (uuid, fk profiles.id)
   - wali_profile_id (uuid, fk profiles.id)
   - kelas_id (uuid, fk kelas.id)
   - nis (text, unique)
   - created_at (timestamptz)

6. **ustadz_pengampu** - Relasi ustadz mengampu kelas-mapel
   - id (uuid, pk)
   - ustadz_id (uuid, fk ustadz.id)
   - kelas_id (uuid, fk kelas.id)
   - mata_pelajaran_id (uuid, fk mata_pelajaran.id)
   - created_at (timestamptz)

7. **akademik_scores** - Nilai akademik
   - id (uuid, pk)
   - santri_id (uuid, fk santri.id)
   - mata_pelajaran_id (uuid, fk mata_pelajaran.id)
   - semester (text)
   - nilai_harian (int)
   - nilai_uts (int)
   - nilai_uas (int)
   - nilai_akhir (int)
   - catatan (text)
   - created_at (timestamptz)

## Seed Data Plan

### Step 1: Master Data (Static)
```sql
-- 3 kelas
INSERT INTO kelas (nama_kelas, tingkat, tahun_ajaran) VALUES
('IPA 1', 10, '2024/2025'),
('IPS 1', 10, '2024/2025'),
('Bahasa 1', 10, '2024/2025');

-- 10 mata pelajaran (UMUM + DINIYAH)
INSERT INTO mata_pelajaran (kode_mapel, nama_mapel, kategori, kkm) VALUES
('M001', 'Matematika', 'UMUM', 70),
('F001', 'Fisika', 'UMUM', 70),
('K001', 'Kimia', 'UMUM', 70),
('B001', 'Bahasa Indonesia', 'UMUM', 75),
('I001', 'Bahasa Inggris', 'UMUM', 75),
('P001', 'Pendidikan Agama Islam', 'DINIYAH', 75),
('T001', 'Tahsin/Tahfidz', 'DINIYAH', 80),
('S001', 'Sejarah Islam', 'DINIYAH', 75),
('A001', 'Arab', 'DINIYAH', 75),
('E001', 'Ekonomi Islam', 'DINIYAH', 70);
```

### Step 2: Profiles & Users
```sql
-- 1 super_admin
INSERT INTO profiles (id, full_name, email, role) VALUES
('super-admin-uuid', 'Super Admin', 'admin@pesantren.id', 'super_admin');

-- 5 ustadz
INSERT INTO profiles (full_name, email, role) VALUES
('Ustadz Ahmad', 'ahmad@pesantren.id', 'ustadz'),
('Ustadzah Siti', 'siti@pesantren.id', 'ustadz'),
('Ustadz Budi', 'budi@pesantren.id', 'ustadz'),
('Ustadzah Ayu', 'ayu@pesantren.id', 'ustadz'),
('Ustadz Rizky', 'rizky@pesantren.id', 'ustadz');

-- 3 santri
INSERT INTO profiles (full_name, email, role) VALUES
('Santri A', 'santri1@pesantren.id', 'santri'),
('Santri B', 'santri2@pesantren.id', 'santri'),
('Santri C', 'santri3@pesantren.id', 'santri');

-- 3 wali
INSERT INTO profiles (full_name, email, role) VALUES
('Wali Santri A', 'wali1@example.com', 'wali'),
('Wali Santri B', 'wali2@example.com', 'wali'),
('Wali Santri C', 'wali3@example.com', 'wali');
```

### Step 3: Ustadz & Santri Records
```sql
-- Link profiles to ustadz/santri tables
INSERT INTO ustadz (id) VALUES
('ustadz1-uuid'), ('ustadz2-uuid'), ('ustadz3-uuid'), ('ustadz4-uuid'), ('ustadz5-uuid');

INSERT INTO santri (profile_id, wali_profile_id, kelas_id, nis) VALUES
('santri1-uuid', 'wali1-uuid', 'kelas1-uuid', '1001'),
('santri2-uuid', 'wali2-uuid', 'kelas1-uuid', '1002'),
('santri3-uuid', 'wali3-uuid', 'kelas2-uuid', '1003');
```

### Step 4: Pengampu Relasi
```sql
INSERT INTO ustadz_pengampu (ustadz_id, kelas_id, mata_pelajaran_id) VALUES
-- Ustadz Ahmad: Matematika, Fisika (IPA)
('ustadz1-uuid', 'kelas1-uuid', 'matematika-uuid'),
('ustadz1-uuid', 'kelas1-uuid', 'fisika-uuid'),
-- Ustadzah Siti: Bahasa Indonesia, Pendidikan Agama
('ustadz2-uuid', 'kelas1-uuid', 'bahasa_indonesia-uuid'),
('ustadz2-uuid', 'kelas1-uuid', 'pendidikan_agama-uuid'),
-- ... dst
```

### Step 5: Sample Scores
```sql
INSERT INTO akademik_scores (santri_id, mata_pelajaran_id, semester, nilai_harian, nilai_uts, nilai_uas, nilai_akhir, catatan) VALUES
('santri1-uuid', 'matematika-uuid', '2024/2025-1', 80, 75, 85, 80, 'Sangat baik'),
('santri1-uuid', 'fisika-uuid', '2024/2025-1', 70, 65, 75, 70, 'Cukup baik'),
-- ... dst
```

## Implementation Steps

1. **Create migration for seed data** (`003_seed_data.sql`)
   - Idempotent (can be run multiple times safely)
   - Use `ON CONFLICT` for insert/update

2. **Run migration**
   - Via Supabase SQL Editor
   - Verify data inserted correctly

3. **Verify data integrity**
   - Check relationships
   - Check RLS policies work

4. **Test UI with real data**
   - Santri dashboard: show actual scores
   - Wali dashboard: show child's scores
   - Ustadz dashboard: show classes and input grades

## Notes
- All seed data should be idempotent
- Use UUIDs for relationships
- Ensure RLS policies are working with seeded data
- Test all CRUD operations with seeded data
