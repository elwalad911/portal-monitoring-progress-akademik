"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { sortSemestersDesc } from "@/lib/utils/semester";
import {
  AlertCircle,
  Award,
  BookOpen,
  Calendar,
  GraduationCap,
  Layers,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { PageHeader } from "@/components/shared/page-header";
import { FormError } from "@/components/shared/form-controls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface ScoreSummary {
  total_mapel: number;
  rata_rata_nilai: number;
  mapel_umum: number;
  mapel_diniyah: number;
}

interface MataPelajaran {
  nama_mapel: string;
  kategori: string;
  kkm: number;
}

// Type guard
function isMataPelajaranArray(
  item: MataPelajaran | MataPelajaran[]
): item is MataPelajaran[] {
  return Array.isArray(item);
}

function getMataPelajaran(
  item: MataPelajaran | MataPelajaran[] | null
): MataPelajaran | null {
  if (item === null) return null;
  if (isMataPelajaranArray(item)) {
    return item.length > 0 ? item[0] : null;
  }
  return item;
}

interface RawScore {
  nilai_harian: number | null;
  nilai_uts: number | null;
  nilai_uas: number | null;
  nilai_akhir: number | null;
  mata_pelajaran: MataPelajaran[] | MataPelajaran | null;
}

interface RecentScore {
  mapel: string;
  nilai_harian: number;
  nilai_uts: number;
  nilai_uas: number;
  nilai_akhir: number;
  kategori: string;
  kkm: number;
}

const tooltipStyle = {
  backgroundColor: "hsl(var(--popover))",
  border: "1px solid hsl(var(--border))",
  borderRadius: "0.75rem",
  fontSize: "12px",
  color: "hsl(var(--popover-foreground))",
  boxShadow: "0 12px 32px -16px rgba(0,0,0,0.35)",
} as const;

