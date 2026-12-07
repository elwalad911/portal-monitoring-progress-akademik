# Laporan Implementasi Prioritas 4 — Edit Master Data

**Proyek:** Portal Monitoring Progres Akademik Santri  
**Tanggal:** 7 Desember 2026  
**Lingkup:** Tombol Edit pada CRUD admin (Kelas, Mata Pelajaran, Santri)  
**Status:** ✅ Selesai & terverifikasi di browser

---

## 1. Ringkasan

Sebelumnya CRUD admin baru berjalan C-R-D (Create, Read, Delete). Server action `updateKelas`, `updateMapel`, dan `updateSantri` sudah ada tetapi tidak bisa dipicu dari UI. Sekarang setiap baris tabel memiliki tombol **Edit** yang membuka modal terisi data lama, dan form yang sama dipakai untuk tambah/edit.

| Halaman | Tombol Edit | Modal prefilled | Simpan perubahan | Kembalikan data |
| :--- | :---: | :---: | :---: | :---: |
| `/admin/kelas` | ✅ | ✅ | ✅ | ✅ |
| `/admin/mapel` | ✅ | ✅ | ✅ | ✅ |
| `/admin/santri` | ✅ | ✅ | ✅ | ✅ |

---

## 2. Perubahan Kode

### 2.1 `src/components/shared/data-table.tsx`

- Properti baru `onEdit?: (row: T) => void`.
- Kolom **Aksi** kini muncul bila `onEdit` atau `onDelete` tersedia.
- Tombol **Edit** (biru) dan **Hapus** (merah) tampil berdampingan; konfirmasi hapus dua langkah tetap dipertahankan.

### 2.2 `src/app/(dashboard)/admin/kelas/page.tsx`

- State `editingRow` di parent.
- `KelasForm` menerima `editRow` + `onCloseEdit`.
- Saat `editRow` berubah, form otomatis terisi `nama_kelas`, `tingkat`, `tahun_ajaran` dan modal terbuka.
- Helper `closeForm()` menutup modal dan membersihkan state edit (dipakai oleh Simpan sukses maupun Batal).

### 2.3 `src/app/(dashboard)/admin/mapel/page.tsx`

- Pola sama dengan kelas: `editRow`, `onCloseEdit`, prefilled `kode_mapel`, `nama_mapel`, `kategori`, `kkm`.

### 2.4 `src/app/(dashboard)/admin/santri/page.tsx`

- `SantriRow` ditambah `kelas_id` dan `wali_profile_id` agar form edit bisa terisi benar.
- `SantriForm` menerima `editRow` + `onCloseEdit`.
- Modal edit memuat NIS, nama, email, kelas, dan wali.
- **Email dikunci saat mode edit** dengan keterangan *“Email akun tidak dapat diubah dari halaman ini.”* — mencegah ketidaksesuaian antara `profiles.email` dan `auth.users.email`.
- Field email pada mode edit mengirim nilai lama (tidak berubah), sehingga update profil tetap aman.

---

## 3. Bukti Verifikasi UI

Login `admin@pesantren.id`.

### 3.1 Kelas

1. Klik **Edit** pada baris `2-A`.
2. Modal “Edit Kelas” muncul dengan nilai `2-A`, tingkat `2`, tahun `2025/2026`.
3. Ubah tingkat `2 → 11` → **Simpan** → baris berubah menjadi tingkat `11`, modal tertutup.
4. Klik **Edit** lagi → nilai terisi `11` → ubah kembali `2` → **Simpan** → baris kembali `2`.

### 3.2 Mata Pelajaran

1. Klik **Edit** pada `UMM-MTK01` (Matematika).
2. Modal terisi `UMM-MTK01`, kategori `UMUM`, KKM `70`.
3. Ubah KKM `70 → 71` → **Simpan** → baris menampilkan `71`.
4. Kembalikan ke `70`.
5. Sempat terjadi salah-klik saat pengujian yang mengubah `UMM-ING01` dari `72 → 70`; sudah dikembalikan ke `72` dan diverifikasi lewat SQL.

### 3.3 Santri

1. Klik **Edit** pada `2025001` (Muhammad Zaki).
2. Modal “Edit Santri” terisi NIS, nama, email (disabled), kelas `1-B`, wali `Budi Santoso`.
3. Ubah kelas `1-B → 2-A` → **Simpan** → baris menampilkan kelas `2-A`.
4. Klik **Edit** lagi → kelas terisi `2-A` → ubah kembali `1-B` → **Simpan** → baris kembali `1-B`.
5. Uji tombol **Batal**: modal terbuka lalu tertutup tanpa menyimpan.

### 3.4 Verifikasi data setelah pengujian (SQL)

```text
kelas   : 1-B tingkat 1, 2-A tingkat 2, tahun 2025/2026
mapel   : FQH 75, NHW 75, THF 80, ING 72, IPA 70, MTK 70
santri  : 2025001 Zaki (1-B), 2025002 Farhan (2-A)
baris   : profiles 7, santri 2, scores 11
```

Semua data kembali persis seperti kondisi seed; tidak ada data uji yang tertinggal.

---

## 4. Quality Gate

| Pemeriksaan | Hasil |
| :--- | :--- |
| `npx tsc --noEmit` | ✅ Bersih |
| `npm run build` | ✅ Sukses |
| Error console `/admin/kelas`, `/admin/mapel`, `/admin/santri` | ✅ Tidak ada |
| Tombol Edit per halaman | ✅ 2 / 6 / 2 baris |
| Modal Batal & Simpan | ✅ Berfungsi |
| Data seed | ✅ Utuh |

Dev server aktif kembali di `http://localhost:3000`.

---

## 5. Catatan / Batasan

1. **Plotting ustadz** belum punya mode edit karena belum ada `updatePengampu`; alurnya masih hapus lalu tambah. Bisa ditambahkan menyusul bila diperlukan.
2. **Email santri** sengaja tidak bisa diubah dari UI (lihat alasan di atas). Perubahan email akun memerlukan Supabase Admin API + service key.
3. Tanggal “Dibuat Pada” masih ditampilkan sebagai ISO mentah; bisa diformat agar lebih ramah bila diinginkan.
4. `npm audit` tetap 6 kerentanan (4 high, 2 critical) — di luar cakupan prioritas ini.

---

## 6. Status Keseluruhan Prioritas

| Prioritas | Fitur | Status |
| :---: | :--- | :---: |
| 1 | Analitik & Early Warning | ✅ |
| 2 | Export Rapor PDF | ✅ |
| 3 | Grafik Recharts | ✅ |
| 4 | Edit CRUD admin | ✅ |
| 5 | DB types, audit dependency, deploy Vercel | ⏳ Belum |
