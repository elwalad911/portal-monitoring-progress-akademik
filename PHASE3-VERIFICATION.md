# PHASE 3 — Laporan Verifikasi Data Seeding & Integrasi UI

Dokumen ini mencatat hasil implementasi dan pengujian **PHASE 3: Data Seeding & Migration**
pada project Supabase `bqcdejbzsfrokpebiqup`.

Status: **selesai dan terverifikasi** (seed idempotent, RLS aktif, UI memakai data seed).

---

## 1. Ringkasan

| Aspek | Hasil |
| :--- | :--- |
| Seed data | 7 akun demo, 2 kelas, 6 mapel, 2 santri, 9 plotting pengampu, 11 nilai |
| Idempotensi | Migration `003` dijalankan **2x berturut-turut**, jumlah baris tetap dan tanpa error |
| RLS | Isolasi data per role terbukti (lihat matriks di bagian 4) |
| UI | Semua dashboard role menampilkan data seed; gradebook bisa menyimpan nilai |
| Build produksi | `npm run build` sukses (`Compiled successfully`, 15 halaman) |

Akun demo (password semua: `Password123!`):

| Email | Role | Catatan |
| :--- | :--- | :--- |
| `admin@pesantren.id` | `super_admin` | — |
| `ustadz.ahmad@pesantren.id` | `ustadz` | Nahwu/Fiqih/Tahfidz `1-B`, Nahwu `2-A` |
| `ustadz.siti@pesantren.id` | `ustadz` | Matematika/B. Inggris/IPA `1-B`, Matematika/B. Inggris `2-A` |
| `wali.budi@pesantren.id` | `wali_santri` | Wali Muhammad Zaki |
| `wali.aminah@pesantren.id` | `wali_santri` | Wali Farhan Maulana |
| `santri.zaki@pesantren.id` | `santri` | Muhammad Zaki, `1-B` |
| `santri.farhan@pesantren.id` | `santri` | Farhan Maulana, `2-A` |

---

## 2. Skema Nyata vs Rencana Awal

`SPEC_PHASE3.md` memakai skema yang tidak sama dengan database live. Seed mengikuti skema nyata:

| Rencana spec | Implementasi |
| :--- | :--- |
| Tabel `ustadz` terpisah | Tidak ada — ustadz langsung di `profiles` (`role = 'ustadz'`) |
| Role wali = `wali` | Enum `user_role` memakai `wali_santri` |
| `ustadz_pengampu.mata_pelajaran_id` | Kolom bernama `mapel_id` |
| `akademik_scores.mata_pelajaran_id` | Kolom bernama `mapel_id` + `ustadz_id` (NOT NULL) |
| `nilai_akhir` di-insert manual | **Generated column**, tidak boleh di-insert |
| `insert into auth.users` dengan UUID statis | UUID di-generate, relasi di-resolve lewat email (menghindari bentrok `users_email_partial_key`) |

---

## 3. Migration

Urutan eksekusi dari database kosong:

1. `001_initial_schema.sql` — tabel, enum, trigger `handle_new_user`, generated column.
2. `002_rls_policies.sql` — policy RLS dasar.
3. `004_grants.sql` — `GRANT` tabel untuk role `authenticated`/`service_role`.
   Tanpa ini semua query gagal `42501 permission denied for table ...`.
4. `005_wali_profile_policy.sql` — policy agar wali bisa membaca profil anaknya.
5. `003_seed_data.sql` — seluruh data demo (idempotent).

`003_seed_data.sql` menggunakan:

- Master (`kelas`, `mata_pelajaran`) → `ON CONFLICT (id) DO UPDATE`.
- Akun auth → `INSERT ... WHERE NOT EXISTS (email)`.
- Identitas auth → `NOT EXISTS (user_id, provider)`; kolom `email` pada `auth.identities`
  adalah generated column sehingga tidak diisi.
- `profiles` → `ON CONFLICT (id) DO UPDATE`.
- `santri` → `ON CONFLICT (profile_id) DO UPDATE`.
- `ustadz_pengampu` → `ON CONFLICT (ustadz_id, mapel_id, kelas_id) DO NOTHING`.
- `akademik_scores` → `ON CONFLICT (santri_id, mapel_id, semester) DO UPDATE`.

### Hasil uji idempotensi

Dijalankan 2x pada database yang sudah berisi seed:

| Tabel | Sebelum | Setelah run #1 | Setelah run #2 |
| :--- | ---: | ---: | ---: |
| profiles | 7 | 7 | 7 |
| kelas | 2 | 2 | 2 |
| mata_pelajaran | 6 | 6 | 6 |
| santri | 2 | 2 | 2 |
| ustadz_pengampu | 9 | 9 | 9 |
| akademik_scores | 11 | 11 | 11 |
| auth.users | 7 | 7 | 7 |
| auth.identities | 7 | 7 | 7 |

Tidak ada error pada kedua eksekusi.

---

## 4. Verifikasi RLS (REST API per role)