export default function SantriDashboard() {
  const [summary, setSummary] = useState<ScoreSummary | null>(null);
  const [recentScores, setRecentScores] = useState<RecentScore[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [semesters, setSemesters] = useState<string[]>([]);
  const [selectedSemester, setSelectedSemester] = useState("");

  const supabase = createClient();

  useEffect(() => {
    loadDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSemester]);

  async function loadDashboard() {
    setLoading(true);
    setError(null);

    try {
      // Get current user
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
        .select("id, full_name, email, role")
        .eq("id", user.id)
        .single();
      if (profileError || !profile) {
        setError("Profile tidak ditemukan");
        return;
      }

      // Get santri data
      const { data: santri, error: santriError } = await supabase
        .from("santri")
        .select("id, nis, kelas_id, profiles!santri_profile_id_fkey(full_name, email)")
        .eq("profile_id", user.id)
        .single();
      if (santriError) {
        // Data santri boleh kosong; halaman tetap menampilkan ringkasan kosong.
      }

      // Get unique semesters
      const { data: semestersData, error: semestersError } = await supabase
        .from("akademik_scores")
        .select("semester")
        .eq("santri_id", santri?.id ?? "")
        .order("semester", { ascending: false });
      if (!semestersError && semestersData) {
        const uniqueSemesters = sortSemestersDesc([
          ...new Set(semestersData.map((s) => s.semester)),
        ]);
        setSemesters(uniqueSemesters);
        if (uniqueSemesters.length > 0 && !selectedSemester) {
          setSelectedSemester(uniqueSemesters[0]);
        }
      }

      // Get scores for selected semester
      if (santri?.id && selectedSemester) {
        const { data: scoresRaw, error: scoresError } = await supabase
          .from("akademik_scores")
          .select(
            `
            nilai_harian,
            nilai_uts,
            nilai_uas,
            nilai_akhir,
            mata_pelajaran (nama_mapel, kategori, kkm)
          `
          )
          .eq("santri_id", santri.id)
          .eq("semester", selectedSemester);

        if (scoresError) {
          setError("Gagal memuat nilai");
          return;
        }

        // Type assertion untuk scores
        const scores = (scoresRaw as RawScore[])
          .slice()
          .sort((a, b) =>
            (getMataPelajaran(a.mata_pelajaran)?.nama_mapel || "").localeCompare(
              getMataPelajaran(b.mata_pelajaran)?.nama_mapel || ""
            )
          );

        // Calculate summary
        if (scores && scores.length > 0) {
          const totalNilai = scores.reduce(
            (sum, s) => sum + (s.nilai_akhir || 0),
            0
          );
          const umumCount = scores.filter(
            (s) => getMataPelajaran(s.mata_pelajaran)?.kategori === "UMUM"
          ).length;
          const diniyahCount = scores.filter(
            (s) => getMataPelajaran(s.mata_pelajaran)?.kategori === "DINIYAH"
          ).length;

          setSummary({
            total_mapel: scores.length,
            rata_rata_nilai: parseFloat((totalNilai / scores.length).toFixed(2)),
            mapel_umum: umumCount,
            mapel_diniyah: diniyahCount,
          });

          setRecentScores(
            scores.map((s) => {
              const mp = getMataPelajaran(s.mata_pelajaran);
              return {
                mapel: mp?.nama_mapel || "-",
                nilai_harian: s.nilai_harian || 0,
                nilai_uts: s.nilai_uts || 0,
                nilai_uas: s.nilai_uas || 0,
                nilai_akhir: s.nilai_akhir || 0,
                kategori: mp?.kategori || "UMUM",
                kkm: Number(mp?.kkm) || 0,
              };
            })
          );
        }
      }
    } catch {
      setError("Terjadi kesalahan saat memuat data");
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-8 w-64 max-w-full" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-28 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-[320px] w-full rounded-2xl" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-4">
        <PageHeader
          eyebrow="Ruang Santri"
          title="Dasbor Santri"
          description="Lacak perkembangan akademik Anda."
          icon={<GraduationCap className="h-5 w-5" />}
        />
        <FormError message={error} />
      </div>
    );
  }

  const rataRata = summary?.rata_rata_nilai || 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Ruang Santri"
        title="Dasbor Santri"
        description="Ringkasan nilai dan perkembangan belajar Anda pada semester terpilih."
        icon={<GraduationCap className="h-5 w-5" />}
        meta={
          <Badge variant="success" className="gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
            Santri aktif
          </Badge>
        }
        actions={
          semesters.length > 0 ? (
            <div className="flex items-center gap-2">
              <label
                htmlFor="semester-santri"
                className="text-sm font-medium text-muted-foreground"
              >
                Semester
              </label>
              <select
                id="semester-santri"
                value={selectedSemester}
                onChange={(e) => setSelectedSemester(e.target.value)}
                className="h-11 rounded-xl border border-input bg-background px-3 pr-8 text-sm text-foreground transition-colors hover:border-border focus-visible:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                {semesters.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          ) : undefined
        }
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="hover-lift border-border/70 bg-card/70 p-5 backdrop-blur">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Rata-rata Nilai
            </p>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
              <Award className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold tabular-nums text-foreground">
            {rataRata}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Dari {summary?.total_mapel || 0} mata pelajaran
          </p>
        </Card>

        <Card className="hover-lift border-border/70 bg-card/70 p-5 backdrop-blur">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Mata Pelajaran
            </p>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-500/10 text-teal-700 dark:text-teal-300">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-3 flex gap-6">
            <div>
              <p className="text-2xl font-bold tabular-nums text-foreground">
                {summary?.mapel_umum || 0}
              </p>
              <p className="text-xs text-muted-foreground">Umum</p>
            </div>
            <div>
              <p className="text-2xl font-bold tabular-nums text-foreground">
                {summary?.mapel_diniyah || 0}
              </p>
              <p className="text-xs text-muted-foreground">Diniyah</p>
            </div>
          </div>
        </Card>

        <Card className="hover-lift border-border/70 bg-card/70 p-5 backdrop-blur">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Status
            </p>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/10 text-sky-700 dark:text-sky-300">
              <TrendingUp className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold text-foreground">Aktif</p>
          <p className="mt-1 text-xs text-muted-foreground">Santri aktif</p>
        </Card>

        <Card className="hover-lift border-border/70 bg-card/70 p-5 backdrop-blur">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Semester
            </p>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-300">
              <Calendar className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 truncate text-2xl font-bold text-foreground">
            {selectedSemester || "-"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Tahun ajaran</p>
        </Card>
      </div>

      {/* Grafik Nilai */}
      {recentScores.length > 0 && (
        <Card className="border-border/70 bg-card/70 p-5 backdrop-blur sm:p-6">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-foreground">
                Grafik Nilai per Mata Pelajaran
              </h2>
              <p className="text-sm text-muted-foreground">
                Semester {selectedSemester} — hijau tuntas, merah di bawah KKM.
              </p>
            </div>
            <Badge variant="outline" className="gap-1">
              <Layers className="h-3 w-3" aria-hidden="true" />
              {recentScores.length} mapel
            </Badge>
          </div>
          <div
            className="h-80 w-full"
            role="img"
            aria-label={`Grafik batang nilai akhir ${recentScores.length} mata pelajaran pada semester ${selectedSemester}.`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={recentScores.map((score) => ({
                  nama: score.mapel,
                  nilai: score.nilai_akhir,
                  kkm: score.kkm,
                }))}
                margin={{ top: 8, right: 12, bottom: 72, left: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#64748b"
                  strokeOpacity={0.25}
                  vertical={false}
                />
                <XAxis
                  dataKey="nama"
                  interval={0}
                  angle={-20}
                  textAnchor="end"
                  height={78}
                  tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                  tickLine={false}
                  axisLine={{ stroke: "hsl(var(--border))" }}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                  tickLine={false}
                  axisLine={false}
                  width={32}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  cursor={{ fill: "hsl(var(--muted))", opacity: 0.4 }}
                />
                <Bar
                  dataKey="kkm"
                  name="KKM"
                  fill="#94a3b8"
                  fillOpacity={0.35}
                  radius={[4, 4, 0, 0]}
                />
                <Bar dataKey="nilai" name="Nilai Akhir" radius={[4, 4, 0, 0]}>
                  {recentScores.map((score, index) => (
                    <Cell
                      key={index}
                      fill={
                        score.nilai_akhir >= score.kkm ? "#059669" : "#e11d48"
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      {/* Recent Scores */}
      <Card className="overflow-hidden border-border/70 bg-card/70 backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 p-5">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Nilai Terbaru
            </h2>
            <p className="text-sm text-muted-foreground">
              Rincian nilai harian, UTS, dan UAS.
            </p>
          </div>
          <Badge variant="secondary">{selectedSemester || "—"}</Badge>
        </div>

        {recentScores.length > 0 ? (
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-border/70 bg-muted/40">
                  {[
                    "Mata Pelajaran",
                    "Kategori",
                    "Harian",
                    "UTS",
                    "UAS",
                    "Nilai Akhir",
                  ].map((label, index) => (
                    <th
                      key={label}
                      scope="col"
                      className={cn(
                        "whitespace-nowrap px-5 py-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground",
                        index >= 2 ? "text-center" : "text-left"
                      )}
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recentScores.map((score) => (
                  <tr
                    key={score.mapel}
                    className="border-b border-border/50 transition-colors last:border-0 hover:bg-emerald-500/[0.045]"
                  >
                    <td className="whitespace-nowrap px-5 py-3.5 font-medium text-foreground">
                      {score.mapel}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <Badge
                        variant={score.kategori === "UMUM" ? "info" : "secondary"}
                      >
                        {score.kategori}
                      </Badge>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-center tabular-nums text-muted-foreground">
                      {score.nilai_harian}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-center tabular-nums text-muted-foreground">
                      {score.nilai_uts}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-center tabular-nums text-muted-foreground">
                      {score.nilai_uas}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-center">
                      <span
                        className={cn(
                          "inline-flex min-w-11 justify-center rounded-lg px-2 py-1 text-sm font-bold tabular-nums",
                          score.nilai_akhir >= score.kkm
                            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                            : "bg-rose-500/10 text-rose-700 dark:text-rose-300"
                        )}
                      >
                        {score.nilai_akhir}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={<AlertCircle className="h-7 w-7" />}
            title="Belum ada nilai untuk semester ini"
            description="Nilai akan tampil setelah ustadz menginputnya. Coba pilih semester lain."
            action={
              semesters.length > 1 ? (
                <Button
                  variant="outline"
                  onClick={() => setSelectedSemester(semesters[0])}
                >
                  Semester terbaru
                </Button>
              ) : undefined
            }
          />
        )}
      </Card>
    </div>
  );
}
