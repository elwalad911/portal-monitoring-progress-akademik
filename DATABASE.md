# DATABASE.md — Pedoman Arsitektur & Skema Basis Data

Dokumen ini merupakan referensi teknis utama (*Single Source of Truth*) untuk perancangan, migrasi, keamanan (*Row Level Security*), dan pengelolaan data pada **Portal Monitoring Progres Akademik Santri** menggunakan **Supabase (PostgreSQL)**.

---

## 1. Entity Relationship Diagram (ERD)

Relasi antar tabel dirancang secara ternormalisasi (3NF) untuk menjaga integritas referensial dan mendukung isolasi data berbasis peran (RBAC).

```text
+--------------------+
|    auth.users      | (Supabase Managed Auth)
+---------+----------+
          | 1:1 (Trigger Auto-Create)
          v
+--------------------+       1:N       +--------------------+
|  public.profiles   |<----------------|   public.santri    |
| (id, role, name)   | (wali_profile)  | (id, nis, kelas_id)|
+----+----------+----+                 +----+----------+----+
     |          |                           |          ^
     | 1:1      | 1:N                       | 1:N      | N:1
     |          v                           v          |
     |   +--------------------+      +--------------------+
     |   | ustadz_pengampu    |      |  akademik_scores   |
     |   | (ustadz, mapel,    |      | (harian, uts, uas, |
     |   |  kelas)            |      |  nilai_akhir)      |
     |   +---------+----------+      +---------+----------+
     |             |                           |
     |             | N:1                       | N:1
     |             v                           v
     |   +--------------------+      +--------------------+
     |   |  mata_pelajaran    |      |       kelas        |
     |   | (kode, nama, kkm)  |      | (nama_kelas, thn)  |
     |   +--------------------+      +--------------------+
     |
     +-----> (profile_id pada tabel santri untuk akun role 'santri')
```

---

## 2. Kamus Data (*Data Dictionary*)

### 2.1 Custom ENUM Types
* `user_role`: `'super_admin'`, `'ustadz'`, `'santri'`, `'wali_santri'`
* `mapel_kategori`: `'UMUM'`, `'DINIYAH'`

### 2.2 Tabel `public.profiles`
Menyimpan profil dan peran seluruh pengguna yang terhubung langsung dengan `auth.users`.

| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY`, `FK -> auth.users(id)` | ID unik user dari Supabase Auth |
| `full_name` | `VARCHAR(150)` | `NOT NULL` | Nama lengkap pengguna |
| `email` | `VARCHAR(150)` | `UNIQUE`, `NOT NULL` | Alamat email login |
| `role` | `user_role` | `NOT NULL`, `DEFAULT 'santri'` | Peran RBAC pengguna |
| `phone` | `VARCHAR(20)` | `NULL` | Nomor WhatsApp/Telepon aktif |
| `created_at` | `TIMESTAMPTZ` | `DEFAULT NOW()` | Waktu pembuatan akun |
| `updated_at` | `TIMESTAMPTZ` | `DEFAULT NOW()` | Waktu pembaruan terakhir |

### 2.3 Tabel `public.kelas`
Master data kelas atau rombongan belajar santri.

| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | ID unik kelas |
| `nama_kelas` | `VARCHAR(50)` | `UNIQUE`, `NOT NULL` | Nama kelas (misal: `1-B`, `3-Intensif`) |
| `tingkat` | `INT` | `NOT NULL` | Tingkat jenjang kelas (`1`, `2`, `3`, dst.) |
| `tahun_ajaran` | `VARCHAR(20)` | `NOT NULL` | Tahun akademik (misal: `2026/2027`) |
| `created_at` | `TIMESTAMPTZ` | `DEFAULT NOW()` | Timestamp dibuat |

### 2.4 Tabel `public.mata_pelajaran`
Master data kurikulum pelajaran umum dan diniyah/kitab.

| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | ID unik mata pelajaran |
| `kode_mapel` | `VARCHAR(20)` | `UNIQUE`, `NOT NULL` | Kode unik mapel (misal: `DIN-NHW01`) |
| `nama_mapel` | `VARCHAR(100)` | `NOT NULL` | Nama mata pelajaran (misal: `Nahwu`, `Matematika`) |
| `kategori` | `mapel_kategori` | `NOT NULL` | Kategori kurikulum (`UMUM` / `DINIYAH`) |
| `kkm` | `NUMERIC(5,2)` | `NOT NULL`, `DEFAULT 70.00` | Batas Kriteria Ketuntasan Minimal |
| `created_at` | `TIMESTAMPTZ` | `DEFAULT NOW()` | Timestamp dibuat |

### 2.5 Tabel `public.santri`
Data induk santri yang menghubungkan akun santri (`profile_id`), kelas (`kelas_id`), dan akun orang tua/wali (`wali_profile_id`).

| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | ID internal entitas santri |
| `profile_id` | `UUID` | `UNIQUE`, `NOT NULL`, `FK -> profiles(id)` | Akun login milik santri bersangkutan |
| `wali_profile_id` | `UUID` | `NULL`, `FK -> profiles(id)` | Akun login milik wali santri (untuk isolasi RLS) |
| `kelas_id` | `UUID` | `NULL`, `FK -> kelas(id)` | Kelas santri saat ini |
| `nis` | `VARCHAR(30)` | `UNIQUE`, `NOT NULL` | Nomor Induk Santri / Stambuk |
| `created_at` | `TIMESTAMPTZ` | `DEFAULT NOW()` | Timestamp dibuat |

### 2.6 Tabel `public.ustadz_pengampu`
Tabel *junction* untuk penugasan ustadz mengajar mata pelajaran tertentu pada kelas tertentu.

| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | ID unik penugasan |
| `ustadz_id` | `UUID` | `NOT NULL`, `FK -> profiles(id)` | ID profil ustadz (`role = 'ustadz'`) |
| `mapel_id` | `UUID` | `NOT NULL`, `FK -> mata_pelajaran(id)` | ID mata pelajaran yang diampu |
| `kelas_id` | `UUID` | `NOT NULL`, `FK -> kelas(id)` | ID kelas yang diajar |

*(Constraint tambahan: `UNIQUE(ustadz_id, mapel_id, kelas_id)`)*

### 2.7 Tabel `public.akademik_scores`
Tabel transaksi utama penyimpanan nilai ujian santri per semester.

| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | ID unik record nilai |
| `santri_id` | `UUID` | `NOT NULL`, `FK -> santri(id)` | Referensi ke santri |
| `mapel_id` | `UUID` | `NOT NULL`, `FK -> mata_pelajaran(id)` | Referensi ke mata pelajaran |
| `ustadz_id` | `UUID` | `NOT NULL`, `FK -> profiles(id)` | Ustadz yang menginput/memvalidasi nilai |
| `semester` | `VARCHAR(30)` | `NOT NULL` | Periode semester (misal: `Ganjil 2026/2027`) |
| `nilai_harian` | `NUMERIC(5,2)` | `CHECK (0..100)`, `DEFAULT 0` | Nilai tugas & ulangan harian (bobot 30%) |
| `nilai_uts` | `NUMERIC(5,2)` | `CHECK (0..100)`, `DEFAULT 0` | Nilai Ujian Tengah Semester (bobot 30%) |
| `nilai_uas` | `NUMERIC(5,2)` | `CHECK (0..100)`, `DEFAULT 0` | Nilai Ujian Akhir Semester (bobot 40%) |
| `nilai_akhir` | `NUMERIC(5,2)` | `GENERATED ALWAYS AS (...) STORED` | Kalkulasi otomatis: $(0.3 \times \text{Harian}) + (0.3 \times \text{UTS}) + (0.4 \times \text{UAS})$ |
| `catatan` | `TEXT` | `NULL` | Catatan evaluasi dari ustadz |
| `created_at` | `TIMESTAMPTZ` | `DEFAULT NOW()` | Timestamp input awal |
| `updated_at` | `TIMESTAMPTZ` | `DEFAULT NOW()` | Timestamp pembaruan nilai |

*(Constraint tambahan: `UNIQUE(santri_id, mapel_id, semester)` untuk mencegah duplikasi nilai pada mapel & semester yang sama)*

---

## 3. Skrip Migrasi SQL (DDL & Triggers)

Simpan skrip berikut pada `supabase/migrations/001_initial_schema.sql`.

```sql
-- ==========================================
-- 1. ENUM TYPES
-- ==========================================
CREATE TYPE public.user_role AS ENUM ('super_admin', 'ustadz', 'santri', 'wali_santri');
CREATE TYPE public.mapel_kategori AS ENUM ('UMUM', 'DINIYAH');

