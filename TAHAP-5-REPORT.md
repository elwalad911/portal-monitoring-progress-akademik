# Laporan Tahap 5 — Database Types & Dependency Hardening

**Proyek:** Portal Monitoring Progres Akademik Santri  
**Tanggal:** 8 Desember 2026  
**Lingkup:** Generate tipe database, integrasi tipe ke client, upgrade dependency & keamanan  
**Status:** ✅ Selesai (tanpa deploy Vercel, sesuai arahan)

---

## 1. Ringkasan Hasil

| Item | Sebelum | Sesudah |
| :--- | :--- | :--- |
| Tipe database | Tidak ada, query bertipe `any` | `database.types.ts` lengkap + generic di client |
| `npm audit` | 6 kerentanan (4 high, 2 critical) | **0 kerentanan** |
| Next.js | 14.2.5 | **16.5.0** |
| React | 18.3.1 | **19.3.1** |
| Zod | 3.23.8 | **4.6.7** |
| jsPDF | 2.5.2 | **4.2.1** |
| jspdf-autotable | 3.8.4 | **5.0.9** |
| Typecheck | manual | `npm run typecheck` |
| Build | 16 route | 17 route, sukses |

---

## 2. Tipe Database

### 2.1 File baru

`src/lib/supabase/database.types.ts`

Dibuat dari introspeksi skema live project `bqcdejbzsfrokpebiqup` (information_schema + pg_enum + foreign key), bukan menebak dari dokumen. Isi:

- 6 tabel: `profiles`, `kelas`, `mata_pelajaran`, `santri`, `ustadz_pengampu`, `akademik_scores`.
- Setiap tabel punya `Row`, `Insert`, `Update`, dan `Relationships` (nama constraint + kolom referensi).
- Enum: `user_role`, `mapel_kategori`.
- `nilai_akhir` **tidak ada di `Insert`/`Update`** karena generated column.
- Kolom nullable dimodelkan sebagai `| null`; kolom ber-default opsional di `Insert`.
- Helper type: `Tables<>`, `TablesInsert<>`, `TablesUpdate<>`, `Enums<>`.

### 2.2 Integrasi

- `src/lib/supabase/client.ts` → `createBrowserClient<Database>(...)`.
- `src/lib/supabase/server.ts` → `createSupabaseServerClient<Database>(...)`.

Efeknya query kini divalidasi compiler (nama tabel, kolom, enum). Penyesuaian yang diperlukan:

- `login/page.tsx`: guard `if (!user)` sebelum query profil (sebelumnya `user?.id`).
- `santri`, `ustadz`, `ustadz/kelas`, `ustadz/gradebook`: `user?.id ?? ""` pada `.eq()`.
- `KelasRow.created_at` dan `MapelRow.created_at` menjadi `string | null` mengikuti skema.

---

## 3. Upgrade Dependency

### 3.1 Paket yang diubah

| Paket | Versi lama | Versi baru | Alasan |
| :--- | :--- | :--- | :--- |
| `next` | 14.2.5 | 16.5.0 | Menutup CVE critical (middleware bypass, RCE image optimizer, dll.) |
| `react` / `react-dom` | 18.3.1 | 19.3.1 | Kompatibilitas Next 16 |
| `@types/react` / `@types/react-dom` | 18.3.x | 19.3.x | Mengikuti React 19 |
| `zod` | 3.23.8 | 4.6.7 | Menutup advisory memory exhaustion |
| `@hookform/resolvers` | 3.9.0 | 7.0.12 | Dukungan Zod 4 |
| `react-hook-form` | 7.53.0 | 7.93.0 | Kompatibilitas resolver 7 |
| `jspdf` | 2.5.2 | 4.2.1 | Menutup CVE critical/ high (LFI, PDF injection, ReDoS) |
| `jspdf-autotable` | 3.8.4 | 5.0.9 | Kompatibilitas jsPDF 4 |

Hasil akhir: `npm audit` → **found 0 vulnerabilities**.

### 3.2 Perubahan breaking yang ditangani

**a. `cookies()` menjadi async (Next 15/16)**

- `createServerClient()` di `src/lib/supabase/server.ts` sekarang `async` dan memakai `await cookies()`.
- Semua pemanggil di server component di-`await`.
- `db()` di `src/lib/actions/master.ts` dan `scores.ts` menjadi async; seluruh pemanggilan disesuaikan.

**b. `middleware.ts` → `proxy.ts`**

- Next 16 menandai konvensi `middleware` deprecated.
- File dipindah ke `src/proxy.ts`, fungsi `middleware` diganti `proxy`, isi & matcher tetap.
- Tidak ada lagi warning build.

**c. Zod 4: `.uuid()` terlalu ketat**