| Role | Profiles | Scores | Pengampu | Kesimpulan |
| :--- | ---: | ---: | ---: | :--- |
| admin | 7 | 11 | 9 | akses penuh |
| ustadz.ahmad | — | 5 | 4 | hanya mapel/kelas yang diampu |
| ustadz.siti | — | 6 | 5 | hanya mapel/kelas yang diampu |
| santri.zaki | — | 8 | — | hanya nilai sendiri (2 semester) |
| santri.farhan | — | 8 | — | hanya nilai sendiri |
| wali.budi | 1 (anak) | 6 | — | hanya Zaki, semester aktif |
| wali.aminah | 1 (anak) | 3 | — | hanya Farhan |

Uji tulis: `upsert` nilai sebagai ustadz berhasil pada pasangan kelas/mapel yang diampu;
RLS menolak penulisan di luar ampuannya.

---

## 5. Verifikasi UI (data seed, bukan query SQL)

| Halaman | Hasil |
| :--- | :--- |
| `/login` → redirect role | admin → `/admin`, ustadz → `/ustadz`, santri → `/santri`, wali → `/wali` |
| `/admin` | 2 kelas, 6 mapel, 2 santri, 2 ustadz, 9 plotting |
| `/admin/kelas` | tabel berisi `1-B`, `2-A`; tambah `4-D Uji` → muncul; hapus → hilang |
| `/admin/mapel` | 6 mapel tampil; tambah `UJI-01` → muncul; hapus → hilang |
| `/admin/santri` | Zaki (`2025001`, `1-B`, wali Budi), Farhan (`2025002`, `2-A`, wali Aminah) |
| `/admin/pengampu` | 9 baris plotting; tambah Ahmad+Matematika+`2-A` → 10 baris; hapus → 9 baris |
| `/santri` | Zaki: 6 mapel semester Ganjil 2025/2026 (rata-rata 83.97); ganti semester ke Genap 2024/2025 → 2 mapel (rata-rata 82.6) |
| `/wali` | 1 anak (Zaki), rata-rata 83.97, dropdown semester berfungsi |
| `/ustadz` | 2 kelas diampu, 3 mapel, 2 santri tercatat |
| `/ustadz/kelas` | `1-B` (Nahwu, Fiqih, Tahfidz) dan `2-A` (Nahwu) |
| `/ustadz/gradebook` | lihat uji E2E di bawah |

### Uji E2E gradebook

1. Login `ustadz.ahmad@pesantren.id`, klik **Input Nilai** pada kartu Nahwu `1-B`.
2. Halaman terbuka dengan filter terisi otomatis dari URL
   (`?kelas_id=...&mapel_id=...`), semester default `Ganjil 2025/2026`.
3. Dropdown mapel hanya menampilkan mapel yang benar-benar diampu pada kelas terpilih.
4. Ubah nilai Harian menjadi `87` → **Simpan Semua Nilai** → alert sukses, tanpa error console.
5. Database: `akademik_scores` Zaki/Nahwu berubah (`nilai_akhir` dihitung otomatis = 86.10).
6. Nilai dikembalikan ke nilai seed (85/80/90).

### Uji input saat belum ada nilai

1. Hapus sementara nilai Zaki untuk Fiqih `Ganjil 2025/2026`.
2. Buka gradebook `1-B` + Fiqih → baris **Muhammad Zaki tetap tampil** dengan nilai `0`.
3. Isi `71/72/73`, simpan → baris baru dibuat (`nilai_akhir = 72.10`), alert sukses.
4. Jalankan ulang seed → nilai kembali ke `78/75/82`.

> Sebelum perbaikan, tabel hanya menampilkan santri yang **sudah punya nilai**, sehingga kelas/mapel
> tanpa nilai tidak bisa diinput. Sekarang daftar santri (roster) selalu diambil dari tabel `santri`.

---

## 6. Perbaikan Bug yang Ditemukan Saat Verifikasi

1. **Redirect loop `/login`** — `@supabase/ssr@0.3.0` hanya mendukung API cookie
   `get/set/remove`, sedangkan kode memakai `getAll/setAll`. Diperbarui ke `@supabase/ssr@0.12.7`
   dan `src/lib/supabase/server.ts` memakai `cookies()` + `getAll/setAll`.
2. **`42501 permission denied`** — belum ada `GRANT` tabel untuk `authenticated` → dibuat `004_grants.sql`.
3. **Wali tidak bisa membaca profil anak** — ditambahkan `005_wali_profile_policy.sql`.
4. **Sidebar tidak aktif** — halaman fitur dipindah ke route group `(dashboard)` (URL tetap).
5. **Gradebook** — filter mapel per pasangan `(kelas_id, mapel_id)`, semester berupa dropdown,
   roster lengkap, tombol simpan tersedia, dan URL dari dasbor otomatis mengisi filter.
6. **Embed PostgREST tanpa `id`** — statistik ustadz menghitung `undefined`; ditambahkan `id` pada embed.
7. **Format semester tidak konsisten** — diseragamkan ke `Ganjil 2025/2026` (env, seed, gradebook).

---

## 7. Keterbatasan / Catatan

- `SUPABASE_SERVICE_KEY` di `.env.local` masih placeholder. Akibatnya
  **Tambah Santri** dari UI hanya berfungsi untuk akun auth yang sudah ada; pembuatan akun baru
  akan menampilkan pesan yang jelas. Isi service role key bila ingin membuat akun santri dari UI.
- `npm audit` masih melaporkan 3 kerentanan (2 high, 1 critical) pada dependency; belum ditangani
  karena di luar cakupan Phase 3.
