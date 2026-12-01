# Product Requirements Document (PRD)
## Portal Monitoring Progres Akademik Santri Berbasis RBAC & RLS

**Versi:** 2.0 (Academic Focus — Vibe Coding Ready)  
**Status:** Ready for Development  
**Arsitektur:** Fullstack Web Application (Next.js App Router + Supabase)  
**Metode Pengembangan:** AI-Assisted Development (*Vibe Coding*)  

---

## 1. Ringkasan Eksekutif & Ruang Lingkup

### 1.1 Deskripsi Produk
**Portal Monitoring Progres Akademik Santri** adalah aplikasi web terpusat untuk mengelola, mencatat, dan memantau capaian akademik santri (baik mata pelajaran umum maupun diniyah/kitab) secara *real-time*. Sistem ini menggantikan pencatatan nilai manual dengan arsitektur basis data relasional yang diamankan menggunakan **Role-Based Access Control (RBAC)** dan **Row Level Security (RLS)** di level PostgreSQL.

### 1.2 Tujuan Utama
1. **Sentralisasi Data Akademik:** Mengelola master data kelas, mata pelajaran, tahun ajaran, dan nilai ujian (Harian, UTS, UAS) dalam satu platform.
2. **Isolasi & Keamanan Data (RLS):** Menjamin privasi nilai santri sehingga Wali Santri hanya dapat melihat nilai anak kandungnya, dan Ustadz hanya dapat mengelola nilai pada kelas/mata pelajaran yang diampunya.
3. **Transparansi Real-Time:** Menyediakan dasbor analitik bagi Pengasuhan dan rapor digital bagi Santri serta Wali Santri.

### 1.3 Batasan Masalah (*Strict Out-of-Scope*)
Untuk menjaga fokus pengembangan dan kualitas kode, fitur berikut **TIDAK MASUK** dalam ruang lingkup proyek ini:
* ❌ Modul Tahfidz Al-Qur'an (Ziadah/Muraja'ah).
* ❌ Modul Mutaba'ah Yaumiyah (Ibadah harian & poin kedisiplinan kamar).
* ❌ Sistem Pembayaran / Keuangan (SPP).
* ❌ Aplikasi Mobile Native (Android/iOS) — fokus penuh pada *Responsive Web App*.

---

## 2. Tech Stack & Arsitektur (Vibe Coding Blueprint)

Pemilihan *stack* ini dioptimalkan agar sangat mudah dipahami oleh AI *coding assistant* (seperti Cursor, Windsurf, v0, atau Bolt) sekaligus memenuhi standar industri dan rubrik penilaian *Clean Code*.

* **Framework Frontend & Backend:** Next.js 14/15 (App Router) + TypeScript
* **Styling & UI Components:** Tailwind CSS + `shadcn/ui` + `lucide-react` (Icons)
* **Charts / Visualisasi:** Recharts (terintegrasi baik dengan `shadcn/ui`)
* **Database, Auth & Security:** Supabase (PostgreSQL, Supabase Auth JWT, Row Level Security)
* **Validasi & Form:** `react-hook-form` + `zod` (Validasi *client-side* & *server-side*)
* **State & Data Fetching:** Server Actions / React Server Components (RSC) + TanStack Query (opsional untuk tabel interaktif)
* **Export PDF:** `jspdf` + `jspdf-autotable` atau `react-to-print`
* **Deployment:** Vercel (Frontend/API) + Supabase Cloud (Database)

### 2.1 Struktur Folder Standar (Clean Architecture)
```text
src/
├── app/
│   ├── (auth)/login/              # Halaman Login
│   ├── (dashboard)/
│   │   ├── layout.tsx             # Sidebar & Navbar dinamis sesuai Role
│   │   ├── admin/                 # Dasbor & Master Data (Super Admin)
│   │   ├── ustadz/                # Input & Rekap Nilai (Ustadz)
│   │   ├── santri/                # Transkrip & Grafik Nilai (Santri)
│   │   └── wali/                  # Monitoring Nilai Anak (Wali Santri)
│   └── api/                       # Route Handlers (jika butuh REST API eksternal)
├── components/
│   ├── ui/                        # Komponen shadcn/ui
│   ├── shared/                    # DataTable, EmptyState, LoadingSkeleton
│   └── charts/                    # Grafik perkembangan akademik
├── lib/
│   ├── supabase/
│   │   ├── client.ts              # Browser Client
│   │   ├── server.ts              # Server Client (Cookies/SSR)
│   │   └── middleware.ts          # Session & RBAC Route Guard
│   ├── validations/               # Skema Zod (akademik, master data, auth)
│   └── utils.ts                   # Helper kalkulasi nilai akhir & predikat
├── types/
│   └── database.types.ts          # Auto-generated TypeScript types dari Supabase
└── supabase/
    ├── migrations/                # File SQL DDL & RLS Policy
    └── seed.sql                   # Data dummy untuk testing & demo
```

