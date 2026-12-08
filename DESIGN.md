# Prompt Redesign UI: Portal Monitoring Progres Akademik Santri

Cara pakai:
1. Paste **PROMPT 0** sekali di awal sesi OpenCode (atau simpan sebagai `AGENTS.md` di root repo).
2. Jalankan **Fase 1 sampai 4 satu per satu**. Jangan lanjut ke fase berikutnya sebelum fase sebelumnya lolos `typecheck` dan `build`.
3. Kalau konteks model mulai penuh (DeepSeek Flash 200k), mulai sesi baru, paste ulang PROMPT 0 lalu fase berikutnya.

Keputusan desain yang sudah dikunci:
- Gaya: glassmorphism + gradient (ala Stripe)
- Warna: emerald + teal (hijau pesantren modern)
- Mode: light + dark dengan toggle
- Animasi: level "wow" (micro-interaction, parallax, counter, page transition)
- Cakupan: semua halaman + landing page publik baru
- Bahasa UI: Indonesia penuh
- Mobile-first (wali santri kebanyakan buka dari HP)

---

## PROMPT 0: Konteks dan Aturan Main (paste sekali)

```text
Kamu adalah Senior Frontend Engineer + UI/UX Designer kelas dunia. Tugasmu: mendesain ulang
total tampilan proyek "Portal Monitoring Progres Akademik Santri" supaya terlihat seperti
produk SaaS modern tahun 2026 (setara Stripe, Linear, Vercel), tanpa merusak fungsionalitas.

KONTEKS PROYEK
- Aplikasi monitoring akademik pesantren dengan 4 peran: super_admin, ustadz, wali_santri, dan
  area analitik/early warning.
- Backend: Supabase dengan RBAC + RLS. Frontend: Next.js (App Router) + Tailwind.
- Dev server: http://localhost:3000. Halaman yang sudah ada antara lain /wali dan dashboard
  super admin (kelas, mata pelajaran, santri, plotting ustadz, analitik & early warning).
- Seluruh teks antarmuka WAJIB Bahasa Indonesia.

ATURAN KERAS (tidak boleh dilanggar)
1. JANGAN mengubah logika bisnis: RBAC, RLS, middleware, auth, server actions, query/RPC
   Supabase, skema database, dan tipe database. Kamu hanya boleh mengubah lapisan presentasi
   (JSX, className, komponen UI, styling, animasi, layout).
2. Jangan mengubah nama field/prop yang dipakai query. Kalau komponen harus dipecah, pertahankan
   alur data yang sama.
3. JANGAN deploy ke Vercel dan jangan sentuh .env / secret apa pun.
4. Sebelum mengedit, BACA dulu file terkait. Jangan menebak struktur. Cek package.json untuk
   versi Next, React, Tailwind (v3 atau v4), dan library yang sudah terpasang. Ikuti yang ada,
   pasang library baru hanya jika benar-benar dibutuhkan (daftar yang diizinkan ada di Fase 1).
5. Bekerja per file, perubahan kecil dan terverifikasi. Setelah tiap kelompok perubahan jalankan
   `npm run typecheck` (atau `npx tsc --noEmit`) lalu `npm run build` di akhir fase. Perbaiki
   semua error sebelum lanjut. ESLint belum dikonfigurasi, jadi typecheck adalah pengaman utama.
6. Commit per fase dengan pesan jelas (contoh: `feat(ui): fase 1 design system`). Jangan commit
   file rahasia.
7. Hormati `prefers-reduced-motion`: semua animasi berat harus mati/diredam untuk pengguna itu.
8. Aksesibilitas: kontras teks minimal WCAG AA di light dan dark, focus ring terlihat, ukuran
   target sentuh minimal 44px, semua ikon-only button punya aria-label.
9. Setiap akhir fase, tulis ringkasan singkat: file yang diubah, yang sudah dites, sisa masalah.

BUG YANG SUDAH DIKETAHUI (harus diperbaiki)
- Sidebar menampilkan NAMA IKON sebagai teks ("LayoutDashboard", "Building2", "BookOpen",
  "UserCheck", "BarChart3", "Users", "FileText") di samping label menu. Cari akar masalahnya
  (kemungkinan nama ikon disimpan sebagai string lalu dirender sebagai teks, atau komponen ikon
  salah dirender) dan perbaiki dengan peta ikon lucide-react yang benar.
- Grafik "Nilai per Mata Pelajaran" di dashboard wali rusak: bar terpotong, label sumbu-X miring
  dan berantakan, tinggi chart tidak proporsional dengan banyak ruang kosong di bawahnya.
- Dashboard Super Admin kosong dan datar, tanpa hierarki visual.
- Judul menu campur Inggris/Indonesia ("Dasbor", "Dashboard", "Export Rapor PDF"): seragamkan
  ke Bahasa Indonesia.

Balas "SIAP" lalu rangkum pemahamanmu dalam maksimal 8 baris, tanpa mengubah kode apa pun.
Tunggu perintah fase.
```

