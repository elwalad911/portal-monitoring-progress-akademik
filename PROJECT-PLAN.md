# PROJECT-PLAN.md — Rencana Pengembangan dari Awal hingga Deploy

**Nama Proyek:** Portal Monitoring Progres Akademik Santri (RBAC & RLS)  
**Versi Dokumen:** 1.0  
**Tanggal:** 1 Desember 2026  
**Pengembang:** Muhammad Wildan (NIM: 452024611014 — Teknik Informatika, UNIDA Gontor)  
**Mata Kuliah:** Pemrograman Web Lanjut  
**Status:** Siap Diimplementasikan

---

## 1. Ringkasan Proyek

Project-plan ini merupakan panduan eksekusi lengkap untuk membangun **Portal Monitoring Progres Akademik Santri** dari nol hingga deployment produksi. Dokumen ini dirancang sesuai dengan spesifikasi yang telah ditetapkan dalam:

* `PRD.md` — Product Requirements Document
* `DATABASE.md` — Arsitektur & Skema Basis Data
* `API.md` — Spesifikasi REST API & Data Contract
* `TSD.md` — Technical Specification Document
* `DESIGN.md` — UI/UX Design System & Style Guide
* `AGENT.md` — AI Coding Agent Guidelines
* `README.md` — Panduan Instalasi & Akun Demo

### 1.1 Visi & Misi

| Aspek | Rincian |
|-------|---------|
| **Visi** | Membangun sistem monitoring akademik santri yang aman, terintegrasi, dan real-time berbasis RBAC & PostgreSQL RLS. |
| **Misi** | 1. Sentralisasi data nilai akademik (Umum & Diniyah).<br>2. Isolasi data berbasis peran melalui RLS di level database.<br>3. Transparansi nilai bagi santri dan wali santri.<br>4. Early Warning System bagi pengasuhan. |

### 1.2 Cakupan (In-Scope & Out-of-Scope)

**Di dalam cakupan:**
* Autentikasi JWT via Supabase Auth
* 4 peran pengguna: `super_admin`, `ustadz`, `santri`, `wali_santri`
* CRUD master data (kelas, mata pelajaran, santri, plotting ustadz)
* Input nilai batch (Harian 30%, UTS 30%, UAS 40) dengan kalkulasi otomatis
* Predikat (A/B/C/D) & status ketuntasan (TUNTAS/REMEDIAL)
* Dasbor per role + Early Warning System
* Export rapor PDF
* Middleware RBAC route guard
* PostgreSQL RLS untuk isolasi data

**Di luar cakupan (Strict Out-of-Scope):**
* ❌ Modul Tahfidz Al-Qur'an (Ziadah/Muraja'ah)
* ❌ Modul Mutaba'ah Yaumiyah
* ❌ Sistem Pembayaran / SPP
* ❌ Aplikasi Mobile Native (fokus responsive web only)

---

## 2. Timeline & Fase Pengembangan

Total estimasi waktu: **14 hari (2 minggu)**

| Fase | Durasi | Fokus Utama | Tanggal Target |
|------|--------|-------------|----------------|
| Fase 1 | Hari 1–2 | Inisialisasi & Database | Hari 1–2 |
| Fase 2 | Hari 3–4 | Auth & RBAC Layout | Hari 3–4 |
| Fase 3 | Hari 5–7 | Master Data CRUD (Super Admin) | Hari 5–7 |
| Fase 4 | Hari 8–10 | Modul Penilaian (Ustadz) | Hari 8–10 |
| Fase 5 | Hari 11–13 | Dasbor Monitoring, Analitik & Export PDF | Hari 11–13 |
| Fase 6 | Hari 14 | Pengujian RLS, Dokumentasi & Deploy | Hari 14 |

---

## 3. Detail Tugas per Fase

### Fase 1: Inisialisasi & Database (Hari 1–2)

**Tujuan:** Siapkan struktur proyek, basis data, dan tipe TypeScript.