---

## 3. Target Pengguna & Matriks Hak Akses (RBAC)

Sistem memiliki 4 peran (*roles*) yang disimpan pada tabel `public.profiles` dan disinkronkan dengan `auth.users`:

| Role | Deskripsi | Hak Akses Utama |
| :--- | :--- | :--- |
| `super_admin` | **Pengasuhan / Admin Akademik** | Akses penuh (CRUD) ke seluruh master data, plotting guru/wali, dan dasbor analitik global. |
| `ustadz` | **Ustadz Pengampu Mapel** | Melihat daftar santri di kelas yang diampu, serta Input/Edit nilai akademik (Harian, UTS, UAS). |
| `santri` | **Santri** | *Read-Only* terhadap riwayat nilai, grafik progres, dan cetak rapor milik sendiri. |
| `wali_santri` | **Wali Santri / Orang Tua** | *Read-Only* terhadap ringkasan nilai, grafik progres, dan cetak rapor khusus anak kandungnya. |

### 3.1 Matriks Otoritas CRUD

| Modul / Fitur | `super_admin` | `ustadz` | `santri` | `wali_santri` |
| :--- | :---: | :---: | :---: | :---: |
| **Manajemen User & Role** | C R U D | - | R (Profil Sendiri) | R (Profil Sendiri) |
| **Master Kelas & Tahun Ajaran** | C R U D | R | R | R |
| **Master Mata Pelajaran (Umum & Diniyah)** | C R U D | R | R | R |
| **Master Santri & Relasi Wali** | C R U D | R (Kelas Diampu) | R (Data Sendiri) | R (Data Anak) |
| **Nilai Akademik (`akademik_scores`)** | C R U D | C R U (Mapel Diampu) | R (Milik Sendiri) | R (Milik Anak) |
| **Dasbor Analitik & Export Rapor** | R (Global) | R (Kelas Diampu) | R (Rapor Diri) | R (Rapor Anak) |

---

## 4. Spesifikasi Fitur & Fungsionalitas Inti

### 4.1 Autentikasi & Proteksi Rute
* Login menggunakan Email & Password via Supabase Auth (JWT).
* **Middleware Route Guard:** Mencegah pengguna mengakses URL role lain (misal: `santri` mencoba membuka `/admin` akan otomatis di-redirect ke `/santri`).

### 4.2 Modul Master Data (`super_admin`)
* **Manajemen Kelas & Semester:** CRUD data kelas (contoh: `1-B`, `2-C`, `3-Int`) dan status semester aktif (contoh: `Ganjil 2026/2027`).
* **Manajemen Mata Pelajaran:** CRUD mata pelajaran dengan kategori (`UMUM` atau `DINIYAH`) serta nilai **KKM** (Kriteria Ketuntasan Minimal, default: 70).
* **Manajemen Santri & Relasi Wali:** CRUD data santri (NIS/Stambuk, Nama, Kelas) dan menghubungkannya dengan akun `wali_santri`.
* **Plotting Pengampu:** Menugaskan `ustadz` ke kombinasi `mata_pelajaran` dan `kelas` tertentu.

### 4.3 Modul Penilaian Akademik (`ustadz`)
* **Daftar Kelas & Mapel Diampu:** Ustadz hanya melihat kelas dan mata pelajaran yang ditugaskan kepadanya.
* **Form Input Nilai Terstruktur:** Input nilai **Harian (30%)**, **UTS (30%)**, dan **UAS (40%)** per santri dalam satu semester.
* **Kalkulasi Otomatis:** Sistem otomatis menghitung:
  * $\text{Nilai Akhir} = (0.3 \times \text{Harian}) + (0.3 \times \text{UTS}) + (0.4 \times \text{UAS})$
  * **Predikat:** `A` ($\ge 85$), `B` ($75 - 84$), `C` ($65 - 74$), `D` ($< 65$).
  * **Status Ketuntasan:** `TUNTAS` jika $\text{Nilai Akhir} \ge \text{KKM}$, selain itu `REMEDIAL`.