---

## FASE 1: Audit, Setup, dan Design System

```text
FASE 1: Audit + Design System. Hanya fondasi, belum menyentuh halaman.

LANGKAH A. AUDIT (jangan edit dulu)
1. Baca package.json, tailwind config / globals.css, app/layout.tsx, dan struktur folder
   app/ dan components/.
2. Buat daftar singkat: versi Next/Tailwind, library UI yang sudah ada, daftar route, komponen
   layout (sidebar/header), dan lokasi komponen chart.
3. Temukan akar bug ikon sidebar dan bug chart wali. Jelaskan penyebabnya dalam 2-3 kalimat.

LANGKAH B. DEPENDENCY (hanya ini yang boleh dipasang bila belum ada)
- framer-motion (atau `motion`), lucide-react, next-themes, recharts, clsx, tailwind-merge,
  class-variance-authority, sonner (toast), cmdk (command palette).
- Font: Plus Jakarta Sans (heading + body) dan Geist Mono atau JetBrains Mono (angka/kode) via
  next/font. Jangan pakai CDN.

LANGKAH C. DESIGN TOKENS (di globals.css, pakai CSS variables supaya light/dark otomatis)
- Palet emerald + teal:
  - primary: emerald-500/600; accent: teal-400/500; gradient brand:
    `linear-gradient(135deg, #10b981 0%, #14b8a6 50%, #06b6d4 100%)`
  - Light: background #f6faf9 (sedikit kehijauan), surface putih translucent.
  - Dark: background #06100e / #0a1613, surface rgba(255,255,255,0.04-0.08).
  - Warna semantik: success (emerald), warning (amber), danger (rose), info (sky).
- Token radius (kartu 20-24px, tombol 12px), shadow berlapis lembut, border 1px
  rgba(255,255,255,0.08) di dark / rgba(16,185,129,0.12) di light.
- Utility kelas glass: `.glass` (backdrop-blur-xl, bg translucent, border halus, shadow),
  `.glass-strong`, `.gradient-text`, `.gradient-border`, `.mesh-bg` (latar mesh gradient
  emerald/teal beranimasi pelan dengan blob blur), `.noise` (tekstur noise tipis opsional).
- Dark mode: next-themes dengan attribute="class", defaultTheme="system", tanpa flash saat load.

LANGKAH D. KOMPONEN PRIMITIF (folder components/ui/, semua typed, dukung dark mode)
Button (varian: primary gradient, secondary glass, ghost, danger; ada state loading), Card
(glass), Badge, Input, Select, Tabs, Skeleton (shimmer), EmptyState (ilustrasi SVG sederhana +
CTA), AnimatedCounter (hitung naik saat masuk viewport), Avatar, Tooltip, ThemeToggle
(animasi matahari/bulan), PageTransition (fade+slide pakai framer-motion), Reveal (scroll
reveal), Spotlight/hover-glow card (efek cahaya mengikuti kursor), Toaster (sonner).
Tambahkan juga helper `cn()`.

KRITERIA SELESAI
- `npm run typecheck` dan `npm run build` lulus.
- Buat halaman sementara /_design (hanya dev) yang memamerkan semua primitif di light dan dark.
- Tidak ada perubahan pada logika data/auth.
- Commit: `feat(ui): fase 1 design system`.
```

---

## FASE 2: App Shell (Layout, Sidebar, Navigasi)

```text
FASE 2: App Shell untuk semua role (super_admin, ustadz, wali_santri). Pakai design system
Fase 1. Jangan ubah logika role/redirect/guard.

SIDEBAR (desktop)
- Glass sidebar, bisa collapsible (lebar penuh <-> hanya ikon) dengan animasi spring; status
  tersimpan di localStorage.
- Logo + nama "Portal Akademik" dengan gradient text, subjudul "Sistem Monitoring Santri".
- Menu per role dari satu konfigurasi terpusat bertipe kuat (label Indonesia, ikon
  lucide-react yang DIRENDER SEBAGAI KOMPONEN, bukan teks). Pasti menyelesaikan bug nama ikon.
  Contoh menu super admin: Dasbor, Kelas, Mata Pelajaran, Santri, Plotting Ustadz,
  Analitik & Early Warning.
- Item aktif: pill gradient dengan indikator `layoutId` yang bergeser halus (framer-motion).
  Hover: ikon bergeser/bergoyang tipis. Tooltip muncul saat sidebar collapsed.
- Footer: kartu profil pengguna (avatar inisial gradient, nama, peran sebagai Badge, email) dan
  tombol "Keluar" (logika signOut tetap).

TOPBAR
- Glass, sticky, blur saat discroll. Isi: breadcrumb otomatis dari pathname (Bahasa Indonesia),
  tombol pencarian/command palette, notifikasi (bell dengan titik indikator dan popover),
  ThemeToggle, chip tahun ajaran (misal "Ganjil 2025/2026"), avatar menu.
- Command palette (Ctrl/Cmd+K) pakai cmdk: navigasi cepat ke semua halaman sesuai role, ganti
  tema, keluar.

MOBILE
- Sidebar jadi drawer geser dari kiri; tambahkan bottom navigation bar glass (maks 4-5 item
  utama per role) dengan safe-area padding. Topbar ringkas.

TRANSISI
- PageTransition antar-halaman (fade + slide 8-12px, durasi 250-350ms). Progress bar tipis
  gradient di atas layar saat navigasi.

KRITERIA SELESAI
- Tidak ada lagi nama ikon yang tampil sebagai teks. Semua label Indonesia.
- Navigasi benar untuk setiap role; redirect/guard bawaan tetap berfungsi.
- Lolos typecheck + build; cek manual di lebar 375px, 768px, 1440px, light dan dark.
- Commit: `feat(ui): fase 2 app shell`.
```

---

## FASE 3: Redesign Per Halaman (jalankan sub-fase satu per satu)

### 3A. Landing Page Publik (halaman "/")

```text
FASE 3A: Landing page publik baru di route "/".
Periksa dulu apakah "/" saat ini hanya redirect ke login atau ke dashboard sesuai sesi. Jika
pengguna sudah login, perilaku redirect ke dashboard sesuai role HARUS tetap. Hanya
pengunjung anonim yang melihat landing page.

BAGIAN-BAGIAN (semua Bahasa Indonesia, copy singkat dan meyakinkan, tanpa klaim angka palsu)
1. Navbar glass sticky: logo, tautan anchor (Fitur, Peran, Cara Kerja), ThemeToggle, tombol
   "Masuk" gradient.
2. Hero: latar `.mesh-bg` emerald/teal dengan blob bergerak dan efek PARALLAX halus mengikuti
   scroll/kursor. Headline besar dengan gradient text, contoh:
   "Pantau perkembangan akademik santri, kapan saja, di mana saja." Subjudul 1-2 kalimat,
   dua CTA ("Masuk ke Portal", "Lihat Fitur"). Di sisi kanan/bawah: mockup dashboard dalam
   bingkai glass yang melayang dan miring sedikit (3D tilt mengikuti kursor).
3. Fitur (bento grid, kartu besar-kecil berbeda ukuran): Rapor & nilai real-time, Early
   Warning santri berisiko, Plotting ustadz, Cetak rapor PDF, Keamanan data per peran, Akses
   dari HP. Tiap kartu punya ikon lucide, hover-glow mengikuti kursor.
4. Peran: 3 kartu (Wali Santri, Ustadz, Super Admin) dengan daftar manfaat singkat.
5. Cara Kerja: 3 langkah bernomor dengan garis penghubung yang tergambar saat di-scroll.
6. CTA penutup dengan latar gradient dan tombol Masuk.
7. Footer sederhana (nama pesantren sebagai placeholder yang mudah diganti, tahun otomatis).

ANIMASI: scroll reveal bertahap (stagger), counter pada angka bila ada, tombol magnetic
hover, gradient border berputar pelan di kartu utama. Semua dimatikan bila reduced-motion.
SEO dasar: metadata title/description, Open Graph, semantic HTML (h1 tunggal).
Selesai bila: skor Lighthouse performa tidak anjlok (hindari gambar berat, pakai SVG/CSS),
responsif 375px sampai 1440px, light dan dark rapi. Commit: `feat(ui): landing page`.
```

### 3B. Halaman Login

```text
FASE 3B: Redesign halaman login. JANGAN ubah logika autentikasi, validasi server, atau redirect.

- Layout dua kolom di desktop: kiri panel visual (mesh gradient emerald/teal, logo, kutipan
  singkat/nilai pesantren, elemen mengambang dengan parallax halus), kanan kartu login glass.
  Di mobile: satu kolom, panel visual jadi header ringkas.
- Form: input dengan ikon, label mengambang, tombol tampil/sembunyikan password, state loading
  pada tombol, pesan error inline dengan animasi shake halus, dan toast untuk kegagalan.
- Fokus input: ring gradient. Tombol utama gradient dengan efek shine saat hover.
- ThemeToggle di pojok, link kembali ke beranda.
- Autofocus ke input pertama, dukung Enter untuk submit, aria-live untuk pesan error.
Selesai bila alur login semua role tetap bekerja persis seperti sebelumnya. Commit:
`feat(ui): login`.
```

### 3C. Dashboard Super Admin dan Halaman Kelola

```text
FASE 3C: Dasbor Super Admin + halaman Kelas, Mata Pelajaran, Santri, Plotting Ustadz.
Pertahankan semua query dan aksi CRUD yang ada; ubah hanya tampilan dan interaksi.

DASBOR
- Header sambutan dinamis ("Selamat pagi/siang/sore, Super Admin") + chip tahun ajaran.
- Kartu statistik (Total Kelas, Mata Pelajaran, Santri, Ustadz, Plotting Pengampu) dengan
  AnimatedCounter, ikon dalam lingkaran gradient, dan indikator kecil (sparkline dekoratif
  boleh; JANGAN mengarang data tren yang tidak ada di database).
- "Aksi Cepat" dibuat bento/tile besar dengan ikon, deskripsi satu baris, dan panah yang
  bergerak saat hover. Hilangkan kesan tombol datar.
- Bagian "Ringkasan Early Warning" (jika datanya tersedia dari query yang sudah ada): daftar
  singkat santri berisiko + tautan ke Analitik. Bila belum ada data, tampilkan EmptyState.

HALAMAN KELOLA (tabel)
- Komponen DataTable seragam: pencarian instan, filter, sort kolom, sticky header,
  skeleton saat loading, EmptyState ilustratif, baris dengan hover-glow, aksi di menu titik
  tiga. Di mobile tabel berubah menjadi daftar kartu.
- Form tambah/ubah dalam dialog/sheet glass dengan validasi inline dan toast sukses/gagal.
- Konfirmasi hapus lewat dialog, bukan alert().
Commit: `feat(ui): super admin`.
```

### 3D. Dashboard Wali Santri (prioritas, mobile-first)

```text
FASE 3D: Redesign /wali (Dashboard Wali Santri). Ini halaman yang paling sering dibuka dari
HP, jadi desain mobile-first. Jangan ubah query nilai, filter anak/tahun ajaran, atau fungsi
"Cetak Rapor" / export PDF.

- Header: sapaan, pemilih anak sebagai chip/avatar horizontal (bukan select polos) dan pemilih
  semester/tahun ajaran. Tombol "Cetak Rapor" gradient yang jelas.
- Kartu KPI (Total Anak, Rata-rata Kelas, Anak Aktif) dengan AnimatedCounter, glass, ikon rapi.
- GRAFIK NILAI (perbaiki total bug yang ada):
  - Pakai Recharts, tinggi tetap 320px (desktop) dan 260px (mobile), margin cukup.
  - Bar dengan gradient: hijau/emerald untuk tuntas, rose untuk di bawah KKM; garis referensi
    putus-putus bertanda "KKM". Radius bar atas membulat, tooltip glass berisi nama mapel,
    nilai, dan status.
  - Label sumbu-X TIDAK miring: potong dengan ellipsis atau gunakan bar horizontal di mobile.
  - Animasi bar tumbuh saat masuk viewport.
- Tabel nilai: baris mapel dengan progress bar mini, badge nilai berwarna sesuai ketuntasan,
  predikat, dan ringkasan di bawah (rata-rata, mapel tertinggi, mapel perlu perhatian).
- Empty/loading state yang rapi. Konten tidak boleh terpotong di 375px.
Commit: `feat(ui): dashboard wali`.
```

### 3E. Dashboard Ustadz

```text
FASE 3E: Halaman area Ustadz (daftar kelas/mapel yang diampu dan input nilai).
Pertahankan seluruh logika simpan nilai dan hak akses RLS.

- Kartu kelas/mapel yang diampu dengan progres pengisian nilai (hanya jika bisa dihitung dari
  data yang sudah ada).
- Tabel input nilai bergaya spreadsheet: navigasi dengan Tab/Enter, validasi rentang 0-100
  inline, indikator perubahan belum disimpan, tombol "Simpan" yang sticky di bawah (mobile),
  toast sukses/gagal, dan status loading per baris/tombol.
- Highlight otomatis nilai di bawah KKM (rose lembut) dan nilai kosong (amber lembut).
Commit: `feat(ui): ustadz`.
```

### 3F. Analitik dan Early Warning

```text
FASE 3F: Halaman "Analitik & Early Warning". Pertahankan sumber data dan perhitungan yang ada.

- Filter (kelas, mapel, semester) dalam bar glass yang rapi.
- Ringkasan: kartu jumlah santri Aman / Perlu Perhatian / Berisiko dengan warna semantik dan
  counter.
- Visual: distribusi risiko (donut atau bar bertumpuk), rata-rata nilai per mapel (bar dengan
  garis KKM), dan daftar santri berisiko dengan badge tingkat risiko, alasan singkat, dan
  tautan detail. Semua chart Recharts dengan tooltip glass, animasi masuk, dan tampilan
  serasi di dark mode.
- EmptyState informatif bila belum ada data. Pastikan tidak ada angka yang dikarang.
Commit: `feat(ui): analitik`.
```

---

## FASE 4: Polish, Performa, dan QA

```text
FASE 4: Finishing menyeluruh. Tidak ada fitur baru, hanya penyempurnaan.

1. KONSISTENSI: telusuri semua halaman, samakan spacing (skala 4/8px), radius, bayangan,
   ukuran font, dan gaya tombol/kartu. Hapus sisa style lama yang bentrok dan kelas CSS mati.
2. MICRO-INTERACTION: tombol (press scale 0.97), kartu (hover-glow + lift tipis), ikon (gerak
   halus saat hover), checkbox/switch beranimasi, skeleton shimmer di semua pemuatan data,
   transisi antar-state yang halus. Semua menghormati reduced-motion.
3. DARK MODE: audit kontras setiap halaman, perbaiki teks/ikon yang tenggelam, chart, tooltip,
   input, dan border.
4. RESPONSIF: uji manual di 375, 414, 768, 1024, 1440 px. Tidak ada scroll horizontal tak
   disengaja, tidak ada teks terpotong, tabel aman di mobile.
5. PERFORMA: pastikan animasi hanya memakai transform/opacity, lazy-load komponen berat
   (chart, command palette), gunakan next/font dan next/image, hindari layout shift. Tidak ada
   library berat yang tidak terpakai.
6. AKSESIBILITAS: focus ring, urutan tab, aria-label, kontras AA, heading berurutan.
7. KEBERSIHAN KODE: hapus halaman /_design sementara, komponen tak terpakai, console.log.
   Pastikan `npm run typecheck` dan `npm run build` lulus tanpa warning baru.
8. LAPORAN: buat `UI-REDESIGN-REPORT.md` berisi daftar perubahan per fase, komponen baru,
   cara menambah menu/halaman baru, dan daftar hal yang sengaja tidak disentuh (RBAC/RLS,
   query, auth). JANGAN deploy.
Commit: `chore(ui): fase 4 polish`.
```

---

## Prompt Cadangan (pakai sesuai kebutuhan)

**Kalau hasil kurang "wow":**
```text
Tampilan masih terasa generik. Naikkan kualitas visual: perdalam efek glass (lapisan blur
bertingkat, highlight tepi atas 1px), perkaya gradient mesh, tambah hierarki tipografi (heading
lebih besar dan rapat, angka KPI pakai font mono tabular), tambah micro-interaction pada
elemen yang sering disentuh. Tetap jaga keterbacaan dan performa. Tunjukkan perubahan per
halaman. Jangan ubah logika data.
```

**Kalau ada yang rusak setelah redesign:**
```text
Setelah perubahan terakhir, [jelaskan masalahnya]. Bandingkan dengan commit sebelumnya
(`git diff`), temukan perubahan presentasi yang memutus fungsi, lalu perbaiki dengan perubahan
minimal. Jangan menyentuh logika RBAC/RLS/Supabase. Jalankan typecheck dan build, dan
laporkan akar masalahnya.
```

**Kalau konteks penuh / ganti sesi:**
```text
Lanjutkan redesign UI. Baca git log dan UI-REDESIGN-REPORT.md (atau commit terakhir) untuk
mengetahui fase yang sudah selesai. Patuhi aturan di AGENTS.md. Kerjakan fase berikutnya:
[Fase X].
```
