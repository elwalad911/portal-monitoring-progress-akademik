import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BookOpen,
  Building2,
  CalendarDays,
  ClipboardList,
  Link2,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
} from "lucide-react";
import { createServerClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/shared/page-header";
import { AnimatedCounter } from "@/components/ui/animated-counter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils";
import { formatAngka } from "@/lib/utils/format";

const ACTIVE_SEMESTER =
  process.env.NEXT_PUBLIC_ACTIVE_SEMESTER || "Ganjil 2025/2026";

const KKM_MIN_MAPEL_BERISIKO = 2;

type Relation<T> = T | T[] | null;

interface ScoreRow {
  nilai_akhir: number | null;
  santri_id: string;
  santri: Relation<{
    id: string;
    nis: string;
    profiles: Relation<{ full_name: string }>;
    kelas: Relation<{ nama_kelas: string }>;
  }>;
  mapel: Relation<{ kkm: number }>;
}

function unwrap<T>(value: Relation<T>): T | null {
  if (!value) return null;
  return Array.isArray(value) ? value[0] ?? null : value;
}

function getGreeting(hour: number) {
  if (hour < 11) return "Selamat pagi";
  if (hour < 15) return "Selamat siang";
  if (hour < 18) return "Selamat sore";
  return "Selamat malam";
}

function currentJakartaHour() {
  const formatted = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    hour12: false,
  }).format(new Date());

  return Number(formatted);
}