* **Catatan Evaluasi:** Kolom teks opsional bagi Ustadz untuk memberikan umpan balik akademik kepada santri/wali.

### 4.4 Modul Monitoring & Rapor Digital (`santri` & `wali_santri`)
* **Scorecard Ringkasan:** Menampilkan Rata-rata Nilai (IPK/Rata-rata Semester), Jumlah Mapel Tuntas, dan Jumlah Mapel di bawah KKM.
* **Tabel Rincian Nilai:** Filter berdasarkan Semester dan Kategori Mapel (Umum / Diniyah).
* **Grafik Perkembangan:** Visualisasi *Bar Chart* perbandingan nilai antar mata pelajaran atau *Line Chart* tren nilai antar semester.
* **Cetak / Export Rapor PDF:** Tombol unduh transkrip nilai resmi dalam format PDF siap cetak.

### 4.5 Dasbor Analitik Pengasuhan (`super_admin`)
* **KPI Cards:** Total Santri, Total Ustadz, Rata-rata Nilai Global, Persentase Ketuntasan KKM.
* **Early Warning System (Akademik):** Daftar santri yang memiliki $\ge 2$ mata pelajaran di bawah KKM agar segera mendapat bimbingan belajar.

---

## 5. Rancangan Basis Data (PostgreSQL / Supabase)

### 5.1 Skema SQL Lengkap (Migration Ready)
Salin dan jalankan skema ini pada Supabase SQL Editor atau simpan di `supabase/migrations/001_initial_schema.sql`.
> **Referensi Lengkap:** Skema basis data detail (termasuk semua trigger, indeks, dan seed data) tersedia dalam [`DATABASE.md`](./DATABASE.md) sebagai *single source of truth*. Skema di bawah ini adalah inti migrasi yang sinkron dengan `DATABASE.md`.

```sql
-- 1. ENUM TYPES
CREATE TYPE public.user_role AS ENUM ('super_admin', 'ustadz', 'santri', 'wali_santri');
CREATE TYPE public.mapel_kategori AS ENUM ('UMUM', 'DINIYAH');

-- 2. PROFILES (Terhubung ke auth.users)
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    role user_role NOT NULL DEFAULT 'santri',
    phone VARCHAR(20),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. MASTER KELAS
CREATE TABLE public.kelas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nama_kelas VARCHAR(50) UNIQUE NOT NULL, -- contoh: "1-B", "3-Intensif"
    tingkat INT NOT NULL,                   -- contoh: 1, 2, 3
    tahun_ajaran VARCHAR(20) NOT NULL,      -- contoh: "2026/2027"
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. MASTER MATA PELAJARAN
CREATE TABLE public.mata_pelajaran (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    kode_mapel VARCHAR(20) UNIQUE NOT NULL,
    nama_mapel VARCHAR(100) NOT NULL,
    kategori mapel_kategori NOT NULL,
    kkm NUMERIC(5,2) NOT NULL DEFAULT 70.00,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. DATA SANTRI (Relasi 1:1 ke Profile, N:1 ke Kelas, N:1 ke Wali)
CREATE TABLE public.santri (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id UUID UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    wali_profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    kelas_id UUID REFERENCES public.kelas(id) ON DELETE SET NULL,
    nis VARCHAR(30) UNIQUE NOT NULL, -- Stambuk
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. PLOTTING USTADZ PENGAMPU (Ustadz mengajar Mapel apa di Kelas mana)
CREATE TABLE public.ustadz_pengampu (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ustadz_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    mapel_id UUID REFERENCES public.mata_pelajaran(id) ON DELETE CASCADE NOT NULL,
    kelas_id UUID REFERENCES public.kelas(id) ON DELETE CASCADE NOT NULL,
    UNIQUE(ustadz_id, mapel_id, kelas_id)
);

-- 7. NILAI AKADEMIK (Core Transaction Table)
CREATE TABLE public.akademik_scores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    santri_id UUID REFERENCES public.santri(id) ON DELETE CASCADE NOT NULL,
    mapel_id UUID REFERENCES public.mata_pelajaran(id) ON DELETE CASCADE NOT NULL,
    ustadz_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL NOT NULL,
    semester VARCHAR(30) NOT NULL, -- contoh: "Ganjil 2026/2027"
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

-- 8. INDEXING UNTUK PERFORMA QUERY
CREATE INDEX idx_santri_wali ON public.santri(wali_profile_id);
CREATE INDEX idx_santri_kelas ON public.santri(kelas_id);
CREATE INDEX idx_scores_santri_semester ON public.akademik_scores(santri_id, semester);
CREATE INDEX idx_scores_ustadz ON public.akademik_scores(ustadz_id);
CREATE INDEX idx_profiles_role ON public.profiles(role);
CREATE INDEX idx_pengampu_ustadz ON public.ustadz_pengampu(ustadz_id);
CREATE INDEX idx_scores_mapel ON public.akademik_scores(mapel_id);

-- 4. TRIGGER AUTO-SYNC AUTH.USERS KE PROFILES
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

-- 5. TRIGGER AUTO-UPDATE TIMESTAMP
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

### 5.2 Kebijakan Row Level Security (RLS)
Keamanan ditegakkan langsung di level PostgreSQL:

```sql
-- Aktifkan RLS di seluruh tabel
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kelas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mata_pelajaran ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.santri ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ustadz_pengampu ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.akademik_scores ENABLE ROW LEVEL SECURITY;

