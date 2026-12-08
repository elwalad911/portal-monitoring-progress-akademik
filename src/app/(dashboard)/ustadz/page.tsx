import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  BookOpenCheck,
  CalendarDays,
  ClipboardList,
  GraduationCap,
  Layers,
  Sparkles,
  Users,
} from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressMeter } from "@/components/ustadz/progress-meter";
import { UstadzStatCard } from "@/components/ustadz/stat-card";
import { createServerClient } from "@/lib/supabase/server";
import { formatAngka } from "@/lib/utils/format";
import { loadPairProgress, pairKey } from "@/lib/ustadz/progress";

const ACTIVE_SEMESTER =
  process.env.NEXT_PUBLIC_ACTIVE_SEMESTER || "Ganjil 2025/2026";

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

export default async function UstadzDashboardPage() {
  const supabase = await createServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role, email")
    .eq("id", user?.id ?? "")
    .single();

  // Pengampu milik ustadz yang sedang login (dibatasi RLS).
  const { data: pengampu } = await supabase
    .from("ustadz_pengampu")
    .select(
      `
      id,
      kelas_id,
      mapel_id,
      kelas (id, nama_kelas, tingkat, tahun_ajaran),
      mata_pelajaran (id, kode_mapel, nama_mapel, kategori, kkm)
    `
    )
    .eq("ustadz_id", user?.id ?? "")
    .order("kelas_id");

  const assignments = pengampu ?? [];
  const kelasIds = [...new Set(assignments.map((p) => p.kelas_id))];
  const mapelIds = [...new Set(assignments.map((p) => p.mapel_id))];

  const progressMap = await loadPairProgress(
    supabase,
    assignments,
    ACTIVE_SEMESTER
  );

  const santriCount = kelasIds.length
    ? (
        await supabase
          .from("santri")
          .select("*", { count: "exact", head: true })
          .in("kelas_id", kelasIds)
      ).count ?? 0
    : 0;

  let totalTerisi = 0;
  let totalNilai = 0;
  for (const pair of assignments) {
    const progress = progressMap.get(pairKey(pair.kelas_id, pair.mapel_id));
    if (!progress) continue;
    totalTerisi += progress.terisi;
    totalNilai += progress.totalSantri;
  }
  const overallPercent =
    totalNilai > 0 ? Math.round((totalTerisi / totalNilai) * 100) : 0;

  const sortedAssignments = [...assignments].sort((a, b) => {
    const kelasCompare = a.kelas.nama_kelas.localeCompare(b.kelas.nama_kelas);
    if (kelasCompare !== 0) return kelasCompare;
    return a.mata_pelajaran.nama_mapel.localeCompare(
      b.mata_pelajaran.nama_mapel
    );
  });

  const tahunAjaran =
    ACTIVE_SEMESTER.match(/\d{4}\s*\/\s*\d{4}/)?.[0]?.replace(/\s/g, "") ||
    ACTIVE_SEMESTER;

  const greeting = getGreeting(currentJakartaHour());
  const ustadzName = profile?.full_name || "Ustadz";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Area Ustadz"
        title={`${greeting}, ${ustadzName}`}
        description="Kelola nilai santri pada kelas dan mata pelajaran yang Anda ampu."
        icon={<GraduationCap className="h-5 w-5" aria-hidden="true" />}
        meta={
          <>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card/60 px-3 py-1 text-xs font-medium text-muted-foreground">
              <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
              {formatTanggalPanjang(new Date())}
            </span>
            <Badge variant="success">Tahun Ajaran {tahunAjaran}</Badge>
            <Badge variant="info">Semester {ACTIVE_SEMESTER}</Badge>
            <Badge variant="secondary">
              {formatAngka(assignments.length)} plotting pengampu
            </Badge>
          </>
        }
        actions={
          assignments.length > 0 ? (
            <Button
              asChild
              variant="gradient"
              className="h-11 w-full gap-2 shadow-lg shadow-emerald-500/25 sm:w-auto"
            >
              <Link href="/ustadz/gradebook">
                <ClipboardList className="h-4 w-4" aria-hidden="true" />
                Input Nilai
              </Link>
            </Button>
          ) : null
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <UstadzStatCard
          label="Kelas Diampu"
          value={kelasIds.length}
          note="Kelas tempat Anda mengajar"
          icon={GraduationCap}
          accent="from-emerald-500 to-teal-500"
        />
        <UstadzStatCard
          label="Mata Pelajaran"
          value={mapelIds.length}
          note="Mapel yang Anda ampu"
          icon={BookOpen}
          accent="from-teal-500 to-cyan-500"
        />
        <UstadzStatCard
          label="Santri Tercatat"
          value={santriCount}
          note="Santri di kelas yang diampu"
          icon={Users}
          accent="from-cyan-500 to-sky-500"
        />
        <UstadzStatCard
          label="Nilai Terisi"
          value={overallPercent}
          suffix="%"
          note={`${formatAngka(totalTerisi)} dari ${formatAngka(
            totalNilai
          )} nilai semester aktif`}
          icon={ClipboardList}
          accent="from-emerald-500 to-green-500"
        />
      </div>

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">
              Kelas & Mata Pelajaran Diampu
            </h2>
            <p className="text-sm text-muted-foreground">
              Progres pengisian nilai dihitung dari santri dan nilai pada
              semester aktif.
            </p>
          </div>
          {assignments.length > 0 && (
            <Button asChild variant="outline" size="sm" className="h-9 gap-1.5">
              <Link href="/ustadz/kelas">
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                Lihat per kelas
              </Link>
            </Button>
          )}
        </div>

        {sortedAssignments.length === 0 ? (
          <Card className="border-dashed border-border/70 bg-card/60">
            <EmptyState
              icon={
                <BookOpenCheck className="mx-auto h-10 w-10 text-emerald-500" />
              }
              title="Belum ada mata pelajaran yang diampu"
              description="Hubungi Super Admin untuk melakukan plotting kelas dan mata pelajaran terlebih dahulu."
            />
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {sortedAssignments.map((pengampuRow) => {
              const progress = progressMap.get(
                pairKey(pengampuRow.kelas_id, pengampuRow.mapel_id)
              ) ?? { totalSantri: 0, terisi: 0, persen: 0 };

              const kategori = pengampuRow.mata_pelajaran.kategori;
              const tone =
                progress.totalSantri === 0 || progress.terisi === 0
                  ? "amber"
                  : "emerald";

              return (
                <Card
                  key={pengampuRow.id}
                  className="group relative flex flex-col overflow-hidden border-border/70 bg-card/70 p-5 shadow-sm backdrop-blur transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-emerald-500/30 hover:shadow-lg hover:shadow-emerald-500/5 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-12 -top-14 h-36 w-36 rounded-full bg-gradient-to-br from-emerald-500/15 via-teal-500/10 to-cyan-500/10 opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100"
                  />

                  <div className="relative flex items-start justify-between gap-3">
                    <div className="flex min-w-0 gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/25">
                        <BookOpen className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="truncate text-base font-semibold leading-snug text-foreground">
                          {pengampuRow.mata_pelajaran.nama_mapel}
                        </h3>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          Kelas {pengampuRow.kelas.nama_kelas} · Tingkat{" "}
                          {pengampuRow.kelas.tingkat}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="relative mt-3 flex flex-wrap items-center gap-1.5">
                    <Badge variant="secondary" className="font-mono text-[10px]">
                      {pengampuRow.mata_pelajaran.kode_mapel}
                    </Badge>
                    <Badge
                      variant={kategori === "DINIYAH" ? "success" : "info"}
                    >
                      {kategori}
                    </Badge>
                    <Badge variant="outline" className="text-[10px]">
                      KKM {Number(pengampuRow.mata_pelajaran.kkm)}
                    </Badge>
                  </div>

                  <ProgressMeter
                    value={progress.persen}
                    tone={tone}
                    className="relative mt-4"
                    note={
                      progress.totalSantri === 0
                        ? "Belum ada santri di kelas ini"
                        : `${formatAngka(progress.terisi)} dari ${formatAngka(
                            progress.totalSantri
                          )} santri sudah dinilai`
                    }
                  />

                  <Button
                    asChild
                    variant="outline"
                    className="relative mt-4 h-10 w-full justify-between gap-2 group-hover:border-emerald-500/40 group-hover:bg-emerald-500/5"
                  >
                    <Link
                      href={`/ustadz/gradebook?kelas_id=${pengampuRow.kelas_id}&mapel_id=${pengampuRow.mapel_id}`}
                    >
                      Input Nilai
                      <ArrowRight
                        className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </Link>
                  </Button>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <Card className="relative overflow-hidden border-border/70 bg-gradient-to-br from-emerald-500/[0.07] via-card/70 to-teal-500/[0.07] p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/60 text-emerald-600 shadow-sm backdrop-blur dark:bg-white/10 dark:text-emerald-300">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold text-foreground">
                Tips pengisian nilai
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Gunakan Tab atau Enter untuk berpindah sel saat mengisi nilai.
                Nilai di bawah KKM akan ditandai otomatis sebelum disimpan.
              </p>
            </div>
          </div>
          <Button asChild variant="outline" size="sm" className="h-9 shrink-0">
            <Link href="/ustadz/gradebook">Buka gradebook</Link>
          </Button>
        </div>
      </Card>
    </div>
  );
}
