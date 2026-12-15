# UI Redesign Report — Portal Monitoring Progres Akademik Santri

Dokumen ini merangkum pekerjaan redesain antarmuka yang dilakukan bertahap pada
aplikasi **Portal Monitoring Progres Akademik Santri** (Next.js App Router,
Tailwind CSS, Supabase). Fokus pekerjaan adalah tampilan, konsistensi,
aksesibilitas, dan performa — **tanpa mengubah logika bisnis**.

---

## 1. Ringkasan

Redesain dilakukan dalam lima fase besar:

| Fase | Fokus | Status |
| --- | --- | --- |
| 1 | Design system (token warna, tipografi, primitives) | Selesai |
| 1.5 | Halaman pratinjau design system sementara | Selesai, lalu dihapus di Fase 4 |
| 2 | App shell (sidebar, topbar, bottom nav, drawer, command palette) | Selesai |
| 3A–3F | Redesain halaman: landing, login, admin, wali, ustadz, analitik | Selesai |
| 4 | Finishing menyeluruh: konsistensi, motion, dark mode, responsif, performa, a11y, kebersihan | Selesai |

Nama commit akhir: **`chore(ui): fase 4 polish`**.

---

## 2. Design System (Fase 1)

### Palet & token

- Brand utama: **emerald + teal**, aksen cyan.
- Token warna disimpan sebagai CSS variable HSL di `src/app/globals.css`
  (`--background`, `--foreground`, `--primary`, `--accent`, `--muted`,
  `--border`, `--ring`, dan seterusnya) dengan varian light dan dark.
- `--primary` di light mode dibuat cukup gelap agar teks putih pada tombol
  memenuhi kontras WCAG AA.
- `--muted-foreground` dinaikkan kontrasnya di kedua tema.
- `--accent` dipakai sebagai **permukaan hover halus**, bukan warna brand,
  sehingga aman untuk teks `foreground` di light maupun dark mode.
- Radius dasar `0.75rem` (12px); kartu memakai `rounded-2xl`/`rounded-3xl`.
- Bayangan memakai kombinasi `shadow-sm` + glow emerald tipis saat hover.

### Tipografi

- Heading/body: **Plus Jakarta Sans** via `next/font/google`
  (`--font-heading`).
- Angka dan kode: **Geist Mono** (`--font-mono`).
- Hierarki: `h1` dari `PageHeader`, `h2` untuk judul section, `h3` untuk
  judul kartu (`CardTitle`).

### Primitives (`src/components/ui/`)

- `button.tsx` — varian default, gradient, destructive, outline, secondary,
  ghost, link, glass; ukuran default 44px, icon 44px.
- `card.tsx` — kartu + header/content/footer.
- `badge.tsx` — varian default, secondary, outline, success, warning, danger,
  info, ghost.
- `input.tsx`, `label.tsx`, `form-controls.tsx` — field dengan focus ring dan
  state error.
- `modal.tsx` — dialog aksesibel (portal, focus trap, Escape, scroll lock).
- `empty-state.tsx`, `skeleton.tsx`, `avatar.tsx`, `action-menu.tsx`,
  `tooltip.tsx`, `theme-toggle.tsx`, `toaster.tsx`.
- `reveal.tsx`, `spotlight.tsx`, `page-transition.tsx`, `animated-counter.tsx`
  — animasi dekoratif yang menghormati `prefers-reduced-motion`.

---

## 3. App Shell (Fase 2)

Lokasi: `src/components/app-shell/`

- **Sidebar** desktop dengan mode collapse (tersimpan di `localStorage`),
  ikon lucide, tooltip saat collapsed.
- **Topbar** dengan breadcrumb, pencarian cepat, notifikasi, theme toggle,
  chip semester, dan menu profil. Semua tombol ikon minimal 44×44px dan
  memiliki `aria-label`.
- **Bottom navigation** mobile memakai ikon lucide (bukan emoji), label selalu
  terlihat, `aria-current="page"`, dan safe-area padding.
- **Mobile drawer** dengan focus trap, Escape untuk menutup, pengembalian
  fokus, dan animasi yang dinonaktifkan saat reduced motion.
