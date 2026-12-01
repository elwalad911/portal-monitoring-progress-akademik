# api-specification.md — Spesifikasi REST API & Data Contract

Dokumen ini mendefinisikan kontrak komunikasi data (*API Contract*), daftar *endpoint* Next.js Route Handlers (`/api/*`), skema *request body*, serta standar format respons JSON untuk **Portal Monitoring Progres Akademik Santri**.

Seluruh *endpoint* dirancang untuk mendukung arsitektur **API-driven** (sesuai rubrik penilaian), berjalan di atas sesi autentikasi **Supabase Auth (JWT)**, dan tetap mematuhi kebijakan **Row Level Security (RLS)** di level PostgreSQL.

---

## 1. Standar Umum & Autentikasi

### 1.1 Base URL & Headers
* **Base URL:** `/api` (contoh: `http://localhost:3000/api` atau `https://domain-anda.vercel.app/api`)
* **Content-Type:** `application/json`
* **Autentikasi:** Menggunakan HTTP-Only Cookie sesi Supabase SSR (`@supabase/ssr`) atau header `Authorization: Bearer <SUPABASE_JWT_TOKEN>` untuk pengujian eksternal (Postman/cURL).

### 1.2 Standar Format Respons JSON
Semua *endpoint* wajib mengembalikan struktur JSON yang seragam agar mudah ditangani oleh *frontend* maupun saat demo pengujian API:

**Respons Sukses (`200 OK` / `201 Created`):**
```json
{
  "success": true,
  "message": "Data nilai akademik berhasil disimpan.",
  "data": { ... },
  "meta": {
    "timestamp": "2026-12-01T09:30:00Z"
  }
}
```

**Respons Error (`400`, `401`, `403`, `404`, `500`):**
```json
{
  "success": false,
  "message": "Validasi input gagal.",
  "error": {
    "code": "VALIDATION_ERROR",
    "details": [
      {
        "field": "nilai_uas",
        "message": "Nilai maksimal adalah 100"
      }
    ]
  }
}
```

### 1.3 Kode Status HTTP
* `200 OK`: Permintaan berhasil diproses.
* `201 Created`: Data baru berhasil dibuat.
* `400 Bad Request`: Kesalahan validasi Zod pada *request body* atau *query parameter*.
* `401 Unauthorized`: Token JWT tidak valid atau pengguna belum login.
* `403 Forbidden`: Peran (*Role*) tidak diizinkan atau ditolak oleh kebijakan RLS PostgreSQL.
* `404 Not Found`: Data tidak ditemukan (atau disembunyikan oleh RLS karena bukan hak aksesnya).
* `500 Internal Server Error`: Kesalahan tak terduga pada server/database.

---

## 2. Daftar Endpoint API

### 2.1 Autentikasi & Profil Pengguna

#### `GET /api/auth/me`
Mengambil informasi profil dan peran (*role*) pengguna yang sedang login beserta data relasi (jika role `santri` atau `wali_santri`).
* **Akses Role:** Semua Role Terautentikasi (`super_admin`, `ustadz`, `santri`, `wali_santri`)
* **Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Profil pengguna berhasil diambil.",
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "full_name": "Ustadz Ahmad Fauzi",
    "email": "ustadz.ahmad@pesantren.id",
    "role": "ustadz",
    "phone": "081234567890"
  }
}
```

---

### 2.2 Master Data (`super_admin` & Read Terbatas)

#### `GET /api/master/kelas`
Mengambil daftar seluruh kelas.
* **Akses Role:** Semua Role Terautentikasi
* **Query Params:** `?tahun_ajaran=2026/2027` (opsional)
* **Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Daftar kelas berhasil diambil.",
  "data": [
    {
      "id": "11111111-1111-1111-1111-111111111101",
      "nama_kelas": "1-B",
      "tingkat": 1,
      "tahun_ajaran": "2026/2027"
    }
  ]
}
```

#### `POST /api/master/kelas`
Menambahkan kelas baru.
* **Akses Role:** `super_admin` Only
* **Request Body:**
```json
{
  "nama_kelas": "3-Intensif",
  "tingkat": 3,
  "tahun_ajaran": "2026/2027"
}
```
* **Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Kelas baru berhasil ditambahkan.",
  "data": {
    "id": "11111111-1111-1111-1111-111111111103",
    "nama_kelas": "3-Intensif",
    "tingkat": 3,
    "tahun_ajaran": "2026/2027"
  }
}
```

#### `GET /api/master/mapel`
Mengambil daftar mata pelajaran umum dan diniyah.
* **Akses Role:** Semua Role Terautentikasi
* **Query Params:** `?kategori=DINIYAH` (`UMUM` | `DINIYAH`, opsional)
* **Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Daftar mata pelajaran berhasil diambil.",
  "data": [
    {
      "id": "22222222-2222-2222-2222-222222222201",
      "kode_mapel": "DIN-NHW01",
      "nama_mapel": "Nahwu (Al-Ajurrumiyah)",
      "kategori": "DINIYAH",
      "kkm": 75.00
    }
  ]
}
```

