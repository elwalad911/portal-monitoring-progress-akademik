# TSD.md — Technical Specification Document (TSD)

**Nama Proyek:** Portal Monitoring Progres Akademik Santri Berbasis RBAC & RLS  
**Versi Dokumen:** 1.0  
**Referensi Terkait:** `PRD.md`, `AGENT.md`, `DATABASE.md`, `API.md`

---

## 1. Arsitektur Sistem & Aliran Data (*Data Flow*)

Aplikasi ini menerapkan pola **Hybrid Server-First Architecture** menggunakan **Next.js App Router** yang terhubung langsung ke **Supabase PostgreSQL**.

```text
+-------------------+       HTTPS / JWT        +-----------------------------------+
|   Browser Client  | -----------------------> |      Next.js Edge Middleware      |
| (React / Shadcn)  |                          | (Session Refresh & RBAC Guard)    |
+-------------------+                          +-----------------+-----------------+
         |                                                       |
         | Server Actions / REST API (/api/*)                    v
         |                                     +-----------------------------------+
         +-----------------------------------> |   Next.js Server (RSC / Actions)  |
                                               |   - Zod Schema Validation         |
                                               |   - PDF / Analytics Aggregation   |
                                               +-----------------+-----------------+
                                                                 |
                                                                 | Supabase SSR Client
                                                                 | (Forward User JWT)
                                                                 v
                                               +-----------------------------------+
                                               |      Supabase PostgreSQL Engine   |
                                               |   - Row Level Security (RLS)      |
                                               |   - Generated Columns & Triggers  |
                                               +-----------------------------------+
```

### Prinsip Isolasi Sesi (SSR Cookie Forwarding)
Setiap permintaan dari *browser* ke Next.js Server membawa *HTTP-Only Cookie* yang dikelola oleh `@supabase/ssr`. Server tidak pernah menggunakan `SERVICE_ROLE_KEY` untuk transaksi data pengguna, melainkan meneruskan JWT milik pengguna ke PostgreSQL agar kebijakan **Row Level Security (RLS)** dievaluasi langsung oleh *database engine*.

---

## 2. Detail Algoritma & Logika Bisnis

### 2.1 Algoritma Kalkulasi Nilai Akhir, Predikat, dan Ketuntasan

Perhitungan nilai dilakukan secara berlapis (Database Level untuk integritas data, dan Application Level untuk klasifikasi predikat).

#### A. Kalkulasi Nilai Akhir (PostgreSQL Generated Column)
Untuk menjamin konsistensi dan mencegah manipulasi dari sisi *client*, rumus pembobotan ditanamkan langsung pada definisi tabel `akademik_scores`:

$$\text{Nilai Akhir} = \text{ROUND}\Big((0.30 \times N_{\text{harian}}) + (0.30 \times N_{\text{uts}}) + (0.40 \times N_{\text{uas}}), 2\Big)$$

#### B. Algoritma Penentuan Predikat & Status KKM (`src/lib/utils/grading.ts`)

```typescript
export type GradePredicate = 'A' | 'B' | 'C' | 'D';
export type CompletionStatus = 'TUNTAS' | 'REMEDIAL';

export interface GradeEvaluation {
  nilaiAkhir: number;
  predikat: GradePredicate;
  status: CompletionStatus;
  selisihKkm: number;
}

export function evaluateAcademicScore(
  nilaiAkhir: number,
  kkm: number = 70
): GradeEvaluation {
  let predikat: GradePredicate = 'D';

  if (nilaiAkhir >= 85) {
    predikat = 'A';
  } else if (nilaiAkhir >= 75) {
    predikat = 'B';
  } else if (nilaiAkhir >= 65) {
    predikat = 'C';
  }

  const isTuntas = nilaiAkhir >= kkm;

  return {
    nilaiAkhir,
    predikat,
    status: isTuntas ? 'TUNTAS' : 'REMEDIAL',
    selisihKkm: Number((nilaiAkhir - kkm).toFixed(2)),
  };
}
```

### 2.2 Algoritma *Early Warning System* (Deteksi Santri Rawan Akademik)

Digunakan pada dasbor `super_admin` untuk mengidentifikasi santri yang membutuhkan perhatian khusus berdasarkan ambang batas (*threshold*) ketuntasan KKM dalam satu semester aktif.

* **Kriteria Peringatan:**
  * **Normal (`SAFE`):** $0$ mata pelajaran di bawah KKM.
  * **Waspada (`WARNING`):** $1$ mata pelajaran di bawah KKM.
  * **Kritis (`CRITICAL`):** $\ge 2$ mata pelajaran di bawah KKM **atau** rata-rata nilai semester $< 65.00$.