-- Helper Function untuk cek Role user yang sedang login
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS user_role AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- === POLICIES: PROFILES ===
CREATE POLICY "Super Admin full access profiles" ON public.profiles
    FOR ALL USING (public.get_my_role() = 'super_admin');
CREATE POLICY "Users can read own profile" ON public.profiles
    FOR SELECT USING (id = auth.uid());
CREATE POLICY "Ustadz can read santri and wali profiles" ON public.profiles
    FOR SELECT USING (public.get_my_role() = 'ustadz');

-- === POLICIES: MASTER DATA (KELAS & MAPEL) ===
CREATE POLICY "Super Admin manage kelas" ON public.kelas
    FOR ALL USING (public.get_my_role() = 'super_admin');
CREATE POLICY "Authenticated users read kelas" ON public.kelas
    FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Super Admin manage mapel" ON public.mata_pelajaran
    FOR ALL USING (public.get_my_role() = 'super_admin');
CREATE POLICY "Authenticated users read mapel" ON public.mata_pelajaran
    FOR SELECT USING (auth.role() = 'authenticated');

-- === POLICIES: USTADZ PENGAMPU ===
CREATE POLICY "Super Admin manage pengampu" ON public.ustadz_pengampu
    FOR ALL USING (public.get_my_role() = 'super_admin');
CREATE POLICY "Ustadz read own assignments" ON public.ustadz_pengampu
    FOR SELECT USING (ustadz_id = auth.uid());

-- === POLICIES: SANTRI ===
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

-- === POLICIES: AKADEMIK_SCORES (KEAMANAN INTI) ===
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

## 6. Standar UI/UX & Responsivitas

1. **Desain Bersih & Profesional:** Gunakan palet warna akademis/pesantren modern (misal: *Emerald Green* / *Teal* sebagai warna primer, latar belakang *Slate/Neutral* yang bersih).
2. **Feedback & State Management:**
   * **Loading State:** Wajib menggunakan *Skeleton Loader* saat mengambil data tabel/grafik.
   * **Error Handling:** Tampilkan pesan error yang ramah pengguna menggunakan *Toast Notification* (Sonner / shadcn Toast).
   * **Empty State:** Tampilkan ilustrasi/pesan informatif jika belum ada nilai yang diinput.
3. **Mobile-First untuk Ustadz:** Tabel input nilai harus responsif (berubah menjadi *card list* atau *scrollable table* yang nyaman di layar HP).

---

## 7. Panduan Vibe Coding (Step-by-Step Prompting Roadmap)

Gunakan tahapan berikut secara berurutan saat berinteraksi dengan AI *coding assistant* Anda agar kode tetap modular dan minim *bug*:

### Aturan Utama (*System Prompt / Guardrails* untuk AI)
> *"Selalu gunakan TypeScript strict, validasi semua form dan server action dengan Zod, gunakan komponen shadcn/ui, jangan pernah menonaktifkan RLS atau menggunakan Supabase Service Role Key di sisi client, dan pisahkan logic database dari komponen UI."*

