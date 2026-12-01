# style-guide.md — UI/UX Design System & Stitch AI Guidelines

**Nama Proyek:** Portal Monitoring Progres Akademik Santri (RBAC & RLS)  
**Target Desain:** Responsive Web Dashboard (Desktop & Mobile-First Input)  
**Referensi Visual:** Modern Academic SaaS (Terinspirasi dari SRMS Dashboard & Clean Analytics UI)  
**Kompatibilitas:** Google Stitch AI, Tailwind CSS, & `shadcn/ui`

---

## 1. Filosofi Desain (*Design Principles*)

1. **Clean & Structured Academic Clarity:** Mengutamakan keterbacaan angka, nilai ujian, dan grafik capaian dengan latar belakang terang (*soft off-white*), kartu putih bersih (*elevated white cards*), serta pemisahan hierarki visual yang tegas.
2. **Role-Tailored Workspace:** Setiap peran (`super_admin`, `ustadz`, `santri`, `wali_santri`) memiliki navigasi sidebar dan *widget* dasbor yang fokus hanya pada tugas utamanya tanpa *clutter* (bebas dari modul Tahfidz/Mutaba'ah).
3. **At-a-Glance Telemetry:** Menggunakan *KPI Scorecard* dengan aksen ikon berwarna lembut (*pastel icon containers*) dan grafik ringkas (*Donut/Bar/Line Chart*) seperti pada referensi SRMS Dashboard agar wali santri maupun pengasuhan langsung memahami kondisi akademik dalam 3 detik.
4. **Mobile-First for Field Input:** Halaman input nilai bagi Ustadz dirancang agar nyaman diakses melalui *smartphone* maupun tablet saat berada di ruang kelas.

---

## 2. Palet Warna (*Color System*)

Mengadaptasi tata letak modern *Student Result Management System* (SRMS) yang dipadukan dengan identitas akademis Islami/Pesantren yang profesional dan menenangkan:

### 2.1 Warna Utama & Permukaan (*Brand & Surfaces*)

| Token Nama | Hex Code | Tailwind Class | Penggunaan Utama |
| :--- | :--- | :--- | :--- |
| **Primary Brand (Academic Blue-Teal)** | `#1D4ED8` / `#0F766E` | `bg-blue-700` / `bg-teal-700` | Header logo sidebar, tombol aksi utama (*Primary CTA*), item menu aktif. *(Rekomendasi utama: `#1E40AF` Royal Academic Blue atau `#0D9488` Modern Emerald-Teal)* |
| **Primary Soft Tint** | `#EFF6FF` / `#F0FDFA` | `bg-blue-50` / `bg-teal-50` | Latar belakang *Welcome Banner*, *hover state* menu, *badge* informasi. |
| **App Canvas Background** | `#F8FAFC` | `bg-slate-50` | Latar belakang utama area konten (*Main Content Area*). |
| **Card Surface** | `#FFFFFF` | `bg-white` | Kartu KPI, kontainer tabel nilai, kartu grafik, dan modal form. |
| **Card Border** | `#E2E8F0` | `border-slate-200` | Garis tepi halus (`1px solid`) untuk memisahkan kartu dari latar belakang. |

### 2.2 Tipografi & Teks (*Typography Colors*)

| Token Nama | Hex Code | Tailwind Class | Penggunaan |
| :--- | :--- | :--- | :--- |
| **Text Primary** | `#0F172A` | `text-slate-900` | Judul halaman, angka KPI besar (`85.50`), nama santri. |
| **Text Secondary** | `#475569` | `text-slate-600` | Label tabel, subjudul, deskripsi pengumuman. |
| **Text Muted** | `#94A3B8` | `text-slate-400` | *Placeholder* pencarian, timestamp, metadata NIS. |

### 2.3 Warna Semantik & Status Akademik (*Semantic & Grade Badges*)

Digunakan untuk status kelulusan KKM, predikat nilai (`A/B/C/D`), dan *Early Warning System*:

| Status / Predikat | Warna Teks | Warna Latar (Pastel) | Tailwind Badge Class |
| :--- | :--- | :--- | :--- |
| **TUNTAS / Predikat A ($\ge 85$)** | `#15803D` | `#DCFCE7` | `bg-emerald-100 text-emerald-700 border-emerald-200` |
| **BAIK / Predikat B ($75 - 84$)** | `#1D4ED8` | `#DBEAFE` | `bg-blue-100 text-blue-700 border-blue-200` |
| **CUKUP / Predikat C ($65 - 74$)** | `#B45309` | `#FEF3C7` | `bg-amber-100 text-amber-700 border-amber-200` |
| **REMEDIAL / Predikat D ($< 65$)** | `#B91C1C` | `#FEE2E2` | `bg-red-100 text-red-700 border-red-200` |
| **Kategori Mapel: DINIYAH** | `#6D28D9` | `#EDE9FE` | `bg-violet-100 text-violet-700` |
| **Kategori Mapel: UMUM** | `#0369A1` | `#E0F2FE` | `bg-sky-100 text-sky-700` |

---

## 3. Tipografi & Skala Ukuran (*Typography Scale*)

* **Font Utama:** `Plus Jakarta Sans` atau `Inter` (Sans-serif modern dengan keterbacaan angka tinggi).
* **Font Angka/Kode:** `JetBrains Mono` atau `tabular-nums` pada Tailwind (`font-variant-numeric: tabular-nums`) wajib diterapkan pada kolom nilai (`85.50`), NIS (`2026001`), dan kode mapel (`DIN-NHW01`) agar sejajar vertikal di dalam tabel.

| Elemen | Ukuran | Font Weight | Line Height | Tailwind Class |
| :--- | :--- | :--- | :--- | :--- |
| **Page Title (H1)** | `24px` | `700 (Bold)` | `32px` | `text-2xl font-bold tracking-tight` |
| **Welcome Banner Title** | `20px` | `700 (Bold)` | `28px` | `text-xl font-bold` |
| **Card / Section Title (H2)** | `16px` | `600 (SemiBold)` | `24px` | `text-base font-semibold` |
| **KPI Big Number** | `28px` | `700 (Bold)` | `34px` | `text-3xl font-bold tabular-nums` |
| **Body & Table Cell** | `14px` | `400 / 500` | `20px` | `text-sm font-medium` |
| **Caption / Table Header** | `12px` | `600 (SemiBold)` | `16px` | `text-xs font-semibold uppercase tracking-wider` |

---

## 4. Layout & Struktur Grid (*Spatial System*)

Mengadopsi struktur *SRMS Dashboard* dari lampiran gambar Anda:

### 4.1 Kerangka Utama (*App Shell*)
* **Sidebar Kiri (Fixed Desktop `w-64`, Collapsible Drawer di Mobile):**
  * Bagian atas sidebar memiliki blok identitas brand berwarna primer (*"PORTAL AKADEMIK — Sistem Monitoring Santri"*).
  * Area navigasi putih bersih dengan indikator menu aktif berbentuk *pill/rounded rectangle* (`rounded-xl bg-blue-600 text-white`).
  * Tombol **Logout** terpisah di bagian paling bawah sidebar dengan warna teks merah lembut (`text-red-600`).
* **Top Header Bar (`h-16 bg-white border-b border-slate-200`):**
  * Kiri: Tombol *Hamburger* (mobile) + Judul Halaman aktif.
  * Kanan: *Global Search Input* (`Cari santri / mapel...`), *Role Badge* (misal: `Role: Wali Santri`), dan *User Profile Dropdown* (Avatar + Nama + Role).
* **Main Content Area (`p-6 max-w-7xl mx-auto space-y-6`):**
  * Grid responsif 12 kolom (`grid-cols-1 md:grid-cols-2 lg:grid-cols-4` untuk KPI Cards).

### 4.2 Radius & Elevasi (*Border Radius & Shadows*)
* **Cards & Containers:** `rounded-2xl` (`16px`), `border border-slate-200/80`, `shadow-xs` (`0 1px 3px rgba(15, 23, 42, 0.04)`).
* **Buttons & Inputs:** `rounded-lg` (`8px`), tinggi standar `h-10` (`40px`).
* **Status Badges:** `rounded-full` (`9999px`) dengan padding `px-2.5 py-0.5`.

---

## 5. Spesifikasi Komponen UI Utama

### 5.1 Welcome Banner (Atas Dasbor)
* Kartu horizontal penuh (`rounded-2xl bg-gradient-to-r from-blue-50 via-indigo-50/70 to-white border border-blue-100 p-6`).
* Menampilkan sapaan personal: *"Assalamu'alaikum, [Nama User]!"* beserta subteks konteks semester aktif (*"Tahun Ajaran 2026/2027 — Semester Ganjil"*).

### 5.2 KPI Scorecard (4 Kartu Sejajar)
Setiap kartu mengikuti pola visual lampiran SRMS:
* Ikon di sisi kiri dalam kotak membulat berlatar pastel (`w-12 h-12 rounded-xl flex items-center justify-center`).
* Label metrik di atas (`text-xs font-medium text-slate-500`), angka utama tebal (`text-2xl font-bold text-slate-900`), dan sub-label status di bawahnya.
* **Variasi per Role:**
  * *Wali / Santri:* `Rata-Rata Nilai (82.45)`, `Total Mapel (8)`, `Mapel Tuntas (7)`, `Perlu Remedial (1)`.
  * *Super Admin:* `Total Santri`, `Total Ustadz`, `Rata-Rata Pondok`, `Santri Rawan KKM (Early Warning)`.

### 5.3 Tabel Nilai & Form Input Ustadz
* **Tabel Rincian Nilai (Santri/Wali):**
  * Kolom: `Mata Pelajaran`, `Kategori (Umum/Diniyah)`, `KKM`, `Harian (30%)`, `UTS (30%)`, `UAS (40%)`, `Nilai Akhir`, `Predikat`, `Status`.
  * Dilengkapi filter dropdown `Semester` dan tombol `Export Rapor PDF`.
* **Form Input Nilai Batch (Ustadz):**
  * Filter atas: Pilih `Kelas` dan `Mata Pelajaran` yang diampu.
  * Baris per santri berisi input angka (`type="number" min="0" max="100"`) untuk **Harian**, **UTS**, dan **UAS** dengan pratinjau *real-time* kolom **Nilai Akhir** dan badge **Tuntas/Remedial** sebelum menekan tombol **Simpan Semua Nilai**.

### 5.4 Visualisasi Grafik (*Charts*)
* **Donut Chart (*Performance Overview*):** Menampilkan persentase perbandingan mata pelajaran `Tuntas` vs `Remedial` dengan angka rata-rata di tengah donat (mengadaptasi *Performance Overview* pada referensi SRMS).
* **Grouped Bar Chart:** Membandingkan `Nilai Akhir` santri terhadap garis batas `KKM` per mata pelajaran.

---

## 6. Prompt Siap Pakai untuk Google Stitch AI

Salin dan tempel (*copy-paste*) prompt di bawah ini ke dalam **Google Stitch** (pilih mode **Web**) untuk menghasilkan desain UI/UX yang presisi sesuai proyek Anda:

### Prompt 1: Dasbor Wali Santri & Transkrip Akademik
> *"Design a modern, clean, responsive web dashboard UI for 'Portal Monitoring Akademik Santri' (Islamic Boarding School Student Academic Result Portal). Use a light off-white background (#F8FAFC) with crisp white cards (#FFFFFF), subtle slate borders (#E2E8F0), and an Academic Royal Blue (#1E40AF) primary theme.
> On the left, create a fixed sidebar with a blue top header logo 'PORTAL AKADEMIK', rounded pill active menu items ('Dashboard', 'Rapor & Nilai', 'Grafik Perkembangan', 'Unduh Transkrip PDF', 'Profil'), and a red 'Logout' button at the bottom.
> On the top bar, show the page title 'Dashboard Akademik', a search bar, a role badge 'Wali Santri', and a user profile avatar.
> In the main content area:
> 1. A soft blue gradient welcome banner saying 'Assalamu'alaikum, Bapak Budi Santoso!' with subtitle 'Monitoring Progres Akademik Anak: Muhammad Zaki (Kelas 1-B) — Semester Ganjil 2026/2027'.
> 2. A 4-column row of KPI stat cards with pastel rounded icon boxes: 'Rata-Rata Nilai: 84.50', 'Mata Pelajaran: 8 Mapel', 'Tuntas KKM: 7 Mapel' (emerald green accent), and 'Perlu Remedial: 1 Mapel' (amber/red accent).
> 3. A 2-column middle section: on the left (65% width), a clean 'Rincian Nilai Akademik' table with columns: Mata Pelajaran, Kategori badge ('DINIYAH' in purple, 'UMUM' in sky blue), KKM, Harian, UTS, UAS, Nilai Akhir (bold), Predikat badge ('A', 'B', 'C'), and Status badge ('TUNTAS' green, 'REMEDIAL' red), plus an 'Export PDF' button. On the right (35% width), a 'Ringkasan Ketuntasan' donut chart showing 87.5% Tuntas in the center with legend.
> Ensure clean typography (Plus Jakarta Sans), generous padding, and clear visual hierarchy."*

### Prompt 2: Halaman Input Nilai Ustadz (Teacher Gradebook)
> *"Design a responsive web interface for a teacher ('Ustadz Pengampu') inside 'Portal Monitoring Akademik Santri' to input student exam scores. Keep the same left sidebar and clean white-on-slate (#F8FAFC) aesthetic with Royal Blue (#1E40AF) accents.
> At the top of the main area, include a filter bar card with dropdowns for 'Kelas: 1-B', 'Mata Pelajaran: Nahwu (Al-Ajurrumiyah) — KKM: 75', and 'Semester: Ganjil 2026/2027', alongside a primary button 'Simpan Semua Nilai'.
> Below it, display a structured batch-entry data table for students with columns: No, NIS, Nama Santri, Input Harian (30%), Input UTS (30%), Input UAS (40%), Auto-Calculated Nilai Akhir (bold tabular numbers), and live Status badge ('TUNTAS' green or 'REMEDIAL' red). Include clean numeric input fields with focus rings and an optional 'Catatan Evaluasi' text input."*

### Prompt 3: Dasbor Super Admin & Early Warning System
> *"Design a Super Admin academic analytics dashboard for 'Portal Monitoring Akademik Santri' using the same clean light SaaS aesthetic (#F8FAFC canvas, white cards, #1E40AF primary color).
> Include 4 top KPI cards: 'Total Santri Aktif: 320', 'Ustadz Pengampu: 24', 'Rata-Rata Nilai Pondok: 81.2', and 'Santri Rawan KKM: 14' (highlighted in soft red/amber).
> Below the KPIs, show a 2-column grid: on the left, a bar chart comparing average scores across classes ('1-A', '1-B', '2-A', '2-B'). On the right, an 'Early Warning System — Santri di Bawah KKM' alert card listing students with 2 or more subjects below KKM, showing their Name, Class, Average Score, and red 'CRITICAL' or amber 'WARNING' badges."*