* **Implementasi Agregasi (`src/lib/analytics/early-warning.ts`):**

```typescript
export interface StudentScoreRecord {
  santri_id: string;
  nama_santri: string;
  nis: string;
  nama_kelas: string;
  nama_mapel: string;
  nilai_akhir: number;
  kkm: number;
}

export interface EarlyWarningItem {
  santri_id: string;
  nama_santri: string;
  nis: string;
  nama_kelas: string;
  rata_rata: number;
  total_mapel: number;
  jumlah_remedial: number;
  mapel_remedial: string[];
  risk_level: 'WARNING' | 'CRITICAL';
}

export function generateEarlyWarningList(
  records: StudentScoreRecord[]
): EarlyWarningItem[] {
  const grouped = new Map<string, StudentScoreRecord[]>();

  // 1. Kelompokkan record nilai berdasarkan santri_id
  for (const rec of records) {
    const list = grouped.get(rec.santri_id) || [];
    list.push(rec);
    grouped.set(rec.santri_id, list);
  }

  const warnings: EarlyWarningItem[] = [];

  // 2. Evaluasi setiap santri
  grouped.forEach((scores, santri_id) => {
    const totalMapel = scores.length;
    const sumNilai = scores.reduce((acc, s) => acc + Number(s.nilai_akhir), 0);
    const rataRata = Number((sumNilai / totalMapel).toFixed(2));

    const remedialScores = scores.filter(
      (s) => Number(s.nilai_akhir) < Number(s.kkm)
    );
    const jumlahRemedial = remedialScores.length;

    if (jumlahRemedial >= 1 || rataRata < 65) {
      const isCritical = jumlahRemedial >= 2 || rataRata < 65;
      warnings.push({
        santri_id,
        nama_santri: scores[0].nama_santri,
        nis: scores[0].nis,
        nama_kelas: scores[0].nama_kelas,
        rata_rata: rataRata,
        total_mapel: totalMapel,
        jumlah_remedial: jumlahRemedial,
        mapel_remedial: remedialScores.map((r) => r.nama_mapel),
        risk_level: isCritical ? 'CRITICAL' : 'WARNING',
      });
    }
  });

  // 3. Urutkan berdasarkan tingkat risiko tertinggi (jumlah remedial terbanyak, lalu rata-rata terendah)
  return warnings.sort((a, b) => {
    if (b.jumlah_remedial !== a.jumlah_remedial) {
      return b.jumlah_remedial - a.jumlah_remedial;
    }
    return a.rata_rata - b.rata_rata;
  });
}
```

### 2.3 Algoritma Batch Upsert Nilai (Ustadz Input)

Untuk mempercepat pengisian nilai satu kelas sekaligus oleh Ustadz tanpa melakukan *N+1 database calls*, sistem menggunakan operasi **Bulk Upsert**:

1. *Frontend* mengumpulkan array objek nilai santri satu kelas untuk `mapel_id` dan `semester` tertentu.
2. *Server Action* memvalidasi seluruh array menggunakan `z.array(upsertScoreSchema)`.
3. Payload dikirim dalam satu transaksi ke PostgreSQL menggunakan `.upsert(payload, { onConflict: 'santri_id,mapel_id,semester' })`.
4. PostgreSQL memeriksa kebijakan RLS per baris; jika seluruh santri berada di kelas yang diampu `ustadz_id`, transaksi di-*commit* secara atomik.

---

## 3. Konfigurasi Khusus & Keamanan

### 3.1 Konfigurasi Route Guard RBAC

> **Catatan Next.js 16:** konvensi `middleware.ts` sudah diganti menjadi `proxy.ts` dengan fungsi `proxy`. Implementasi aktual proyek ada di `src/proxy.ts`; contoh di bawah memakai nama lama untuk kompatibilitas dokumen.

Route guard bertugas menyegarkan token JWT Supabase dan menegakkan isolasi rute URL berdasarkan `role`:

