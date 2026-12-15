"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  FileText,
  GraduationCap,
  Printer,
  RefreshCw,
  TrendingUp,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { sortSemestersDesc } from "@/lib/utils/semester";
import { AnimatedCounter } from "@/components/ui/animated-counter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// Recharts dimuat hanya saat grafik nilai anak ditampilkan.
const NilaiChart = dynamic(
  () =>
    import("@/components/wali/nilai-chart").then((mod) => mod.NilaiChart),
  {
    ssr: false,
    loading: () => (
      <Skeleton className="h-[260px] w-full rounded-xl sm:h-[320px]" />
    ),
  }
);

interface WaliSummary {
  total_anak: number;
  rata_rata_nilai: number;
  anak_yang_aktif: number;
}

interface Child {
  id: string;
  profile_id: string;
  full_name: string;
  nis: string;
  kelas_nama: string;
}

interface ChildScoreSummary {
  child_id: string;
  child_name: string;
  total_mapel: number;
  rata_rata: number;
  mapel: Array<{
    nama_mapel: string;
    nilai_akhir: number;
    kkm: number;
  }>;
}

interface MataPelajaran {
  nama_mapel: string;
  kategori: string;
  kkm: number;
}

function mapSantriToChild(data: any): Child | null {
  if (!data) return null;
  const profile = Array.isArray(data.profiles) ? data.profiles[0] : data.profiles;
  const kelas = Array.isArray(data.kelas) ? data.kelas[0] : data.kelas;
  return {
    id: data.id,
    profile_id: data.profile_id,
    nis: data.nis,
    full_name: profile?.full_name || "",
    kelas_nama: kelas?.nama_kelas || "",
  };
}

function getMataPelajaran(
  item: MataPelajaran | MataPelajaran[] | null
): MataPelajaran | null {
  if (item === null) return null;
  if (Array.isArray(item)) {
    return item.length > 0 ? item[0] : null;
  }
  return item;
}

/** Predikat mengikuti fungsi yang dipakai rapor PDF. */
function predikatDari(nilai: number) {
  if (nilai >= 85) return "A";
  if (nilai >= 75) return "B";
  if (nilai >= 65) return "C";
  return "D";
}