-- ==========================================
-- 2. TABLES DEFINITION
-- ==========================================
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    role public.user_role NOT NULL DEFAULT 'santri',
    phone VARCHAR(20),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.kelas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nama_kelas VARCHAR(50) UNIQUE NOT NULL,
    tingkat INT NOT NULL,
    tahun_ajaran VARCHAR(20) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.mata_pelajaran (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    kode_mapel VARCHAR(20) UNIQUE NOT NULL,
    nama_mapel VARCHAR(100) NOT NULL,
    kategori public.mapel_kategori NOT NULL,
    kkm NUMERIC(5,2) NOT NULL DEFAULT 70.00,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.santri (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id UUID UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    wali_profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    kelas_id UUID REFERENCES public.kelas(id) ON DELETE SET NULL,
    nis VARCHAR(30) UNIQUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.ustadz_pengampu (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ustadz_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    mapel_id UUID REFERENCES public.mata_pelajaran(id) ON DELETE CASCADE NOT NULL,
    kelas_id UUID REFERENCES public.kelas(id) ON DELETE CASCADE NOT NULL,
    UNIQUE(ustadz_id, mapel_id, kelas_id)
);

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
-- 4. TRIGGER AUTO-SYNC AUTH.USERS KE PROFILES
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

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- ==========================================
-- 5. TRIGGER AUTO-UPDATE TIMESTAMP
-- ==========================================
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE PROCEDURE public.update_updated_at_column();

CREATE TRIGGER update_scores_updated_at
    BEFORE UPDATE ON public.akademik_scores
    FOR EACH ROW EXECUTE PROCEDURE public.update_updated_at_column();
```

---

## 4. Keamanan & Kebijakan Row Level Security (RLS)

Simpan skrip berikut pada `supabase/migrations/002_rls_policies.sql`. Semua tabel wajib mengaktifkan RLS.

```sql
-- Aktifkan RLS di seluruh tabel
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kelas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mata_pelajaran ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.santri ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ustadz_pengampu ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.akademik_scores ENABLE ROW LEVEL SECURITY;

-- Helper Function untuk mengambil role user saat ini secara aman
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS public.user_role AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ==========================================
-- POLICIES: PROFILES
-- ==========================================
CREATE POLICY "Super Admin full access profiles" ON public.profiles
    FOR ALL USING (public.get_my_role() = 'super_admin');

CREATE POLICY "Users can read own profile" ON public.profiles
    FOR SELECT USING (id = auth.uid());

CREATE POLICY "Ustadz can read santri and wali profiles" ON public.profiles
    FOR SELECT USING (public.get_my_role() = 'ustadz');

-- ==========================================
-- POLICIES: MASTER DATA (KELAS & MAPEL)
-- ==========================================
CREATE POLICY "Super Admin manage kelas" ON public.kelas
    FOR ALL USING (public.get_my_role() = 'super_admin');

CREATE POLICY "Authenticated users read kelas" ON public.kelas
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Super Admin manage mapel" ON public.mata_pelajaran
    FOR ALL USING (public.get_my_role() = 'super_admin');

CREATE POLICY "Authenticated users read mapel" ON public.mata_pelajaran
    FOR SELECT USING (auth.role() = 'authenticated');

-- ==========================================
-- POLICIES: USTADZ PENGAMPU
-- ==========================================
CREATE POLICY "Super Admin manage pengampu" ON public.ustadz_pengampu
    FOR ALL USING (public.get_my_role() = 'super_admin');

CREATE POLICY "Ustadz read own assignments" ON public.ustadz_pengampu
    FOR SELECT USING (ustadz_id = auth.uid());

-- ==========================================
-- POLICIES: SANTRI
-- ==========================================
CREATE POLICY "Super Admin manage santri" ON public.santri
    FOR ALL USING (public.get_my_role() = 'super_admin');

CREATE POLICY "Ustadz read santri in assigned classes" ON public.santri
    FOR SELECT USING (
        public.get_my_role() = 'ustadz' AND
        EXISTS (
            SELECT 1 FROM public.ustadz_pengampu up
            WHERE up.ustadz_id = auth.uid() AND up.kelas_id = santri.kelas_id
        )
    );

CREATE POLICY "Santri read own data" ON public.santri
    FOR SELECT USING (profile_id = auth.uid());

CREATE POLICY "Wali read own child data" ON public.santri
    FOR SELECT USING (wali_profile_id = auth.uid());

-- ==========================================
-- POLICIES: AKADEMIK SCORES (CORE SECURITY)
-- ==========================================
CREATE POLICY "Super Admin full access scores" ON public.akademik_scores
    FOR ALL USING (public.get_my_role() = 'super_admin');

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

CREATE POLICY "Santri read own scores" ON public.akademik_scores
    FOR SELECT USING (
        public.get_my_role() = 'santri' AND
        EXISTS (
            SELECT 1 FROM public.santri s
            WHERE s.id = akademik_scores.santri_id AND s.profile_id = auth.uid()
        )
    );

CREATE POLICY "Wali read child scores" ON public.akademik_scores
    FOR SELECT USING (
        public.get_my_role() = 'wali_santri' AND
        EXISTS (
            SELECT 1 FROM public.santri s
            WHERE s.id = akademik_scores.santri_id AND s.wali_profile_id = auth.uid()
        )
    );
```

---

## 5. Data Seeding untuk Pengembangan & Demo (`seed.sql`)

Simpan pada `supabase/seed.sql`. File ini menyiapkan master data awal (Kelas dan Mata Pelajaran) serta contoh struktur relasi untuk pengujian demo.

```sql
-- Seed Master Kelas
INSERT INTO public.kelas (id, nama_kelas, tingkat, tahun_ajaran) VALUES
('11111111-1111-1111-1111-111111111101', '1-B', 1, '2026/2027'),
('11111111-1111-1111-1111-111111111102', '2-A', 2, '2026/2027');

-- Seed Master Mata Pelajaran (Umum & Diniyah)
INSERT INTO public.mata_pelajaran (id, kode_mapel, nama_mapel, kategori, kkm) VALUES
('22222222-2222-2222-2222-222222222201', 'DIN-NHW01', 'Nahwu (Al-Ajurrumiyah)', 'DINIYAH', 75.00),
('22222222-2222-2222-2222-222222222202', 'DIN-FQH01', 'Fiqih Ibadah', 'DINIYAH', 75.00),
('22222222-2222-2222-2222-222222222203', 'UMM-MTK01', 'Matematika', 'UMUM', 70.00),
('22222222-2222-2222-2222-222222222204', 'UMM-ING01', 'Bahasa Inggris', 'UMUM', 72.00);
```

> **Catatan Pembuatan Akun Demo:** Buat 5 akun pengguna melalui menu **Authentication -> Users** di Supabase Dashboard dengan metadata `{"role": "..."}` (atau ubah kolom `role` di tabel `profiles` setelah registrasi):
> 1. `admin@pesantren.id` (`role: super_admin`)
> 2. `ustadz.ahmad@pesantren.id` (`role: ustadz`)
> 3. `wali.budi@pesantren.id` (`role: wali_santri`)
> 4. `santri.zaki@pesantren.id` (`role: santri`) — Anak dari Wali Budi
> 5. `santri.farhan@pesantren.id` (`role: santri`) — Santri lain (untuk uji *Cross-Tenant RLS*)

---

## 6. Aturan Operasional Database untuk AI & Developer

1. **Generate TypeScript Types:** Setiap kali mengubah skema SQL, jalankan perintah CLI Supabase berikut untuk memperbarui tipe otomatis di proyek:
   ```bash
   npx supabase gen types typescript --project-id <PROJECT_ID> > src/types/database.types.ts
   ```
2. **Upsert Nilai Akademik:** Saat Ustadz menyimpan nilai pada tabel `akademik_scores`, gunakan klausa `ON CONFLICT (santri_id, mapel_id, semester) DO UPDATE` (atau `.upsert()` di Supabase JS SDK) agar data yang sudah ada ter-update dengan bersih tanpa error duplikasi.
3. **Jangan Kirim `nilai_akhir`:** Kolom `nilai_akhir` bersifat `GENERATED ALWAYS`. Jangan sertakan properti `nilai_akhir` di dalam payload `insert()` maupun `update()`.