```typescript
import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

const ROLE_HOME_MAP: Record<string, string> = {
  super_admin: '/admin',
  ustadz: '/ustadz',
  santri: '/santri',
  wali_santri: '/wali',
};

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet) => {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value);
            response.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();
  const pathname = request.nextUrl.pathname;

  // 1. Proteksi rute terautentikasi
  const isProtectedRoute = Object.values(ROLE_HOME_MAP).some((prefix) =>
    pathname.startsWith(prefix)
  );

  if (!user && isProtectedRoute) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // 2. Validasi otorisasi Role terhadap Prefix URL
  if (user && (isProtectedRoute || pathname === '/login')) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    const userRole = profile?.role || 'santri';
    const allowedPrefix = ROLE_HOME_MAP[userRole];

    if (pathname === '/login' || !pathname.startsWith(allowedPrefix)) {
      return NextResponse.redirect(new URL(allowedPrefix, request.url));
    }
  }

  return response;
}

export const config = {
  matcher: ['/admin/:path*', '/ustadz/:path*', '/santri/:path*', '/wali/:path*', '/login'],
};
```

### 3.2 Konfigurasi Environment Variables (`.env.local`)

```env
# Supabase Public Configuration (Aman untuk Client & SSR)
NEXT_PUBLIC_SUPABASE_URL=https://<PROJECT_REF>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<SUPABASE_ANON_KEY>

# App Metadata
NEXT_PUBLIC_APP_NAME="Portal Monitoring Akademik Santri"
NEXT_PUBLIC_ACTIVE_SEMESTER="Ganjil 2026/2027"
```

> **Peringatan Keamanan:** Variabel `SUPABASE_SERVICE_ROLE_KEY` **tidak dikonfigurasi** di aplikasi standar untuk memastikan tidak ada kode yang secara tidak sengaja melewati (*bypass*) mekanisme RLS.

### 3.3 Konfigurasi Export Rapor PDF (`src/lib/pdf/generate-rapor.ts`)

Pembuatan transkrip nilai PDF dilakukan di sisi *client* menggunakan `jspdf` dan `jspdf-autotable` untuk mengurangi beban komputasi *serverless function* di Vercel:

* **Orientasi & Ukuran:** Portrait, A4 (`210mm x 297mm`).
* **Struktur Dokumen PDF:**
  1. **Header Kop Pondok:** Nama Lembaga, Alamat, dan Judul *"LAPORAN HASIL BELAJAR SANTRI (TRANSKRIP AKADEMIK)"*.
  2. **Identitas Santri:** Nama Lengkap, NIS/Stambuk, Kelas, dan Semester.
  3. **Tabel Nilai Terpisah per Kategori:**
     * Bagian A: Mata Pelajaran Diniyah / Kitab.
     * Bagian B: Mata Pelajaran Umum.
     * Kolom: `No`, `Kode`, `Mata Pelajaran`, `KKM`, `Harian`, `UTS`, `UAS`, `Nilai Akhir`, `Predikat`, `Keterangan (Tuntas/Remedial)`.
  4. **Ringkasan & Tanda Tangan:** Rata-rata total, jumlah mata pelajaran tuntas, dan kolom pengesahan Pengasuhan/Wali Kelas.

---

## 4. Strategi Penanganan Error (*Error Handling*)

Semua *Server Actions* dan *API Route Handlers* wajib membungkus eksekusi database dalam fungsi pemetaan error standar (`src/lib/utils/error-mapper.ts`) untuk menerjemahkan kode error PostgreSQL menjadi pesan yang informatif:

| Kode Error PostgreSQL | Penyebab Teknis | HTTP Status | Pesan ke Pengguna |
| :--- | :--- | :---: | :--- |
| `42501` | Pelanggaran kebijakan *Row Level Security* (RLS) | `403` | *"Akses ditolak: Anda tidak memiliki hak akses untuk operasi ini."* |
| `23505` | Pelanggaran *Unique Constraint* (misal: NIS duplikat) | `409` | *"Data sudah terdaftar di dalam sistem."* |
| `23503` | Pelanggaran *Foreign Key* (data masih berelasi) | `400` | *"Data tidak dapat dihapus karena masih digunakan pada transaksi nilai."* |
| `23514` | Pelanggaran *Check Constraint* (nilai di luar 0–100) | `400` | *"Nilai harus berada pada rentang 0 hingga 100."* |

---

## 5. Checklist Kesiapan Teknis Sebelum Deployment

1. **Type Safety:** Pastikan `npm run build` berjalan tanpa ada error TypeScript (`tsc --noEmit`).
2. **Database Verification:** Pastikan seluruh tabel memiliki status `RLS Enabled` di dashboard Supabase.
3. **Verifikasi Kebocoran Kunci:** Jalankan pencarian global di repositori untuk memastikan tidak ada string `service_role` di dalam kode sumber.
4. **Konfigurasi Vercel:** Tambahkan `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` pada *Environment Variables* di pengaturan proyek Vercel sebelum melakukan *deployment* produksi.