- **Command palette** (`cmdk`) dimuat secara lazy melalui `next/dynamic`,
  memiliki input pencarian, navigasi keyboard, Escape, dan pintasan
  **Ctrl/Cmd+K**. Di layar kecil, palette dibuka lewat tombol pencarian di
  topbar.
- **Progress bar** memakai animasi `transform` (bukan `width`).

---

## 4. Halaman (Fase 3)

### 3A — Landing page

- Navbar sticky, hero dengan mesh gradient + noise, mock dashboard, daftar
  fitur, alur kerja, role cards, dan CTA.
- Semua section memakai `Reveal` yang benar-benar menunggu elemen masuk
  viewport.

### 3B — Login

- Layout dua kolom: panel brand gelap + form card glass.
- Floating label, toggle password 44px, error shake, dan focus ring.
- Import primitive dirapikan (tidak lagi lewat barrel `@/components/ui`).

### 3C — Super Admin

- Dashboard dengan stat cards, quick actions, dan ringkasan early warning.
- Master data kelas, mapel, santri, dan plotting ustadz memakai `DataTable`
  (toolbar pencarian, filter, sorting, kartu mobile, konfirmasi hapus).

### 3D — Wali Santri

- Dashboard ringkasan anak, kartu nilai, grafik nilai vs KKM, dan export rapor.
- Grafik dimuat lazy (`NilaiChart`) agar bundle awal ringan.

### 3E — Ustadz

- Dashboard kelas diampu, progress meter, dan gradebook input nilai.
- Gradebook mempertahankan draft nilai sebagai string, sticky save bar di
  mobile, dan payload `ScoreInput[]` yang sama saat menyimpan.

### 3F — Analitik & Early Warning

- Empat kartu ringkasan risiko, donut distribusi risiko, grafik rata-rata
  mapel dengan garis KKM, tabel ringkasan, dan modal detail risiko.
- Level risiko: **aman / perhatian / berisiko** (remedial = nilai < KKM,
  berisiko = minimal 2 remedial).
- Chart dimuat lazy melalui `next/dynamic`.

### Santri (penyelesaian di Fase 4)

- Dashboard santri, grafik perkembangan, dan profil didesain ulang agar
  konsisten dengan design system (sebelumnya masih memakai `slate`, `bg-white`,
  dan spinner lama).
- Grafik diekstrak ke komponen khusus dan dimuat lazy.

### Wali — Export Rapor (penyelesaian di Fase 4)

- Header, filter anak/semester, preview rapor, dan tabel nilai didesain ulang.
- Tabel lebar dibungkus `overflow-x-auto` dengan `min-w` sehingga halaman
  tidak mengalami scroll horizontal.

---

## 5. Finishing Fase 4

### 5.1 Konsistensi

- Semua halaman memakai `PageHeader` (h1 + eyebrow + description + actions),
  `Card` dengan `rounded-2xl`/`border-border/70`, dan grid gap 3/4.
- `CardTitle` diturunkan menjadi `text-lg font-semibold` agar hierarki heading
  tidak menyaingi `h1`.
- Tombol: tinggi default 44px, radius `rounded-xl`, focus ring konsisten.
- Kartu statistik memakai pola yang sama (ikon 36px, label uppercase kecil,
  angka besar `tabular-nums`).
- Sisa style lama (`slate-*`, `bg-white`, `text-red-*`, `bg-blue-*`) di halaman
  santri/wali dihapus.
- Kelas CSS mati dihapus: `.glass`, `.glass-strong`, `.gradient-border`,
  `.mesh-*` yang tidak terpakai, dan shimmer lama.
- Halaman sementara `/dev-design` dihapus beserta komponen yang hanya
  dipakainya: `ui/alert`, `ui/index`, `ui/select`, `ui/table`, `ui/tabs`,
  `shared/loading-skeleton`, `shared/empty-state`.

### 5.2 Micro-interaction

- Tombol: `active:scale-[0.97]` + `motion-reduce:active:scale-100`.
- Kartu: hover lift tipis (`-translate-y-0.5`) + glow emerald.
- Ikon panah bergerak halus saat hover kartu.
- Skeleton shimmer dua tema (terlihat di light dan dark).
- Pencarian cepat dapat dibuka dengan Ctrl/Cmd+K atau tombol pencarian di
  topbar (desktop dan mobile).