function formatTanggalPanjang(date: Date) {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

export default async function AdminDashboardPage() {
  const supabase = await createServerClient();

  const [
    { count: totalKelas },
    { count: totalMapel },
    { count: totalSantri },
    { count: totalUstadz },
    { count: totalPengampu },
    { data: scoreRows },
  ] = await Promise.all([
    supabase.from("kelas").select("*", { count: "exact", head: true }),
    supabase.from("mata_pelajaran").select("*", { count: "exact", head: true }),
    supabase.from("santri").select("*", { count: "exact", head: true }),
    supabase
      .from("profiles")
      .select("*", { count: "exact", head: true })
      .eq("role", "ustadz"),
    supabase.from("ustadz_pengampu").select("*", { count: "exact", head: true }),
    supabase
      .from("akademik_scores")
      .select(`
        nilai_akhir,
        santri_id,
        santri!inner (
          id,
          nis,
          profiles!santri_profile_id_fkey (full_name),
          kelas:kelas_id (nama_kelas)
        ),
        mapel:mata_pelajaran (kkm)
      `)
      .eq("semester", ACTIVE_SEMESTER),
  ]);

  const santriMap = new Map<
    string,
    {
      id: string;
      nis: string;
      nama: string;
      kelas: string;
      remedial: number;
      total: number;
      jumlahNilai: number;
    }
  >();

  ((scoreRows || []) as unknown as ScoreRow[]).forEach((score) => {
    const santri = unwrap(score.santri);
    if (!santri) return;

    const profile = unwrap(santri.profiles);
    const kelas = unwrap(santri.kelas);
    const mapel = unwrap(score.mapel);
    const nilai = Number(score.nilai_akhir) || 0;
    const kkm = Number(mapel?.kkm) || 0;

    const existing = santriMap.get(santri.id) ?? {
      id: santri.id,
      nis: santri.nis,
      nama: profile?.full_name || "-",
      kelas: kelas?.nama_kelas || "-",
      remedial: 0,
      total: 0,
      jumlahNilai: 0,
    };

    existing.total += nilai;
    existing.jumlahNilai += 1;
    if (nilai < kkm) existing.remedial += 1;

    santriMap.set(santri.id, existing);
  });

  const santriBerisiko = Array.from(santriMap.values())
    .filter((santri) => santri.remedial >= KKM_MIN_MAPEL_BERISIKO)
    .map((santri) => ({
      ...santri,
      rataRata: santri.jumlahNilai
        ? Number((santri.total / santri.jumlahNilai).toFixed(2))
        : 0,
    }))
    .sort((a, b) => b.remedial - a.remedial || a.rataRata - b.rataRata);

  const tahunAjaran =
    ACTIVE_SEMESTER.match(/\d{4}\s*\/\s*\d{4}/)?.[0]?.replace(/\s/g, "") ||
    ACTIVE_SEMESTER;

  const stats = [
    {
      label: "Total Kelas",
      value: totalKelas ?? 0,
      icon: Building2,
      note: "Terdaftar di sistem",
      accent: "from-emerald-500 to-teal-500",
    },
    {
      label: "Mata Pelajaran",
      value: totalMapel ?? 0,
      icon: BookOpen,
      note: "Kurikulum Umum & Diniyah",
      accent: "from-teal-500 to-cyan-500",
    },
    {
      label: "Total Santri",
      value: totalSantri ?? 0,
      icon: Users,
      note: "Terdaftar di sistem",
      accent: "from-emerald-500 to-lime-500",
    },
    {
      label: "Total Ustadz",
      value: totalUstadz ?? 0,
      icon: UserCheck,
      note: "Akun berperan ustadz",
      accent: "from-cyan-500 to-sky-500",
    },
    {
      label: "Plotting Pengampu",
      value: totalPengampu ?? 0,
      icon: Link2,
      note: "Relasi ustadz–mapel–kelas",
      accent: "from-teal-500 to-emerald-500",
    },
  ];

  const quickActions: Array<{
    href: string;
    title: string;
    description: string;
    icon: LucideIcon;
    featured?: boolean;
    badge: string;
    span: string;
  }> = [
    {
      href: "/admin/santri",
      title: "Kelola Santri",
      description:
        "Tambah santri, atur penempatan kelas, dan hubungkan akun wali.",
      icon: Users,
      featured: true,
      badge: `${formatAngka(totalSantri ?? 0)} santri`,
      span: "sm:col-span-2",
    },
    {
      href: "/admin/kelas",
      title: "Kelola Kelas",
      description: "Atur rombongan belajar dan tahun ajaran.",
      icon: Building2,
      badge: `${formatAngka(totalKelas ?? 0)} kelas`,
      span: "",
    },
    {
      href: "/admin/mapel",
      title: "Kelola Mapel",
      description: "Kurikulum Umum & Diniyah beserta KKM.",
      icon: BookOpen,
      badge: `${formatAngka(totalMapel ?? 0)} mapel`,
      span: "",
    },
    {
      href: "/admin/pengampu",
      title: "Plotting Ustadz",
      description: "Pasangkan ustadz dengan mapel dan kelas.",
      icon: UserCheck,
      badge: `${formatAngka(totalPengampu ?? 0)} plotting`,
      span: "",
    },
    {
      href: "/admin/analytics",
      title: "Analitik & Early Warning",
      description:
        "Pantau santri yang membutuhkan pendampingan akademik pada semester aktif.",
      icon: BarChart3,
      badge:
        santriBerisiko.length > 0
          ? `${formatAngka(santriBerisiko.length)} santri berisiko`
          : "Belum ada santri berisiko",
      span: "sm:col-span-2 lg:col-span-3",
    },
  ];

  const greeting = getGreeting(currentJakartaHour());

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Dasbor"
        title={`${greeting}, Super Admin`}
        description="Ringkasan kondisi akademik pesantren dan akses cepat ke pengelolaan data."
        icon={<Sparkles className="h-5 w-5" aria-hidden="true" />}
        meta={
          <>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card/60 px-3 py-1 text-xs font-medium text-muted-foreground">
              <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
              {formatTanggalPanjang(new Date())}
            </span>
            <Badge variant="success">Tahun Ajaran {tahunAjaran}</Badge>
            <Badge variant="info">Semester {ACTIVE_SEMESTER}</Badge>
          </>
        }
      />

      {/* Kartu statistik */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {stats.map((stat) => (
          <Card
            key={stat.label}
            className="group relative overflow-hidden border-border/70 bg-card/70 p-5 shadow-sm backdrop-blur transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-emerald-500/30 hover:shadow-lg hover:shadow-emerald-500/5 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-10 -top-12 h-28 w-28 rounded-full bg-gradient-to-br from-emerald-500/15 to-teal-500/15 opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100"
            />
            <div className="flex items-start justify-between gap-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {stat.label}
              </p>
              <span
                className={cn(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md shadow-emerald-500/20",
                  stat.accent
                )}
              >
                <stat.icon className="h-5 w-5" aria-hidden="true" />
              </span>
            </div>
            <AnimatedCounter
              value={stat.value}
              className="mt-3 block font-sans text-3xl text-foreground"
            />
            <div className="mt-3 flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <span
                className="h-1.5 w-1.5 rounded-full bg-emerald-500"
                aria-hidden="true"
              />
              {stat.note}
            </div>
          </Card>
        ))}
      </div>

      {/* Aksi cepat */}
      <section className="space-y-3">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">Aksi Cepat</h2>
            <p className="text-sm text-muted-foreground">
              Lompat langsung ke pengelolaan data yang paling sering dipakai.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {quickActions.map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className={cn(
                "group relative flex min-h-[176px] flex-col justify-between overflow-hidden rounded-3xl border border-border/70 bg-card/70 p-5 shadow-sm backdrop-blur transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-emerald-500/40 hover:shadow-xl hover:shadow-emerald-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 motion-reduce:transition-none motion-reduce:hover:translate-y-0",
                action.featured && "p-6",
                action.span
              )}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-12 -top-14 h-40 w-40 rounded-full bg-gradient-to-br from-emerald-500/15 via-teal-500/10 to-cyan-500/10 opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100"
              />

              <div className="relative flex items-start justify-between gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/25">
                  <action.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-background/70 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                  {action.badge}
                </span>
              </div>

              <div className="relative mt-5">
                <h3
                  className={cn(
                    "font-semibold tracking-tight text-foreground",
                    action.featured ? "text-xl" : "text-base"
                  )}
                >
                  {action.title}
                </h3>
                <p
                  className={cn(
                    "mt-1 text-sm leading-relaxed text-muted-foreground",
                    action.featured ? "max-w-md" : "line-clamp-2"
                  )}
                >
                  {action.description}
                </p>
              </div>

              <div className="relative mt-5 flex items-center gap-2 text-sm font-medium text-emerald-700 dark:text-emerald-300">
                <span>Buka halaman</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Ringkasan early warning */}
      <Card className="overflow-hidden border-border/70 bg-card/70 shadow-sm backdrop-blur">
        <div className="flex flex-col gap-3 border-b border-border/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-lg shadow-amber-500/25">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-semibold tracking-tight">
                Ringkasan Early Warning
              </h2>
              <p className="text-xs text-muted-foreground">
                Santri dengan minimal {KKM_MIN_MAPEL_BERISIKO} mata pelajaran di
                bawah KKM · Semester {ACTIVE_SEMESTER}
              </p>
            </div>
          </div>

          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <Link href="/admin/analytics">
              Lihat Analitik
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </div>

        {santriBerisiko.length === 0 ? (
          <EmptyState
            className="px-5"
            icon={<ShieldCheck className="mx-auto h-10 w-10 text-emerald-500" />}
            title="Belum ada santri berisiko"
            description="Data early warning akan tampil di sini setelah nilai semester aktif tersedia dan ada santri di bawah KKM."
            action={
              <Button asChild variant="outline" size="sm">
                <Link href="/admin/analytics">Buka halaman analitik</Link>
              </Button>
            }
          />
        ) : (
          <>
            <ul className="divide-y divide-border/50">
              {santriBerisiko.slice(0, 4).map((santri) => (
                <li
                  key={santri.id}
                  className="flex flex-col gap-2 px-5 py-3.5 transition-colors hover:bg-amber-500/[0.04] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-500/20 to-orange-500/20 text-xs font-semibold text-amber-700 dark:text-amber-300">
                      {santri.nama.charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {santri.nama}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        NIS {santri.nis} · Kelas {santri.kelas}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    <Badge variant="warning">
                      {santri.remedial} mapel di bawah KKM
                    </Badge>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-background/60 px-2.5 py-1 text-[11px] text-muted-foreground">
                      <ClipboardList className="h-3 w-3" aria-hidden="true" />
                      Rata-rata {santri.rataRata}
                    </span>
                  </div>
                </li>
              ))}
            </ul>

            {santriBerisiko.length > 4 && (
              <div className="border-t border-border/60 bg-muted/20 px-5 py-3 text-center text-xs text-muted-foreground">
                +{santriBerisiko.length - 4} santri lain perlu pendampingan —{" "}
                <Link
                  href="/admin/analytics"
                  className="font-medium text-emerald-700 hover:underline dark:text-emerald-300"
                >
                  lihat semua
                </Link>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
}