function inisial(nama: string) {
  const parts = nama.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return parts
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export default function WaliDashboard() {
  const [children, setChildren] = useState<Child[]>([]);
  const [childScores, setChildScores] = useState<
    Record<string, ChildScoreSummary>
  >({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedChild, setSelectedChild] = useState<string>("");
  const [semesters, setSemesters] = useState<string[]>([]);
  const [selectedSemester, setSelectedSemester] = useState("");
  const [summary, setSummary] = useState<WaliSummary | null>(null);
  const [waliName, setWaliName] = useState("");

  const supabase = createClient();

  useEffect(() => {
    loadDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedChild, selectedSemester]);

  async function loadDashboard() {
    setLoading(true);
    setError(null);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
      if (authError || !user) {
        setError("Anda tidak terautentikasi");
        return;
      }

      // Get profile
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();
      if (profileError || !profile) {
        setError("Profile tidak ditemukan");
        return;
      }
      setWaliName(profile.full_name || "");

      // Get children (santri yang wali_profile_id = user.id)
      const { data: santriList, error: santriError } = await supabase
        .from("santri")
        .select(
          `
          id,
          profile_id,
          nis,
          profiles!santri_profile_id_fkey(full_name),
          kelas:kelas (nama_kelas)
        `
        )
        .eq("wali_profile_id", user.id)
        .order("nis");

      let mappedChildren: Child[] = [];
      if (santriError) {
        setChildren([]);
      } else {
        mappedChildren = (santriList || [])
          .map((item: any) => mapSantriToChild(item))
          .filter(Boolean) as Child[];
        setChildren(mappedChildren);
        if (mappedChildren.length > 0 && !selectedChild) {
          setSelectedChild(mappedChildren[0].id);
        }
      }

      // Get unique semesters from scores
      const { data: semestersData, error: semestersError } = await supabase
        .from("akademik_scores")
        .select("semester")
        .in(
          "santri_id",
          santriList?.map((c) => c.id) || []
        )
        .order("semester", { ascending: false });

      let uniqueSemesters: string[] = [];
      if (!semestersError && semestersData) {
        uniqueSemesters = sortSemestersDesc([
          ...new Set(semestersData.map((s) => s.semester)),
        ]);
        setSemesters(uniqueSemesters);
        if (uniqueSemesters.length > 0 && !selectedSemester) {
          setSelectedSemester(uniqueSemesters[0]);
        }
      }

      // Nilai yang ditampilkan: pilihan pengguna, atau default pertama.
      const activeChildId = selectedChild || mappedChildren[0]?.id || "";
      const activeSemester = selectedSemester || uniqueSemesters[0] || "";

      if (activeChildId && activeSemester) {
        const { data: scores, error: scoresError } = await supabase
          .from("akademik_scores")
          .select(
            `
            nilai_akhir,
            mata_pelajaran (nama_mapel, kategori, kkm)
          `
          )
          .eq("santri_id", activeChildId)
          .eq("semester", activeSemester);

        if (scoresError) {
          // Biarkan ringkasan kosong; UI menampilkan empty state.
        } else {
          const scoresTyped = scores as Array<{
            nilai_akhir: number | null;
            mata_pelajaran: MataPelajaran | MataPelajaran[] | null;
          }>;

          const child = mappedChildren.find((c) => c.id === activeChildId);

          if (scoresTyped && scoresTyped.length > 0) {
            const totalNilai = scoresTyped.reduce(
              (sum, s) => sum + (s.nilai_akhir || 0),
              0
            );

            setChildScores((prev) => ({
              ...prev,
              [activeChildId]: {
                child_id: activeChildId,
                child_name: child?.full_name || "Anak",
                total_mapel: scoresTyped.length,
                rata_rata: parseFloat(
                  (totalNilai / scoresTyped.length).toFixed(2)
                ),
                mapel: scoresTyped.map((s) => {
                  const mp = getMataPelajaran(s.mata_pelajaran);
                  return {
                    nama_mapel: mp?.nama_mapel || "-",
                    nilai_akhir: s.nilai_akhir || 0,
                    kkm: Number(mp?.kkm) || 0,
                  };
                }),
              },
            }));
          } else {
            setChildScores((prev) => ({
              ...prev,
              [activeChildId]: {
                child_id: activeChildId,
                child_name: child?.full_name || "Anak",
                total_mapel: 0,
                rata_rata: 0,
                mapel: [],
              },
            }));
          }
        }
      }

      // Ringkasan seluruh anak pada semester aktif.
      const childIds = mappedChildren.map((c) => c.id);
      if (childIds.length === 0) {
        setSummary(null);
      } else if (activeSemester) {
        const { data: allScores, error: allScoresError } = await supabase
          .from("akademik_scores")
          .select("nilai_akhir, santri_id")
          .in("santri_id", childIds)
          .eq("semester", activeSemester);

        if (!allScoresError && allScores && allScores.length > 0) {
          const totalNilai = allScores.reduce(
            (sum, s) => sum + (s.nilai_akhir || 0),
            0
          );
          const totalMapel = allScores.length;
          const anakDenganNilai = new Set(allScores.map((s) => s.santri_id))
            .size;

          setSummary({
            total_anak: mappedChildren.length,
            rata_rata_nilai: parseFloat((totalNilai / totalMapel).toFixed(2)),
            anak_yang_aktif: anakDenganNilai,
          });
        } else {
          setSummary({
            total_anak: mappedChildren.length,
            rata_rata_nilai: 0,
            anak_yang_aktif: 0,
          });
        }
      }
    } catch {
      setError("Terjadi kesalahan saat memuat data");
    } finally {
      setLoading(false);
    }
  }

  const activeChild = children.find((c) => c.id === selectedChild);
  const activeScore = childScores[selectedChild];
  const mapelList = activeScore?.mapel ?? [];

  const stats = useMemo(() => {
    if (mapelList.length === 0) {
      return {
        rataRata: 0,
        tertinggi: null,
        perluPerhatian: [] as typeof mapelList,
      };
    }

    const sorted = [...mapelList].sort(
      (a, b) => b.nilai_akhir - a.nilai_akhir
    );
    return {
      rataRata: activeScore?.rata_rata ?? 0,
      tertinggi: sorted[0] ?? null,
      perluPerhatian: mapelList.filter((m) => m.nilai_akhir < m.kkm),
    };
  }, [mapelList, activeScore?.rata_rata]);

  const hasScores = mapelList.length > 0;
  const isInitialLoading = loading && children.length === 0 && !error;

  const kpiCards = [
    {
      label: "Total Anak",
      shortLabel: "Anak",
      value: summary?.total_anak ?? children.length,
      decimals: 0,
      note: "Santri terdaftar",
      icon: Users,
      accent: "from-emerald-500 to-teal-500",
      shadow: "shadow-emerald-500/25",
      display: null as string | null,
    },
    {
      label: "Rata-rata Kelas",
      shortLabel: "Rata-rata",
      value: summary?.rata_rata_nilai ?? 0,
      decimals: 2,
      note: "Dari semua anak",
      icon: Award,
      accent: "from-cyan-500 to-sky-500",
      shadow: "shadow-cyan-500/25",
      display: summary && summary.anak_yang_aktif > 0 ? null : "—",
    },
    {
      label: "Anak Aktif",
      shortLabel: "Aktif",
      value: summary?.anak_yang_aktif ?? 0,
      decimals: 0,
      note: "Anak dengan nilai",
      icon: TrendingUp,
      accent: "from-teal-500 to-emerald-500",
      shadow: "shadow-teal-500/25",
      display: null as string | null,
    },
  ];

  if (isInitialLoading) {
    return (
      <div className="space-y-5 sm:space-y-6">
        <div className="space-y-3">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-8 w-64 max-w-full" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <Skeleton className="h-36 w-full rounded-2xl" />
        <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-28 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-[260px] w-full rounded-2xl sm:h-[320px]" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-destructive/30 bg-destructive/5 p-6">
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
            <AlertCircle className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-semibold text-foreground">
              Gagal memuat dasbor
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{error}</p>
          </div>
          <Button
            variant="outline"
            onClick={() => loadDashboard()}
            className="h-11 w-full sm:w-auto"
          >
            <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />
            Coba lagi
          </Button>
        </div>
      </Card>
    );
  }

  const sapaan = waliName
    ? `Assalamu'alaikum, ${waliName}`
    : "Assalamu'alaikum";

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/25 sm:flex">
            <GraduationCap className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-400">
              Dasbor Wali Santri
            </p>
            <h1 className="mt-0.5 text-xl font-bold leading-tight tracking-tight text-foreground sm:text-2xl">
              {sapaan}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Pantau perkembangan akademik anak Anda pada semester aktif.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Badge variant="success">
                {summary?.total_anak ?? children.length} anak terdaftar
              </Badge>
              {selectedSemester && (
                <Badge variant="info">Semester {selectedSemester}</Badge>
              )}
            </div>
          </div>
        </div>

        <Button
          asChild
          variant="gradient"
          className="h-11 w-full shrink-0 gap-2 shadow-lg shadow-emerald-500/25 sm:w-auto"
        >
          <Link href="/wali/rapor">
            <Printer className="h-4 w-4" aria-hidden="true" />
            Cetak Rapor
          </Link>
        </Button>
      </div>

      {children.length === 0 ? (
        <Card className="border-border/70 bg-card/70 backdrop-blur">
          <EmptyState
            icon={<Users className="mx-auto h-10 w-10 text-emerald-500" />}
            title="Belum ada anak terdaftar"
            description="Akun Anda belum terhubung dengan data santri. Silakan hubungi admin pesantren untuk mendaftarkan anak Anda."
          />
        </Card>
      ) : (
        <>
          {/* Pemilih anak & semester */}
          <Card className="border-border/70 bg-card/70 shadow-sm backdrop-blur">
            <div className="space-y-4 p-4 sm:p-5">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Pilih anak
                </p>
                <div
                  className="-mx-1 mt-2 flex snap-x snap-mandatory gap-2 overflow-x-auto px-1 pb-1"
                  role="group"
                  aria-label="Pilih anak"
                >
                  {children.map((child) => {
                    const active = child.id === selectedChild;
                    return (
                      <button
                        key={child.id}
                        type="button"
                        onClick={() => setSelectedChild(child.id)}
                        aria-pressed={active}
                        className={cn(
                          "flex min-h-[44px] w-[13rem] shrink-0 snap-start items-center gap-2.5 rounded-2xl border p-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:w-[14rem]",
                          active
                            ? "border-emerald-500/40 bg-emerald-500/10 shadow-sm shadow-emerald-500/10"
                            : "border-border/70 bg-background/40 hover:border-border hover:bg-accent/60"
                        )}
                      >
                        <span
                          className={cn(
                            "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
                            active
                              ? "bg-gradient-to-br from-emerald-500 to-teal-500 text-white"
                              : "bg-gradient-to-br from-emerald-500/15 to-teal-500/15 text-emerald-700 dark:text-emerald-300"
                          )}
                          aria-hidden="true"
                        >
                          {inisial(child.full_name)}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-foreground">
                            {child.full_name || "Tanpa nama"}
                          </span>
                          <span className="block truncate text-[11px] text-muted-foreground">
                            {child.kelas_nama || "Belum ada kelas"} · NIS{" "}
                            {child.nis}
                          </span>
                        </span>
                        {active && (
                          <CheckCircle2
                            className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {semesters.length > 0 && (
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Semester
                  </p>
                  <div
                    className="-mx-1 mt-2 flex gap-2 overflow-x-auto px-1 pb-1"
                    role="group"
                    aria-label="Pilih semester"
                  >
                    {semesters.map((semester) => {
                      const active = semester === selectedSemester;
                      return (
                        <button
                          key={semester}
                          type="button"
                          onClick={() => setSelectedSemester(semester)}
                          aria-pressed={active}
                          className={cn(
                            "min-h-[44px] shrink-0 whitespace-nowrap rounded-xl border px-3.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                            active
                              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                              : "border-border/70 bg-background/40 text-muted-foreground hover:border-border hover:text-foreground"
                          )}
                        >
                          {semester}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </Card>

          {/* KPI */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
            {kpiCards.map((kpi) => (
              <Card
                key={kpi.label}
                className="group relative overflow-hidden border-border/70 bg-card/70 p-3 shadow-sm backdrop-blur sm:p-5"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-8 -top-10 h-24 w-24 rounded-full bg-gradient-to-br from-emerald-500/15 to-teal-500/15 opacity-0 blur-2xl transition-opacity group-hover:opacity-100"
                />
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[10px] font-semibold uppercase leading-tight tracking-wider text-muted-foreground sm:text-[11px]">
                    <span className="whitespace-nowrap sm:hidden">
                      {kpi.shortLabel}
                    </span>
                    <span className="hidden sm:inline">{kpi.label}</span>
                  </p>
                  <span
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-white shadow-md sm:h-9 sm:w-9 sm:rounded-xl",
                      kpi.accent,
                      kpi.shadow
                    )}
                  >
                    <kpi.icon
                      className="h-4 w-4 sm:h-[18px] sm:w-[18px]"
                      aria-hidden="true"
                    />
                  </span>
                </div>
                {kpi.display ? (
                  <p className="mt-2 font-mono text-xl font-bold leading-none text-foreground sm:mt-3 sm:text-3xl">
                    {kpi.display}
                  </p>
                ) : (
                  <AnimatedCounter
                    value={kpi.value}
                    decimals={kpi.decimals}
                    className="mt-2 block font-sans text-xl leading-none text-foreground sm:mt-3 sm:text-3xl"
                  />
                )}
                <p className="mt-2 hidden text-[11px] text-muted-foreground sm:mt-3 sm:block">
                  {kpi.note}
                </p>
              </Card>
            ))}
          </div>

          {/* Grafik */}
          <Card className="overflow-hidden border-border/70 bg-card/70 shadow-sm backdrop-blur">
            <div className="flex flex-col gap-3 border-b border-border/60 p-4 sm:flex-row sm:items-start sm:justify-between sm:p-5">
              <div className="min-w-0">
                <h2 className="text-base font-semibold tracking-tight text-foreground">
                  Grafik Nilai per Mata Pelajaran
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {activeChild?.full_name || "Anak"}
                  {activeChild?.kelas_nama
                    ? ` · Kelas ${activeChild.kelas_nama}`
                    : ""}
                  {selectedSemester ? ` · ${selectedSemester}` : ""}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-sm bg-gradient-to-br from-emerald-500 to-teal-600"
                    aria-hidden="true"
                  />
                  Tuntas
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-sm bg-gradient-to-br from-rose-400 to-rose-700"
                    aria-hidden="true"
                  />
                  Di bawah KKM
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-0 w-4 border-t-2 border-dashed border-amber-500"
                    aria-hidden="true"
                  />
                  KKM
                </span>
              </div>
            </div>

            <div className="p-3 sm:p-5">
              {loading ? (
                <Skeleton className="h-[260px] w-full rounded-xl sm:h-[320px]" />
              ) : hasScores ? (
                <NilaiChart items={mapelList} />
              ) : (
                <EmptyState
                  icon={
                    <BookOpen className="mx-auto h-9 w-9 text-muted-foreground" />
                  }
                  title={
                    selectedSemester
                      ? "Belum ada nilai pada semester ini"
                      : "Pilih semester untuk melihat nilai"
                  }
                  description="Nilai akan tampil setelah ustadz pengampu menginput nilai anak pada semester ini."
                />
              )}
            </div>
          </Card>

          {/* Rincian nilai */}
          <Card className="overflow-hidden border-border/70 bg-card/70 shadow-sm backdrop-blur">
            <div className="flex flex-col gap-2 border-b border-border/60 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div className="min-w-0">
                <h2 className="text-base font-semibold tracking-tight text-foreground">
                  Rincian Nilai
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {activeChild?.full_name || "Anak"}
                  {selectedSemester ? ` · ${selectedSemester}` : ""}
                </p>
              </div>
              {hasScores && (
                <Badge variant="secondary" className="w-fit">
                  {mapelList.length} mata pelajaran
                </Badge>
              )}
            </div>

            {loading ? (
              <div className="divide-y divide-border/50">
                {Array.from({ length: 5 }).map((_, index) => (
                  <div key={index} className="px-4 py-4 sm:px-5">
                    <div className="flex items-center justify-between gap-3">
                      <Skeleton className="h-4 w-40" />
                      <Skeleton className="h-6 w-14 rounded-full" />
                    </div>
                    <Skeleton className="mt-3 h-1.5 w-full rounded-full" />
                  </div>
                ))}
              </div>
            ) : hasScores ? (
              <>
                <ul className="divide-y divide-border/50">
                  {mapelList.map((mapel) => {
                    const tuntas = mapel.nilai_akhir >= mapel.kkm;
                    const nilai = Math.max(
                      0,
                      Math.min(100, mapel.nilai_akhir)
                    );
                    return (
                      <li
                        key={mapel.nama_mapel}
                        className="px-4 py-3.5 transition-colors hover:bg-emerald-500/[0.04] sm:px-5"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-medium leading-snug text-foreground">
                              {mapel.nama_mapel}
                            </p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                              KKM {mapel.kkm}
                            </p>
                          </div>
                          <div className="flex shrink-0 flex-col items-end gap-1">
                            <Badge
                              variant={tuntas ? "success" : "danger"}
                              className="min-w-[2.75rem] justify-center font-mono text-sm"
                            >
                              {mapel.nilai_akhir}
                            </Badge>
                            <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                              Predikat {predikatDari(mapel.nilai_akhir)}
                            </span>
                          </div>
                        </div>

                        <div className="mt-2.5 flex items-center gap-2">
                          <div
                            className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
                            role="progressbar"
                            aria-valuenow={mapel.nilai_akhir}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-label={`Nilai ${mapel.nama_mapel}`}
                          >
                            <div
                              className={cn(
                                "h-full rounded-full transition-[width] duration-700 ease-out",
                                tuntas
                                  ? "bg-gradient-to-r from-emerald-500 to-teal-500"
                                  : "bg-gradient-to-r from-rose-500 to-rose-600"
                              )}
                              style={{ width: `${nilai}%` }}
                            />
                          </div>
                          <span className="w-11 shrink-0 text-right text-[10px] text-muted-foreground">
                            {nilai}/100
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {/* Ringkasan nilai */}
                <div className="grid gap-2.5 border-t border-border/60 bg-muted/20 p-4 sm:grid-cols-3 sm:p-5">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-300">
                      <Award className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                        Rata-rata
                      </p>
                      <p className="font-mono text-sm font-semibold text-foreground">
                        {stats.rataRata}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-300">
                      <TrendingUp className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                        Nilai tertinggi
                      </p>
                      <p className="truncate text-sm font-semibold text-foreground">
                        {stats.tertinggi
                          ? `${stats.tertinggi.nama_mapel} (${stats.tertinggi.nilai_akhir})`
                          : "—"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                        stats.perluPerhatian.length > 0
                          ? "bg-rose-500/10 text-rose-600 dark:text-rose-300"
                          : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300"
                      )}
                    >
                      {stats.perluPerhatian.length > 0 ? (
                        <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                        Perlu perhatian
                      </p>
                      <p className="truncate text-sm font-semibold text-foreground">
                        {stats.perluPerhatian.length > 0
                          ? `${stats.perluPerhatian.length} mapel di bawah KKM`
                          : "Semua mapel tuntas"}
                      </p>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <EmptyState
                icon={
                  <FileText className="mx-auto h-9 w-9 text-muted-foreground" />
                }
                title={
                  selectedSemester
                    ? "Belum ada nilai untuk semester ini"
                    : "Pilih semester untuk melihat nilai"
                }
                description="Rincian nilai per mata pelajaran akan muncul di sini."
                action={
                  <Button asChild variant="outline" size="sm">
                    <Link href="/wali/rapor">
                      <Printer className="mr-2 h-3.5 w-3.5" aria-hidden="true" />
                      Cetak rapor
                    </Link>
                  </Button>
                }
              />
            )}
          </Card>
        </>
      )}
    </div>
  );
}