- Semua transisi memakai `transform`/`opacity`/warna, bukan layout.
- `prefers-reduced-motion` dimatikan secara global dan per komponen
  (drawer, reveal, page transition, animated counter, progress bar).

### 5.3 Dark mode

- Kontras `--muted-foreground` dinaikkan.
- Border, input, dan ring diperjelas.
- Chart memakai warna yang aman di kedua tema; tooltip memakai
  `hsl(var(--popover))` sehingga tidak “tenggelam”.
- Ikon dan teks sekunder pada kartu memakai pasangan
  `text-*-700 dark:text-*-300`.
- Chip semester, tombol ghost, dan hover state memakai token `accent` yang
  berupa permukaan netral, bukan teal terang.
- Teks error (`--destructive`) di dark mode dibuat lebih terang agar tetap
  ≥4.5:1 di atas kartu gelap; tombol destruktif memakai merah gelap dengan
  teks putih agar kontrasnya aman.

### 5.4 Responsif

Diuji pada lebar 375, 414, 768, 1024, dan 1440 px:

- Tidak ada scroll horizontal pada body.
- Tabel lebar (rapor, gradebook) berada dalam container `overflow-x-auto`.
- `DataTable` otomatis berubah menjadi kartu pada `< md`.
- Grid kartu: 1 kolom di mobile, 2 di tablet, 4 di desktop.
- Bottom nav + safe-area tidak menutupi konten (`pb-28` pada main).
- Teks panjang memakai `truncate`/`break-words` dan `min-w-0`.

### 5.5 Performa

- `next/font` untuk semua font.
- Chart (recharts) dimuat lazy: `NilaiBarChart`, `PerkembanganCharts`,
  `NilaiChart`, `MapelAverageChart`, `RiskDonut`.
- `CommandPalette` dimuat lazy (`ssr: false`).
- Animasi hanya `transform`/`opacity`.
- Skeleton memakai ukuran yang sama dengan konten akhir untuk mengurangi
  layout shift.
- Dependency tak terpakai dihapus dari `package.json`
  (`@radix-ui/react-tabs`, `@radix-ui/react-dialog`); `@radix-ui/react-slot`
  dan `@radix-ui/react-label` dipindah ke `dependencies` karena dipakai di
  runtime.

### 5.6 Aksesibilitas

- Focus ring terlihat pada seluruh kontrol interaktif.
- Tombol ikon memiliki `aria-label`; ikon dekoratif `aria-hidden`.
- Dialog/drawer memakai `role="dialog"`, `aria-modal`, focus trap, Escape,
  dan mengembalikan fokus.
- `aria-current="page"` pada navigasi aktif.
- Chart diberi `role="img"` + ringkasan `aria-label`.
- Heading berurutan (satu `h1` per halaman); teks brand sidebar/drawer bukan
  heading sehingga `h1` selalu heading pertama.
- Target sentuh utama minimal 44px.

### 5.7 Kebersihan kode

- `console.*` dihapus dari halaman aplikasi.
- Halaman `/dev-design` dan komponen mati dihapus.
- `npm run typecheck` dan `npm run build` lulus.
- Build menghasilkan 17 route (sebelumnya 18 karena `/dev-design`).

---

## 6. Komponen Baru

| Komponen | Lokasi | Kegunaan |
| --- | --- | --- |
| `PageHeader` | `src/components/shared/page-header.tsx` | Header halaman standar (eyebrow, judul, deskripsi, aksi) |
| `DataTable` | `src/components/shared/data-table.tsx` | Tabel responsif dengan pencarian, filter, sorting, kartu mobile |
| `FormError`, `TextField`, `SelectField` | `src/components/shared/form-controls.tsx` | Kontrol form konsisten |
| `UstadzStatCard` | `src/components/ustadz/stat-card.tsx` | Kartu statistik ustadz |
| `ProgressMeter` | `src/components/ustadz/progress-meter.tsx` | Indikator progres kelas |
| `StickySaveBar` | `src/components/ustadz/sticky-save-bar.tsx` | Bar simpan nilai di mobile |
| `RiskStatCard`, `RiskDonut`, `RiskDetailModal`, `MapelAverageChart` | `src/components/analytics/` | Komponen analitik & early warning |
| `NilaiChart` | `src/components/wali/nilai-chart.tsx` | Grafik nilai anak (lazy) |
| `NilaiBarChart` | `src/components/santri/nilai-bar-chart.tsx` | Grafik batang nilai santri (lazy) |
| `PerkembanganCharts` | `src/components/santri/perkembangan-charts.tsx` | Grafik tren + nilai vs KKM (lazy) |