### Tahapan Eksekusi
* **Fase 1: Inisialisasi & Database (Hari 1-2)**
  * Setup Next.js + Tailwind + `shadcn/ui` + Supabase Client/Server.
  * Jalankan SQL Migration & RLS Policies di Supabase.
  * Buat file `seed.sql` berisi minimal: 1 Super Admin, 2 Ustadz, 2 Kelas, 4 Mapel (2 Umum, 2 Diniyah), 4 Santri, dan 2 Wali Santri untuk keperluan demo.
* **Fase 2: Auth & RBAC Layout (Hari 3-4)**
  * Buat halaman Login dan `middleware.ts` untuk proteksi rute berdasarkan role.
  * Buat *Dashboard Layout* dengan Sidebar yang menunya menyesuaikan role pengguna.
* **Fase 3: Master Data CRUD - Super Admin (Hari 5-7)**
  * Bangun halaman CRUD untuk Kelas, Mata Pelajaran, Santri (termasuk mapping ke Wali), dan Plotting Ustadz Pengampu.
* **Fase 4: Modul Penilaian - Ustadz (Hari 8-10)**
  * Bangun antarmuka pemilihan Kelas & Mapel yang diampu.
  * Buat form input/edit nilai (Harian, UTS, UAS) dengan kalkulasi otomatis nilai akhir dan status KKM.
* **Fase 5: Dasbor Monitoring, Analitik & Export PDF (Hari 11-13)**
  * Bangun dasbor Santri & Wali Santri (Scorecard, Tabel Nilai, Recharts, tombol Export PDF).
  * Bangun dasbor Analitik Super Admin (*Early Warning* santri di bawah KKM).
* **Fase 6: Pengujian RLS, Dokumentasi & Deployment (Hari 14)**
  * Uji seluruh skenario keamanan RLS.
  * Deploy ke Vercel dan lengkapi `README.md`.

---

## 8. Checklist Pengujian & Penyelarasan Rubrik Penilaian

Gunakan tabel ini untuk memastikan proyek Anda mendapatkan nilai maksimal (Skor 4) pada setiap kriteria penilaian:

| Komponen Penilaian (Bobot) | Target Implementasi dalam Proyek Ini | Status |
| :--- | :--- | :---: |
| **1. Arsitektur & Kualitas Kode (20%)** | Struktur folder modular (`app/`, `components/`, `lib/`), TypeScript types, dan *commit history* Git yang rapi per fase. | [ ] |
| **2. Fungsionalitas & Fitur Inti (30%)** | CRUD Master Data lengkap, kalkulasi nilai otomatis, filter semester, grafik analitik, export PDF, serta validasi Zod di client & server. | [ ] |
| **3. Basis Data & Performa (15%)** | Skema relasional ternormalisasi (7 tabel), *Generated Column* (`nilai_akhir`), Indexing, serta file `migrations` & `seed.sql`. | [ ] |
| **4. Keamanan & Autentikasi (15%)** | Login JWT Supabase Auth, Middleware RBAC 4 role, dan pembuktian isolasi data menggunakan PostgreSQL RLS. | [ ] |
| **5. UI/UX & Responsivitas (10%)** | Konsisten menggunakan `shadcn/ui`, responsif di mobile/desktop, ada *Loading Skeleton*, *Toast*, dan *Empty State*. | [ ] |
| **6. Deployment & Dokumentasi (10%)** | Live di Vercel, `README.md` lengkap (cara install, ERD, akun demo per role), dan siap demo skenario uji RLS. | [ ] |

### Skenario Wajib Saat Demo (Pengujian RLS)
1. **Valid Access:** Wali Santri A login $\rightarrow$ berhasil melihat nilai Santri A (`HTTP 200`).
2. **Cross-Tenant Intrusion Test:** Wali Santri A mencoba mengakses URL/API dengan ID Santri B $\rightarrow$ data kosong / akses ditolak oleh RLS.
3. **Role Privilege Escalation Test:** Santri mencoba mengeksekusi *update* nilai $\rightarrow$ ditolak oleh RLS & Middleware.
4. **Ustadz Scope Test:** Ustadz Matematika hanya bisa menginput nilai Matematika di kelas yang diampunya, tidak bisa mengubah nilai Fiqih.