| No | Tugas | Rincian | Dokumen Referensi | Output |
|----|-------|---------|-------------------|--------|
| 1.1 | Setup Next.js | Inisialisasi Next.js 14/15 App Router + TypeScript strict + Tailwind CSS | PRD.md §2, TSD.md §1 | `src/` struktur folder |
| 1.2 | Setup shadcn/ui | Install shadcn/ui + lucide-react + sonner + recharts | DESIGN.md §5, AGENT.md §2 | Komponen UI dasar |
| 1.3 | Setup Supabase | Konfigurasi Supabase client (browser & server) + environment variables | TSD.md §3.2 | `.env.local`, `src/lib/supabase/` |
| 1.4 | Jalankan Migration 001 | Buat semua tabel, enum, index, trigger (profiles, kelas, mapel, santri, pengampu, scores) | DATABASE.md §3 | Tabel di Supabase |
| 1.5 | Jalankan Migration 002 | Aktifkan RLS + semua kebijakan RLS | DATABASE.md §4 | RLS aktif di semua tabel |
| 1.6 | Jalankan Seed | Isi master data awal (kelas & mata pelajaran) | DATABASE.md §5 | Data dummy awal |
| 1.7 | Generate TypeScript Types | `npx supabase gen types typescript` | DATABASE.md §6.1 | `src/types/database.types.ts` |

**Kriteria Selesai Fase 1:** `npm run dev` berjalan, database terhubung, RLS aktif, types tersedia.

---

### Fase 2: Auth & RBAC Layout (Hari 3–4)

**Tujuan:** Sistem autentikasi, middleware route guard, dan layout dasbor per role.

| No | Tugas | Rincian | Dokumen Referensi | Output |
|----|-------|---------|-------------------|--------|
| 2.1 | Halaman Login | Form login email/password via Supabase Auth | PRD.md §4.1 | `src/app/(auth)/login/` |
| 2.2 | Middleware RBAC | Session refresh + route guard berdasarkan prefix URL (/admin, /ustadz, /santri, /wali) | TSD.md §3.1 | `src/middleware.ts` |
| 2.3 | Dashboard Layout | App shell dengan sidebar & header dinamis per role | DESIGN.md §4.1 | `src/app/(dashboard)/layout.tsx` |
| 2.4 | Role-based Routing | Redirect otomatis ke halaman home sesuai role setelah login | TSD.md §3.1 | Route protection |

**Kriteria Selesai Fase 2:** Login berhasil, middleware mencegah akses rute luar role, layout ditampilkan sesuai role.

---

### Fase 3: Master Data CRUD — Super Admin (Hari 5–7)

**Tujuan:** Manajemen master data lengkap oleh super admin.

| No | Tugas | Rincian | Dokumen Referensi | Output |
|----|-------|---------|-------------------|--------|
| 3.1 | CRUD Kelas | Tambah, edit, hapus, daftar kelas | PRD.md §4.2, API.md §2.2 | `src/app/admin/kelas/` |
| 3.2 | CRUD Mata Pelajaran | Tambah, edit, hapus, daftar mapel (UMUM/DINIYAH) + KKM | PRD.md §4.2, API.md §2.2 | `src/app/admin/mapel/` |
| 3.3 | CRUD Santri | Data santri, NIS, kelas, relasi wali | PRD.md §4.2, API.md §2.2 | `src/app/admin/santri/` |
| 3.4 | Plotting Ustadz Pengampu | Assign ustadz ke mapel & kelas tertentu | PRD.md §4.2, API.md §2.2 | `src/app/admin/pengampu/` |
| 3.5 | Validasi Zod | Skema validasi untuk semua form master data | API.md §3 | `src/lib/validations/` |

**Kriteria Selesai Fase 3:** Super admin dapat melakukan CRUD semua master data, plotting ustadz tersimpan dengan benar.

---

### Fase 4: Modul Penilaian — Ustadz (Hari 8–10)

**Tujuan:** Input dan kelola nilai akademik oleh ustadz pengampu.

| No | Tugas | Rincian | Dokumen Referensi | Output |
|----|-------|---------|-------------------|--------|
| 4.1 | Daftar Kelas & Mapel Diampu | Ustadz hanya melihat kelas & mapel yang ditugaskan | PRD.md §4.3 | `src/app/ustadz/` |
| 4.2 | Form Input Nilai Batch | Input Harian, UTS, UAS per santri dengan preview nilai akhir | PRD.md §4.3, DESIGN.md §5.3 | `src/app/ustadz/gradebook/` |
| 4.3 | Kalkulasi Otomatis | Nilai akhir = (0.3×Harian) + (0.3×UTS) + (0.4×UAS), predikat, status | TSD.md §2.1 | `src/lib/utils/grading.ts` |
| 4.4 | Catatan Evaluasi | Kolom teks opsional dari ustadz | PRD.md §4.3 | Tabel `akademik_scores.catatan` |
| 4.5 | Server Action Upsert | Bulk upsert nilai dengan validasi Zod + revalidatePath | AGENT.md §3, TSD.md §2.3 | `src/lib/actions/` |

**Kriteria Selesai Fase 4:** Ustadz dapat input nilai batch, nilai akhir dihitung otomatis, RLS mencegah input di luar scope.