#### `POST /api/master/mapel`
Menambahkan mata pelajaran baru.
* **Akses Role:** `super_admin` Only
* **Request Body:**
```json
{
  "kode_mapel": "DIN-SRF01",
  "nama_mapel": "Sharaf (Amtsilah Tashrifiyah)",
  "kategori": "DINIYAH",
  "kkm": 75
}
```

#### `GET /api/master/santri`
Mengambil daftar santri (otomatis terfilter oleh RLS: Admin melihat semua, Ustadz melihat kelas yang diampu, Wali hanya melihat anaknya).
* **Akses Role:** `super_admin`, `ustadz`, `santri`, `wali_santri`
* **Query Params:** `?kelas_id=<UUID>` (opsional)
* **Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Data santri berhasil diambil.",
  "data": [
    {
      "id": "33333333-3333-3333-3333-333333333301",
      "nis": "2026001",
      "full_name": "Muhammad Zaki",
      "kelas": {
        "id": "11111111-1111-1111-1111-111111111101",
        "nama_kelas": "1-B"
      },
      "wali": {
        "id": "44444444-4444-4444-4444-444444444401",
        "full_name": "Bapak Budi Santoso"
      }
    }
  ]
}
```

#### `POST /api/master/pengampu`
Menugaskan seorang Ustadz untuk mengampu mata pelajaran di kelas tertentu.
* **Akses Role:** `super_admin` Only
* **Request Body:**
```json
{
  "ustadz_id": "550e8400-e29b-41d4-a716-446655440000",
  "mapel_id": "22222222-2222-2222-2222-222222222201",
  "kelas_id": "11111111-1111-1111-1111-111111111101"
}
```

---

### 2.3 Transaksi Nilai Akademik (`akademik_scores`)

#### `GET /api/scores`
Mengambil daftar nilai akademik. Hasil query otomatis diisolasi oleh PostgreSQL RLS berdasarkan sesi pengguna.
* **Akses Role:** Semua Role Terautentikasi
* **Query Params:**
  * `santri_id` (UUID, opsional)
  * `kelas_id` (UUID, opsional)
  * `mapel_id` (UUID, opsional)
  * `semester` (string, contoh: `Ganjil 2026/2027`, opsional)
* **Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Data nilai akademik berhasil diambil.",
  "data": [
    {
      "id": "66666666-6666-6666-6666-666666666601",
      "semester": "Ganjil 2026/2027",
      "santri": {
        "id": "33333333-3333-3333-3333-333333333301",
        "nis": "2026001",
        "full_name": "Muhammad Zaki"
      },
      "mata_pelajaran": {
        "id": "22222222-2222-2222-2222-222222222201",
        "kode_mapel": "DIN-NHW01",
        "nama_mapel": "Nahwu (Al-Ajurrumiyah)",
        "kategori": "DINIYAH",
        "kkm": 75.00
      },
      "nilai_harian": 85.00,
      "nilai_uts": 80.00,
      "nilai_uas": 90.00,
      "nilai_akhir": 85.50,
      "predikat": "A",
      "status_ketuntasan": "TUNTAS",
      "catatan": "Sangat menguasai bab I'rab.",
      "updated_at": "2026-12-01T08:15:00Z"
    }
  ]
}
```

#### `POST /api/scores/upsert`
Menyimpan atau memperbarui (*upsert*) nilai akademik santri. PostgreSQL akan menolak transaksi jika `ustadz` tidak terdaftar pada tabel `ustadz_pengampu` untuk kelas dan mapel terkait.
* **Akses Role:** `super_admin`, `ustadz` (Terbatas pada mapel & kelas yang diampu)
* **Request Body:**
```json
{
  "santri_id": "33333333-3333-3333-3333-333333333301",
  "mapel_id": "22222222-2222-2222-2222-222222222201",
  "semester": "Ganjil 2026/2027",
  "nilai_harian": 85,
  "nilai_uts": 80,
  "nilai_uas": 90,
  "catatan": "Sangat menguasai bab I'rab."
}
```
> **Catatan Teknis:** Field `nilai_akhir` tidak dikirim dalam *request body* karena dihitung otomatis oleh *Generated Column* PostgreSQL: $(0.3 \times 85) + (0.3 \times 80) + (0.4 \times 90) = 85.50$.

