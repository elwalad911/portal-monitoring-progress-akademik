# AGENT.md — AI Coding Agent Guidelines

Dokumen ini adalah pedoman wajib (*system rules*) untuk AI Coding Agent dalam membangun **Portal Monitoring Progres Akademik Santri**. Patuhi seluruh aturan arsitektur, keamanan, dan batasan ruang lingkup di bawah ini sebelum menulis atau memodifikasi kode.

---

## 1. Konteks Proyek & Batasan Ruang Lingkup (Strict Scope)

* **Tujuan:** Membangun aplikasi web monitoring progres akademik santri berbasis **Role-Based Access Control (RBAC)** 4 peran (`super_admin`, `ustadz`, `santri`, `wali_santri`) dengan isolasi data menggunakan **Supabase PostgreSQL Row Level Security (RLS)**.
* **Sumber Kebenaran Utama:** Selalu rujuk file `PRD.md` untuk skema database, matriks RBAC, dan spesifikasi fitur. Untuk skema basis data lengkap dan kebijakan RLS, rujuk `DATABASE.md`.
* **STRICT OUT-OF-SCOPE (Dilarang Dibuat):**
  * ❌ JANGAN pernah membuat fitur, tabel, atau UI terkait **Tahfidz Al-Qur'an** (Ziadah/Muraja'ah).
  * ❌ JANGAN pernah membuat fitur, tabel, atau UI terkait **Mutaba'ah Yaumiyah** (Ibadah/Kedisiplinan).
  * ❌ JANGAN membuat modul Pembayaran/SPP.

---

## 2. Tech Stack & Library Wajib

Gunakan *stack* berikut secara konsisten. Jangan menambahkan library eksternal baru tanpa persetujuan user:

* **Framework:** Next.js (App Router) + React + TypeScript (`strict: true`)
* **Styling:** Tailwind CSS + `shadcn/ui` + `lucide-react`
* **Database & Auth:** Supabase (`@supabase/ssr` & `@supabase/supabase-js`)
* **Form & Validasi:** `react-hook-form` + `zod` + `@hookform/resolvers`
* **Visualisasi Data:** `recharts`
* **Notifikasi:** `sonner` (Toast)
* **Export PDF:** `jspdf` + `jspdf-autotable` (atau `react-to-print`)

---

## 3. Aturan Arsitektur & Struktur Folder

Pisahkan logika bisnis, akses database, validasi, dan komponen UI dengan rapi:

```text
src/
├── app/
│   ├── (auth)/login/         # Autentikasi
│   ├── (dashboard)/          # Protected routes (admin, ustadz, santri, wali)
│   └── api/                  # Route Handlers (hanya jika diperlukan)
├── components/
│   ├── ui/                   # Komponen dasar shadcn/ui (jangan modifikasi logic bisnis di sini)
│   ├── shared/               # Komponen reusable (DataTable, EmptyState, PageHeader)
│   └── charts/               # Komponen grafik Recharts
├── lib/
│   ├── actions/              # Next.js Server Actions (mutasi data + validasi Zod)
│   ├── supabase/             # client.ts, server.ts, database.types.ts
│   ├── validations/          # Skema Zod per modul
│   └── utils.ts              # Helper murni (kalkulasi predikat, format tanggal)
└── types/
    └── database.types.ts     # Tipe TypeScript dari skema Supabase
```

* **Server Components First:** Gunakan React Server Components (RSC) secara default untuk *fetching* data. Gunakan `'use client'` hanya untuk komponen interaktif (form, modal, chart, filter interaktif).
* **Mutasi Data:** Gunakan **Next.js Server Actions** di dalam `src/lib/actions/` untuk operasi Create, Update, dan Delete, lalu panggil `revalidatePath()` setelah mutasi berhasil.

---

## 4. Aturan Keamanan & Basis Data (CRITICAL)

Keamanan adalah komponen penilaian utama. Pelanggaran pada poin ini tidak dapat ditoleransi:

1. **DILARANG Bypass RLS:** Jangan pernah menonaktifkan RLS atau menggunakan `SUPABASE_SERVICE_ROLE_KEY` pada kode *client-side* maupun query standar pengguna. Semua query harus berjalan menggunakan session JWT pengguna yang sedang login.
2. **Validasi Ganda (Client & Server):** Setiap input form wajib divalidasi dengan **Zod** di sisi client (`react-hook-form`) DAN divalidasi ulang di dalam Server Action sebelum dikirim ke Supabase.
3. **Proteksi Rute (Proxy RBAC):** Pastikan `src/proxy.ts` (pengganti `middleware.ts` di Next.js 16) selalu memeriksa sesi aktif dan mencocokkan `role` pengguna dengan prefix URL (`/admin`, `/ustadz`, `/santri`, `/wali`).
4. **Kalkulasi Nilai:**
   * Nilai akhir dihitung di database (*Generated Column*): $\text{Nilai Akhir} = (0.3 \times \text{Harian}) + (0.3 \times \text{UTS}) + (0.4 \times \text{UAS})$.
   * Jangan mengirim kolom `nilai_akhir` secara manual pada query `INSERT` atau `UPDATE` ke tabel `akademik_scores`.
5. **Integritas Skema:** Jangan mengarang nama kolom atau tabel baru yang tidak ada di `supabase/migrations/`. Jika butuh perubahan skema, buat file migrasi SQL baru terlebih dahulu dan minta konfirmasi user.

---

## 5. Standar UI/UX & Kualitas Kode

* **TypeScript Strict:** Dilarang menggunakan tipe `any`. Definisikan interface/type secara eksplisit atau gunakan tipe dari `database.types.ts`.
* **State Handling Wajib:** Setiap halaman/komponen yang memuat data wajib memiliki:
  1. **Loading State:** Gunakan `loading.tsx` atau komponen `Skeleton` dari `shadcn/ui`.
  2. **Empty State:** Tampilkan pesan dan ikon yang jelas jika data kosong.
  3. **Error Handling:** Tangani error Supabase secara *graceful* dan tampilkan via `toast.error()`.
* **Responsivitas (Mobile-First):** Pastikan tabel input nilai untuk `ustadz` dan rapor untuk `wali_santri` nyaman digunakan di layar *mobile* (gunakan `overflow-x-auto` atau tampilan *card* di layar kecil).
* **Tema Warna:** Gunakan palet warna akademis yang bersih (Primary: Emerald/Teal, Background: Slate/White).

---

## 6. Alur Kerja AI Agent (Operational Workflow)

Saat menerima perintah dari user, ikuti langkah berikut:

1. **Pahami & Rencanakan:** Sebelum menulis banyak file, sebutkan secara singkat file apa saja yang akan dibuat atau diubah.
2. **Eksekusi Modular:** Buat kode secara bertahap dan fokus pada satu modul/fitur per iterasi agar mudah diuji.
3. **Verifikasi Mandiri:** Setelah mengedit kode, pastikan tidak ada *import* yang rusak, tipe TypeScript sesuai, dan tidak ada kebocoran *secret key*.
4. **Panduan Git:** Jika diminta membuat pesan commit, gunakan format *Conventional Commits* (contoh: `feat(ustadz): add academic score input form with zod validation`, `fix(rls): restrict wali_santri select policy`).