---

### Fase 5: Dasbor Monitoring, Analitik & Export PDF (Hari 11–13)

**Tujuan:** Dasbor per role, analitik pengasuhan, dan export rapor.

| No | Tugas | Rincian | Dokumen Referensi | Output |
|----|-------|---------|-------------------|--------|
| 5.1 | Dasbor Santri | Scorecard, tabel nilai, grafik perkembangan (read-only sendiri) | PRD.md §4.4, DESIGN.md §5 | `src/app/santri/` |
| 5.2 | Dasbor Wali Santri | Monitoring nilai anak, export rapor PDF | PRD.md §4.4, DESIGN.md §5 | `src/app/wali/` |
| 5.3 | Export Rapor PDF | jspdf + jspdf-autotable, A4 portrait, per kategori mapel | TSD.md §3.3 | `src/lib/pdf/generate-rapor.ts` |
| 5.4 | Dasbor Super Admin | KPI cards, Early Warning System (≥2 mapel di bawah KKM) | PRD.md §4.5, TSD.md §2.2 | `src/app/admin/analytics/` |
| 5.5 | Grafik Recharts | Donut chart, grouped bar chart, line chart tren nilai | DESIGN.md §5.4 | `src/components/charts/` |

**Kriteria Selesai Fase 5:** Semua role memiliki dasbor sesuai hak akses, export PDF berfungsi, Early Warning System terdeteksi.

---

### Fase 6: Pengujian RLS, Dokumentasi & Deploy (Hari 14)

**Tujuan:** Verifikasi keamanan, dokumentasi akhir, dan deployment.

| No | Tugas | Rincian | Dokumen Referensi | Output |
|----|-------|---------|-------------------|--------|
| 6.1 | Uji RLS (5 skenario) | Valid parent access, cross-tenant, privilege escalation, teacher scope | README.md §7, API.md §4 | Hasil uji dokumentasi |
| 6.2 | Verifikasi Build | `npm run build` tanpa error TypeScript | TSD.md §5.1 | Build berhasil |
| 6.3 | Cek Kebocoran Kunci | Pastikan tidak ada `service_role` di kode client | TSD.md §5.3 | Repo bersih |
| 6.4 | Deploy ke Vercel | Push ke GitHub, connect Vercel, set env vars | README.md §5, TSD.md §5.4 | Live URL |
| 6.5 | Lengkapi README | Akun demo, skenario uji, cara install | README.md | `README.md` terupdate |

**Kriteria Selesai Fase 6:** Aplikasi live di Vercel, semua skenario RLS lulus, dokumentasi lengkap.

---

## 4. Matriks Hak Akses per Fase (RBAC)

| Modul | super_admin | ustadz | santri | wali_santri |
|-------|-------------|--------|--------|-------------|
| Login | ✅ | ✅ | ✅ | ✅ |
| Dashboard | ✅ | ✅ | ✅ | ✅ |
| CRUD Kelas | C R U D | R | R | R |
| CRUD Mapel | C R U D | R | R | R |
| CRUD Santri | C R U D | R (kelas diampu) | R (sendiri) | R (anak) |
| Plotting Pengampu | C R U D | - | - | - |
| Input Nilai | C R U D | C R U (mapel diampu) | - | - |
| Lihat Nilai Sendiri | ✅ | ✅ | ✅ (sendiri) | ✅ (anak) |
| Export PDF | ✅ | ✅ | ✅ | ✅ |
| Early Warning | ✅ (global) | - | - | - |

---

## 5. Checklist Kesiapan Sebelum Deploy

Sebelum merge ke production, pastikan semua item berikut terpenuhi:

### 5.1 Kualitas Kode
- [ ] `npm run build` berhasil tanpa error TypeScript (`tsc --noEmit`)
- [ ] Semua form divalidasi dengan Zod (client & server)
- [ ] Tidak ada tipe `any` di kode sumber
- [ ] Semua Server Action memiliki `revalidatePath()` setelah mutasi

### 5.2 Keamanan
- [ ] RLS aktif di semua 6 tabel (profiles, kelas, mata_pelajaran, santri, ustadz_pengampu, akademik_scores)
- [ ] Tidak ada `SUPABASE_SERVICE_ROLE_KEY` di kode client
- [ ] Middleware RBAC melindungi semua rute role (`/admin`, `/ustadz`, `/santri`, `/wali`)
- [ ] Semua 5 skenario uji keamanan lulus (lihat README.md §7)