* **Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Nilai akademik berhasil disimpan.",
  "data": {
    "id": "66666666-6666-6666-6666-666666666601",
    "santri_id": "33333333-3333-3333-3333-333333333301",
    "mapel_id": "22222222-2222-2222-2222-222222222201",
    "semester": "Ganjil 2026/2027",
    "nilai_harian": 85.00,
    "nilai_uts": 80.00,
    "nilai_uas": 90.00,
    "nilai_akhir": 85.50,
    "catatan": "Sangat menguasai bab I'rab."
  }
}
```

* **Response Jika Ditolak RLS (`403 Forbidden`):**
```json
{
  "success": false,
  "message": "Akses ditolak: Anda tidak memiliki wewenang menginput nilai untuk kelas atau mata pelajaran ini.",
  "error": {
    "code": "RLS_POLICY_VIOLATION"
  }
}
```

#### `DELETE /api/scores/[id]`
Menghapus record nilai akademik.
* **Akses Role:** `super_admin` Only
* **Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Data nilai berhasil dihapus.",
  "data": null
}
```

---

### 2.4 Analitik & Rapor Digital

#### `GET /api/analytics/summary`
Mengambil ringkasan statistik untuk dasbor sesuai peran pengguna:
* Jika `super_admin`: Statistik global pondok & daftar *Early Warning* (santri dengan $\ge 2$ mapel di bawah KKM).
* Jika `santri` / `wali_santri`: Rata-rata nilai semester, jumlah mapel tuntas, dan grafik per mapel.
* **Akses Role:** Semua Role Terautentikasi
* **Query Params:** `?semester=Ganjil 2026/2027&santri_id=<UUID>`
* **Response (`200 OK` — Contoh untuk `wali_santri` / `santri`):**
```json
{
  "success": true,
  "message": "Ringkasan akademik berhasil dimuat.",
  "data": {
    "semester": "Ganjil 2026/2027",
    "rata_rata_nilai": 82.45,
    "total_mapel": 4,
    "jumlah_tuntas": 4,
    "jumlah_remedial": 0,
    "grafik_mapel": [
      { "nama_mapel": "Nahwu", "nilai_akhir": 85.50, "kkm": 75.00 },
      { "nama_mapel": "Fiqih Ibadah", "nilai_akhir": 81.00, "kkm": 75.00 },
      { "nama_mapel": "Matematika", "nilai_akhir": 79.30, "kkm": 70.00 },
      { "nama_mapel": "Bahasa Inggris", "nilai_akhir": 84.00, "kkm": 72.00 }
    ]
  }
}
```

---

## 3. Skema Validasi Zod (`src/lib/validations/scores.ts`)

Gunakan skema Zod berikut pada *Route Handler* maupun *Server Action* sebelum melakukan operasi database:

```typescript
import { z } from "zod";

export const upsertScoreSchema = z.object({
  santri_id: z.string().uuid({ message: "ID Santri tidak valid" }),
  mapel_id: z.string().uuid({ message: "ID Mata Pelajaran tidak valid" }),
  semester: z.string().min(4, { message: "Semester wajib diisi" }).max(30),
  nilai_harian: z.coerce
    .number()
    .min(0, "Nilai minimal 0")
    .max(100, "Nilai maksimal 100"),
  nilai_uts: z.coerce
    .number()
    .min(0, "Nilai minimal 0")
    .max(100, "Nilai maksimal 100"),
  nilai_uas: z.coerce
    .number()
    .min(0, "Nilai minimal 0")
    .max(100, "Nilai maksimal 100"),
  catatan: z.string().max(500).optional().nullable(),
});

export type UpsertScoreInput = z.infer<typeof upsertScoreSchema>;
```

---

## 4. Matriks Skenario Pengujian API (Demo Checklist)

Gunakan daftar ini untuk menguji dan mendemonstrasikan ketahanan API serta kebijakan RLS:

| No | Endpoint | Skenario Uji | Role Penguji | Expected Status |
| :--- | :--- | :--- | :--- | :---: |
| 1 | `GET /api/scores` | Tanpa token / belum login | *Unauthenticated* | `401 Unauthorized` |
| 2 | `GET /api/scores?santri_id=<ANAK_SENDIRI>` | Wali melihat nilai anak kandung | `wali_santri` | `200 OK` (Data tampil) |
| 3 | `GET /api/scores?santri_id=<SANTRI_LAIN>` | Wali mencoba mengintip nilai anak orang lain | `wali_santri` | `200 OK` (`data: []` kosong karena RLS) |
| 4 | `POST /api/scores/upsert` | Santri mencoba mengubah nilainya sendiri | `santri` | `403 Forbidden` |
| 5 | `POST /api/scores/upsert` | Ustadz menginput nilai > 100 (`nilai_uas: 150`) | `ustadz` | `400 Bad Request` (Zod Error) |
| 6 | `POST /api/scores/upsert` | Ustadz menginput nilai pada mapel yang tidak diampu | `ustadz` | `403 Forbidden` (RLS Violation) |
| 7 | `POST /api/scores/upsert` | Ustadz menginput nilai valid pada kelas/mapel diampu | `ustadz` | `200 OK` (`nilai_akhir` terhitung otomatis) |