- Zod 4 memvalidasi UUID menurut RFC (versi + variant). ID seed seperti `22222222-2222-2222-2222-222222222201` bukan UUID RFC valid sehingga **semua penyimpanan nilai gagal** dengan pesan “Validasi gagal”.
- Solusi: gunakan `.guid()` (menerima format 8-4-4-4-12 apa pun) di `src/lib/validations/master.ts` dan `scores.ts`.
- Dibuktikan: `uuid(seed) = false`, `guid(seed) = true`.

**d. Zod 4: `required_error` dihapus**

- Opsi enum `required_error` diganti `message` pada `mapelSchema`.

**e. Penyesuaian otomatis Next**

- `tsconfig.json`: `jsx` menjadi `react-jsx`, include `.next/dev/types/**/*.ts`.
- `next-env.d.ts` diperbarui.
- Next 16 membuat `AGENTS.md` berisi aturan agen; file dibiarkan (belum di-commit).

### 3.3 Script npm

- `lint` dihapus karena `next lint` sudah tidak ada di Next 16 dan proyek belum punya konfigurasi ESLint.
- Ditambahkan `"typecheck": "tsc --noEmit"`.

---

## 4. Verifikasi

### 4.1 Quality gate

| Pemeriksaan | Hasil |
| :--- | :--- |
| `npm run typecheck` | ✅ Bersih |
| `npm run build` | ✅ Sukses, 17 route |
| `npm audit` | ✅ 0 kerentanan |
| Data seed setelah pengujian | ✅ Utuh (profiles 7, santri 2, scores 11) |

### 4.2 Uji runtime pasca-upgrade

| Skenario | Hasil |
| :--- | :--- |
| Login `admin@pesantren.id` | ✅ masuk `/admin` |
| Login `wali.budi@pesantren.id` | ✅ masuk `/wali` |
| Login `ustadz.ahmad@pesantren.id` | ✅ masuk `/ustadz` |
| Login `santri.zaki@pesantren.id` | ✅ masuk `/santri` |
| Akses `/admin` tanpa login | ✅ redirect `/login` |
| Santri membuka `/admin` | ✅ redirect `/santri` (proxy RBAC) |
| `/santri/grafik` | ✅ chart tampil |
| `/wali/rapor` + Unduh PDF | ✅ file `Rapor_muhammad-zaki_ganjil-2025-2026.pdf` terunduh, tanpa error |
| `/ustadz/kelas` (server component + async cookies) | ✅ tampil |
| Gradebook simpan nilai `87` | ✅ alert sukses, DB `nilai_akhir` 86.10 |
| Kembalikan nilai `85` | ✅ DB kembali 85.50 |
| Console error halaman admin | ✅ tidak ada |

Catatan: pengujian CRUD admin (create/update/delete) dari tahap 4 diulang pada level validasi & halaman; ID seed kini lolos validasi berkat `.guid()`.

---

## 5. Dokumentasi yang Diperbarui

- `README.md`
  - Tech stack: Next.js 16 + React 19 + Zod 4.
  - Prasyarat Node.js `20.9+`.
  - Perintah `npm run typecheck`.
  - Bagian baru “Tipe Database” + cara regenerate via Supabase CLI.
  - Struktur proyek: `src/proxy.ts`, `database.types.ts`.
- `AGENT.md`: referensi middleware diganti proxy, path types.
- `TSD.md`: catatan migrasi middleware → proxy.
- `.gitignore`: tambah `supabase/.temp/`.

---

## 6. Catatan & Batasan

1. **Deploy Vercel tidak dilakukan** sesuai instruksi; tahap 5 berhenti di kesiapan build.
2. **Regenerasi tipe otomatis** memerlukan `SUPABASE_ACCESS_TOKEN` / `npx supabase login`. Tanpa token, file tipe diperbarui manual dari skema.
3. **`SUPABASE_SERVICE_KEY`** di `.env.local` masih placeholder; pembuatan akun auth santri baru dari UI belum bisa (tidak berubah dari fase sebelumnya).
4. **ESLint belum dikonfigurasi**; sebagai gantinya tersedia `typecheck`. Bisa ditambahkan `eslint` + `eslint-config-next` bila diinginkan.
5. Node.js proyek saat ini: v24.16.0 (memenuhi syarat Next 16).
6. `AGENTS.md` hasil generate Next 16 masih untracked; boleh di-commit agar working tree bersih.

---

## 7. Status Akhir Prioritas

| Prioritas | Fitur | Status |
| :---: | :--- | :---: |
| 1 | Analitik & Early Warning | ✅ |
| 2 | Export Rapor PDF | ✅ |
| 3 | Grafik Recharts | ✅ |
| 4 | Edit CRUD admin | ✅ |
| 5 | DB types + dependency hardening | ✅ |
| — | Deploy Vercel | ⏸️ Sesuai arahan, belum |