### 5.3 Basis Data
- [ ] Semua tabel memiliki `updated_at` trigger otomatis
- [ ] `handle_new_user()` trigger sinkronkan `auth.users` ke `profiles`
- [ ] `nilai_akhir` adalah Generated Column (tidak dikirim manual dari client)
- [ ] Index tersedia untuk query performa (santri, kelas, mapel, ustadz, semester)

### 5.4 UI/UX
- [ ] Loading state (skeleton) di semua halaman yang memuat data
- [ ] Empty state ketika data kosong
- [ ] Error handling dengan toast notification (sonner)
- [ ] Responsif di mobile & desktop (tabel input nilai nyaman di HP)

### 5.5 Deployment
- [ ] `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` di Vercel env
- [ ] `NEXT_PUBLIC_APP_NAME` dan `NEXT_PUBLIC_ACTIVE_SEMESTER` di Vercel env
- [ ] Domain custom (opsional) atau bawaan Vercel
- [ ] README.md lengkap (install, akun demo, skenario uji)

---

## 6. Tanggung Jawab & Sumber Daya

| Role | Tanggung Jawab |
|------|----------------|
| **Pengembang Tunggal** | Semua tugas pengembangan (frontend, backend, database, deploy) |
| **AI Coding Assistant** | Bantuan generate kode sesuai pedoman `AGENT.md` |
| **Dosen Pengampu** | Evaluasi dan penilaian akhir sesuai rubrik |

### Sumber Daya yang Diperlukan
* Akun GitHub (repository)
* Akun Supabase (proyek gratis cukup)
* Akun Vercel (deployment)
* Browser untuk pengujian (Chrome/Firefox)
* Postman/cURL (opsional, untuk uji API eksternal)

---

## 7. Risiko & Mitigasi

| Risiko | Dampak | Probabilitas | Mitigasi |
|--------|--------|--------------|----------|
| RLS kebocoran data | Tinggi | Rendah | Uji semua 5 skenario keamanan sebelum deploy |
| Build gagal (TypeScript) | Sedang | Sedang | Jalankan `tsc --noEmit` secara berkala |
| Supabase quota terpenuhi | Rendah | Rendah | Gunakan tier gratis dengan hemat, hapus data test |
| Deploy Vercel gagal | Sedang | Rendah | Periksa env variables, build logs Vercel |
| Terlambat jadwal | Tinggi | Sedang | Ikuti 14 hari fase, prioritaskan fitur inti dulu |

---

## 8. Estimasi Waktu per Tugas (Jam)

| Fase | Tugas | Estimasi (Jam) |
|------|-------|----------------|
| 1 | Setup Next.js + shadcn/ui | 4 |
| 1 | Supabase setup + migration + seed | 6 |
| 2 | Login + middleware RBAC | 6 |
| 2 | Dashboard layout per role | 4 |
| 3 | CRUD Kelas & Mapel | 6 |
| 3 | CRUD Santri & Plotting | 6 |
| 4 | Gradebook input nilai | 8 |
| 4 | Kalkulasi otomatis + validasi | 4 |
| 5 | Dasbor Santri & Wali | 8 |
| 5 | Export PDF rapor | 4 |
| 5 | Dasbor Super Admin + Early Warning | 6 |
| 6 | Pengujian RLS + dokumentasi | 6 |
| 6 | Deploy ke Vercel | 2 |
| **Total** | | **70 jam** |

---

## 9. Referensi Dokumen Pendukung

Semua dokumen di bawah ini menjadi *single source of truth* selama pelaksanaan project-plan ini:

| File | Fungsi |
|------|--------|
| `PRD.md` | Kebutuhan produk, matriks RBAC, skema SQL inti |
| `DATABASE.md` | ERD, kamus data, DDL lengkap, RLS policies, seed.sql |
| `API.md` | Endpoint REST API, skema Zod, format respons JSON |
| `TSD.md` | Algoritma nilai akhir, Early Warning, middleware RBAC, error handling |
| `DESIGN.md` | Palet warna, tipografi, layout, prompt Google Stitch AI |
| `AGENT.md` | Aturan AI coding agent, stack wajib, standar keamanan |
| `README.md` | Panduan instalasi, akun demo, skenario uji keamanan |

---

## 10. Catatan Akhir

Project-plan ini dibuat berdasarkan semua spesifikasi yang sudah ada di repositori. Selama pelaksanaan, selalu rujuk ke file-file di atas sebagai referensi utama. Jika ada perubahan skema basis data, buat file migrasi SQL baru terlebih dahulu dan jangan mengarang nama kolom/tabel di luar `supabase/migrations/`.

**Semangat mengerjakan UTS! 🚀**
