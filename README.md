# 🎓 Portal Monitoring Progres Akademik Santri (RBAC & RLS)

![Next.js](https://img.shields.io/badge/Next.js-App_Router-black?style=flat-square&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-blue?style=flat-square&logo=typescript)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL_%26_RLS-3ECF8E?style=flat-square&logo=supabase)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-shadcn%2Fui-38B2AC?style=flat-square&logo=tailwind-css)

Platform aplikasi web terintegrasi untuk mengelola, mencatat, dan memantau capaian akademik santri (mata pelajaran Umum dan Diniyah/Kitab) secara *real-time*. Sistem ini dirancang menggunakan arsitektur **Role-Based Access Control (RBAC)** 4 tingkat yang diamankan langsung di lapisan basis data melalui **PostgreSQL Row Level Security (RLS)**.

> **Catatan Akademik:** Proyek ini disusun untuk memenuhi tugas mata kuliah **Pemrograman Web Lanjut** — Program Studi Informatika, **Universitas Darussalam Gontor (UNIDA Gontor)**.

---

## ✨ Fitur Utama

### 1. Keamanan Berlapis (RBAC + PostgreSQL RLS)
* **Autentikasi JWT:** Manajemen sesi aman menggunakan Supabase Auth (`@supabase/ssr`).
* **Edge Middleware Route Guard:** Isolasi navigasi rute URL (`/admin`, `/ustadz`, `/santri`, `/wali`) sesuai peran pengguna.
* **Database-Level Isolation (RLS):** Kebijakan keamanan ditegakkan langsung pada engine PostgreSQL—memastikan Wali Santri hanya dapat membaca data nilai anak kandungnya, dan Ustadz hanya dapat mengelola nilai pada kelas/mata pelajaran yang diampunya.

### 2. Fitur Berdasarkan Peran Pengguna (*Roles*)
* **👑 Super Admin (`super_admin` / Pengasuhan):**
  * Manajemen Master Data (Kelas, Tahun Ajaran, Mata Pelajaran Umum & Diniyah beserta KKM).
  * Manajemen Data Santri & pemetaan relasi akun Wali Santri.
  * Plotting penugasan Ustadz Pengampu per kelas & mata pelajaran.
  * Dasbor Analitik Global & **Early Warning System** (deteksi otomatis santri dengan nilai di bawah KKM).
* **👨‍🏫 Ustadz Pengampu (`ustadz`):**
  * Daftar kelas dan mata pelajaran yang diampu.
  * **Batch Gradebook Input:** Pengisian nilai Harian (30%), UTS (30%), dan UAS (40%) secara massal per kelas.
  * Kalkulasi otomatis **Nilai Akhir** (via PostgreSQL *Generated Column*), Predikat (`A/B/C/D`), dan status ketuntasan (`TUNTAS` / `REMEDIAL`).
* **🎒 Santri (`santri`):**
  * Akses *Read-Only* untuk memantau riwayat nilai semester, grafik perkembangan akademik, dan catatan evaluasi dari ustadz.
* **👪 Wali Santri (`wali_santri`):**
  * Akses *Read-Only* khusus memantau capaian akademik putra/putrinya secara transparan (*Scorecard*, rincian nilai per kategori, dan grafik perbandingan KKM).
  * **Export Rapor PDF:** Unduh transkrip hasil belajar resmi dalam format PDF siap cetak.

---

## 🛠️ Tech Stack

* **Frontend & Backend Framework:** Next.js 16 (App Router) + React 19 + TypeScript
* **Styling & Komponen UI:** Tailwind CSS, `shadcn/ui`, `lucide-react`
* **Visualisasi Grafik:** Recharts
* **Database, Auth & Security:** Supabase (PostgreSQL, Supabase Auth, Row Level Security)
* **Validasi Skema:** Zod 4 + React Hook Form
* **PDF Generator:** `jspdf` + `jspdf-autotable`
* **Deployment:** Vercel + Supabase Cloud

---

## 📂 Struktur Proyek

```text
├── src/
│   ├── app/
│   │   ├── (auth)/login/              # Halaman Autentikasi
│   │   ├── (dashboard)/
│   │   │   ├── layout.tsx             # App Shell (Sidebar & Header dinamis per Role)
│   │   │   ├── admin/                 # Modul Super Admin & Early Warning
│   │   │   ├── ustadz/                # Modul Input Nilai Ustadz
│   │   │   ├── santri/                # Modul Transkrip Santri
│   │   │   └── wali/                  # Modul Monitoring Wali Santri
│   │   └── api/                       # (opsional) route handler bila ditambahkan
│   ├── components/
│   │   ├── ui/                        # Komponen dasar shadcn/ui
│   │   └── shared/                    # DataTable, EmptyState, LoadingSkeleton
│   ├── lib/
│   │   ├── actions/                   # Next.js Server Actions (CRUD & Validasi Zod)
│   │   ├── supabase/                  # Supabase client, server SSR & database.types.ts
│   │   ├── validations/               # Skema validasi input Zod
│   │   ├── analytics/                 # (dipakai halaman admin/analytics)
│   │   ├── pdf/                       # Generator Transkrip Rapor PDF
│   │   └── utils/                     # Helper kalkulasi predikat & semester
│   └── proxy.ts                       # Route guard RBAC (pengganti middleware Next 16)
├── supabase/
│   ├── migrations/
│   │   ├── 001_initial_schema.sql     # DDL Tabel, Trigger Auth, & Generated Columns
│   │   ├── 002_rls_policies.sql       # Kebijakan Row Level Security (RLS)
│   │   ├── 003_seed_data.sql          # Seed data demo (idempotent, akun & nilai)
│   │   ├── 004_grants.sql             # GRANT tabel untuk role authenticated
│   │   └── 005_wali_profile_policy.sql# Policy wali membaca profil anak
│   └── seed.sql                       # (deprecated) penunjuk ke 003_seed_data.sql
├── PRD.md   # Product Requirements Document
├── DATABASE.md                        # Dokumentasi ERD & Kamus Data
├── API.md               # Kontrak REST API & Format JSON
├── TSD.md                             # Technical Specification Document
└── DESIGN.md                     # Pedoman Desain UI/UX
```

---

## 🚀 Panduan Instalasi & Menjalankan Lokal

### 1. Prasyarat
* Node.js versi `20.9` atau lebih baru (dibutuhkan Next.js 16)
* Akun dan proyek aktif di [Supabase](https://supabase.com)

### 2. Clone Repositori & Install Dependencies
```bash
git clone https://github.com/username-anda/portal-akademik-santri.git
cd portal-akademik-santri
npm install
```

### 3. Konfigurasi Database Supabase
1. Buka **SQL Editor** di Dashboard Supabase Anda.
2. Jalankan isi file `supabase/migrations/001_initial_schema.sql` untuk membuat tabel, indeks, *generated column*, dan *trigger*.
3. Jalankan isi file `supabase/migrations/002_rls_policies.sql` untuk mengaktifkan keamanan **Row Level Security (RLS)**.
4. Jalankan `supabase/migrations/004_grants.sql` agar role `authenticated` punya akses tabel (tanpa ini muncul error `42501 permission denied`).
5. Jalankan `supabase/migrations/005_wali_profile_policy.sql` agar wali dapat membaca profil anaknya.
6. Jalankan `supabase/migrations/003_seed_data.sql` untuk mengisi seluruh data demo (kelas, mapel, akun auth, santri, pengampu, dan nilai).

> Seed `003_seed_data.sql` bersifat **idempotent** dan aman dijalankan ulang. File ini juga membuat akun demo langsung di `auth.users`, jadi tidak perlu registrasi manual.

### 4. Konfigurasi Environment Variables
Salin contoh environment atau buat file `.env.local` di root proyek:
```env
NEXT_PUBLIC_SUPABASE_URL=https://<PROJECT_REF>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<SUPABASE_ANON_KEY>

NEXT_PUBLIC_APP_NAME="Portal Monitoring Akademik Santri"
NEXT_PUBLIC_ACTIVE_SEMESTER="Ganjil 2025/2026"

# Opsional — hanya dibutuhkan bila Super Admin membuat akun santri baru dari UI.
# Tanpa key ini, santri hanya bisa ditambahkan untuk akun yang sudah terdaftar.
SUPABASE_SERVICE_KEY=<SUPABASE_SERVICE_ROLE_KEY>
```

### 5. Jalankan Server Pengembangan
```bash
npm run dev
```
Buka browser dan akses `http://localhost:3000`.

Perintah bantu:

```bash
npm run typecheck   # cek TypeScript tanpa emit
npm run build       # build produksi
```

### 6. Tipe Database
Tipe TypeScript untuk skema Supabase tersedia di `src/lib/supabase/database.types.ts` dan sudah dipakai oleh client browser/server.

Untuk membuat ulang setelah migrasi skema (butuh akses token Supabase):

```bash
npx supabase login
npx supabase gen types typescript --project-id <PROJECT_REF> > src/lib/supabase/database.types.ts
```

Tanpa akses token, file tersebut dapat diperbarui manual mengikuti struktur tabel di `001_initial_schema.sql`.

---

## 🔐 Akun Demo & Skenario Pengujian Keamanan (RLS)

Untuk keperluan evaluasi dan demonstrasi sistem, gunakan kredensial akun uji berikut (password default: `Password123!`):

| Peran (`Role`) | Email Login | Ruang Lingkup Akses |
| :--- | :--- | :--- |
| **Super Admin** | `admin@pesantren.id` | Akses penuh seluruh master data, plotting guru, & dasbor global. |
| **Ustadz** | `ustadz.ahmad@pesantren.id` | Mengampu *Nahwu*, *Fiqih*, *Tahfidz* di `1-B` dan *Nahwu* di `2-A`. |
| **Ustadz** | `ustadz.siti@pesantren.id` | Mengampu *Matematika*, *Bahasa Inggris*, *IPA* di `1-B` dan *Matematika*, *Bahasa Inggris* di `2-A`. |
| **Wali Santri** | `wali.budi@pesantren.id` | Orang tua dari **Muhammad Zaki** (hanya dapat melihat nilai Zaki). |
| **Wali Santri** | `wali.aminah@pesantren.id` | Orang tua dari **Farhan Maulana** (hanya dapat melihat nilai Farhan). |
| **Santri A** | `santri.zaki@pesantren.id` | Melihat nilai diri sendiri (*Read-Only*), kelas `1-B`. |
| **Santri B** | `santri.farhan@pesantren.id` | Santri lain di kelas `2-A` (untuk uji isolasi data antar-user). |

### Skenario Uji Keamanan yang Divalidasi:
1. **Valid Parent Access:** Login sebagai `wali.budi@pesantren.id` $\rightarrow$ Sistem menampilkan nilai **Muhammad Zaki** (`HTTP 200`).
2. **Cross-Tenant Intrusion Test:** `wali.budi@pesantren.id` mencoba mengakses ID milik **Farhan** melalui URL maupun endpoint `/api/scores?santri_id=<ID_FARHAN>` $\rightarrow$ PostgreSQL RLS mengembalikan array kosong `[]` (data terlindungi).
3. **Privilege Escalation Prevention:** Login sebagai `santri.zaki@pesantren.id` lalu mencoba mengakses rute `/admin` atau mengirim `POST /api/scores/upsert` $\rightarrow$ Ditolak oleh Middleware (`307 Redirect`) dan RLS (`403 Forbidden`).
4. **Teacher Scope Restriction:** `ustadz.ahmad@pesantren.id` mencoba mengubah nilai mata pelajaran yang bukan ampuannya $\rightarrow$ Transaksi ditolak oleh kebijakan RLS (`403 Forbidden`).

---

## 📚 Dokumentasi Teknis Lengkap

Seluruh dokumen spesifikasi rekayasa perangkat lunak tersedia di dalam repositori ini:
* [`PRD.md`](./PRD.md) — *Product Requirements Document*
* [`DATABASE.md`](./DATABASE.md) — *ERD, Kamus Data, DDL, & Skema RLS*
* [`API.md`](./API.md) — *Spesifikasi Endpoint REST API & Validasi Zod*
* [`TSD.md`](./TSD.md) — *Technical Specification Document (Algoritma & Middleware)*
* [`DESIGN.md`](./DESIGN.md) — *UI/UX Design System & Panduan Visual*
* [`AGENT.md`](./AGENT.md) — *System Rules & Guardrails untuk AI Coding Agent*

---

## 👨‍💻 Informasi Pengembang

* **Nama:** Muhammad Wildan
* **NIM:** 452024611014
* **Program Studi:** Teknik Informatika — Universitas Darussalam Gontor
* **Tahun:** 2026