---

## 7. Cara Menambah Menu / Halaman Baru

### Menambah halaman

1. Buat file di `src/app/(dashboard)/<role>/<slug>/page.tsx`.
2. Gunakan `PageHeader` untuk judul dan aksi halaman.
3. Bungkus konten dengan `space-y-6`; gunakan `Card` untuk section.
4. Gunakan `Skeleton` saat loading dan `EmptyState` saat data kosong.
5. Pastikan tabel lebar dibungkus `overflow-x-auto` + `min-w`.
6. Verifikasi tampilan di 375px dan dark mode.

### Menambah menu navigasi

1. Tambahkan item ke `NAV_CONFIG` di
   `src/components/app-shell/nav-config.tsx` (label, href, ikon lucide).
2. Tambahkan label breadcrumb ke `BREADCRUMB_LABELS`.
3. Jika ingin muncul di bottom nav mobile, tambahkan href ke
   `MAIN_NAV_BY_ROLE` **dan** metadata label/ikon di
   `src/components/app-shell/bottom-nav.tsx`.
4. Tidak ada perubahan layout tambahan — sidebar, drawer, dan command palette
   membaca konfigurasi yang sama.

### Menambah aksi cepat di dashboard admin

Tambahkan objek ke array `quickActions` di
`src/app/(dashboard)/admin/page.tsx` (judul, deskripsi, href, ikon, badge).

---

## 8. Yang Sengaja Tidak Disentuh

Redesain ini **tidak** mengubah:

- **Autentikasi**: alur login/logout, `createClient`/`createServerClient`,
  session, redirect, dan middleware.
- **RBAC/RLS**: role, policy, dan pembatasan akses di Supabase.
- **Query & RPC**: nama tabel, kolom, relasi, filter, dan bentuk data.
- **Skema database & tipe**: tidak ada migrasi atau perubahan tipe data.
- **Validasi & server actions**: `zod`, `loginSchema`, `upsertScoresBatch`,
  `createMapel`, dan action master data lainnya.
- **Logika nilai**: rumus nilai akhir, KKM, remedial, predikat, dan payload
  simpan nilai.
- **`.env` / konfigurasi deploy**: tidak ada perubahan environment atau
  deployment.
- **Struktur route**: URL yang sudah ada dipertahankan.

Perubahan hanya pada markup, kelas Tailwind, komponen presentasional, dan
pemuatan komponen berat.

---

## 9. Verifikasi

- `npm run typecheck` — lulus.
- `npm run build` — lulus, 17 route.
- Uji manual:
  - 375 / 414 / 768 / 1024 / 1440 px.
  - Light & dark mode.
  - Fokus keyboard dan Escape pada modal/drawer/command palette.
  - Navigasi keyboard (Ctrl/Cmd+K, panah, Enter) pada command palette.
  - Preferensi `prefers-reduced-motion` dihormati lewat reset CSS dan hook
    `useReducedMotion`.
- Tidak ada `console.*` tersisa di halaman aplikasi.
- Tidak ada import ke komponen/halaman yang dihapus.

---

## 10. Catatan

- Halaman `/dev-design` sengaja dihapus setelah design system diterapkan.
- Untuk menambah grafik baru, buat komponen chart terpisah dan muat dengan
  `next/dynamic({ ssr: false })` agar recharts tidak masuk bundle awal.
- Jika mengubah token warna, periksa kembali kontras teks pada tombol
  (`--primary-foreground`) dan permukaan hover (`--accent`).
