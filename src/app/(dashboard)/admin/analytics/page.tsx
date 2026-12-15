"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Info,
  RefreshCw,
  ShieldAlert,
  Users,
  X,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import { sortSemestersDesc } from "@/lib/utils/semester";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/shared/page-header";
import { FormError, SelectField } from "@/components/shared/form-controls";
import {
  DataTable,
  type DataTableColumn,
  type DataTableFilter,
} from "@/components/shared/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { RiskDetailModal } from "@/components/analytics/risk-detail-modal";

// Chart dimuat terpisah: recharts tidak masuk bundle awal halaman analitik.
const MapelAverageChart = dynamic(
  () =>
    import("@/components/analytics/mapel-average-chart").then(
      (mod) => mod.MapelAverageChart
    ),
  {
    ssr: false,
    loading: () => (
      <Skeleton className="mt-6 h-[260px] w-full rounded-xl" />
    ),
  }
);

const RiskDonut = dynamic(
  () =>
    import("@/components/analytics/risk-donut").then((mod) => mod.RiskDonut),
  {
    ssr: false,
    loading: () => (
      <Skeleton className="mx-auto mt-6 h-[188px] w-[188px] rounded-full" />
    ),
  }
);
import { RiskStatCard } from "@/components/analytics/risk-stat";
import {
  formatNilai,
  riskLevelOf,
  type MapelNilai,
  type RiskLevel,
  type SantriRiskRow,
} from "@/components/analytics/types";

const ACTIVE_SEMESTER =
  process.env.NEXT_PUBLIC_ACTIVE_SEMESTER || "Ganjil 2025/2026";

const KKM_MIN_MAPEL_BERISIKO = 2;

type Relation<T> = T | T[] | null;

interface RawScore {
  semester: string;
  nilai_akhir: number | null;
  santri_id: string;
  santri: Relation<{
    id: string;
    nis: string;
    profiles: Relation<{ full_name: string }>;
    kelas: Relation<{ id: string; nama_kelas: string }>;
  }>;
  mapel: Relation<{ id: string; nama_mapel: string; kkm: number }>;
}

function unwrap<T>(value: Relation<T>): T | null {
  if (!value) return null;
  return Array.isArray(value) ? value[0] ?? null : value;
}

const LEVEL_META: Record<
  RiskLevel,
  { label: string; variant: "success" | "warning" | "danger" }
> = {
  aman: { label: "Aman", variant: "success" },
  perhatian: { label: "Perlu perhatian", variant: "warning" },
  berisiko: { label: "Risiko tinggi", variant: "danger" },
};

function persen(bagian: number, total: number) {
  if (total <= 0) return 0;
  return Math.round((bagian / total) * 100);
}

export default function AdminAnalyticsPage() {
  const [scores, setScores] = useState<RawScore[]>([]);
  const [semesters, setSemesters] = useState<string[]>([]);
  const [selectedSemester, setSelectedSemester] = useState("");
  const [selectedKelasId, setSelectedKelasId] = useState("");
  const [selectedMapelId, setSelectedMapelId] = useState("");
  const [detailSantri, setDetailSantri] = useState<SantriRiskRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const supabase = createClient();
      const { data, error: queryError } = await supabase
        .from("akademik_scores")
        .select(`
          semester,
          nilai_akhir,
          santri_id,
          santri!inner (
            id,
            nis,
            profiles!santri_profile_id_fkey (full_name),
            kelas:kelas_id (id, nama_kelas)
          ),
          mapel:mata_pelajaran (id, nama_mapel, kkm)
        `)
        .order("semester", { ascending: false });

      if (queryError) {
        setError(queryError.message);
        return;
      }

      const rows = (data || []) as unknown as RawScore[];
      setScores(rows);

      const unique = sortSemestersDesc([
        ...new Set(rows.map((r) => r.semester).filter(Boolean)),
      ]);
      setSemesters(unique);

      setSelectedSemester((current) => {
        if (current && unique.includes(current)) return current;
        if (unique.includes(ACTIVE_SEMESTER)) return ACTIVE_SEMESTER;
        return unique[0] || "";
      });
    } catch (err: any) {
      setError(err.message || "Gagal memuat data analitik");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Nilai pada semester terpilih — cakupan awal sebelum filter kelas/mapel.
  const semesterScores = useMemo(
    () => scores.filter((score) => score.semester === selectedSemester),
    [scores, selectedSemester]
  );

  const kelasOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const score of semesterScores) {
      const santri = unwrap(score.santri);
      const kelas = santri ? unwrap(santri.kelas) : null;
      if (kelas) map.set(kelas.id, kelas.nama_kelas);
    }
    return [...map.entries()]
      .map(([id, nama]) => ({ id, nama }))
      .sort((a, b) => a.nama.localeCompare(b.nama, "id"));
  }, [semesterScores]);

  // Mapel yang tersedia mengikuti kelas yang sedang dipilih.
  const mapelOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const score of semesterScores) {
      const santri = unwrap(score.santri);
      const kelas = santri ? unwrap(santri.kelas) : null;
      if (selectedKelasId && kelas?.id !== selectedKelasId) continue;
      const mapel = unwrap(score.mapel);
      if (mapel) map.set(mapel.id, mapel.nama_mapel);
    }
    return [...map.entries()]
      .map(([id, nama]) => ({ id, nama }))
      .sort((a, b) => a.nama.localeCompare(b.nama, "id"));
  }, [semesterScores, selectedKelasId]);

  // Jaga agar filter tidak menunjuk kelas/mapel yang tak ada di semester ini.
  useEffect(() => {
    if (selectedKelasId && !kelasOptions.some((o) => o.id === selectedKelasId)) {
      setSelectedKelasId("");
    }
    if (selectedMapelId && !mapelOptions.some((o) => o.id === selectedMapelId)) {
      setSelectedMapelId("");
    }
  }, [kelasOptions, mapelOptions, selectedKelasId, selectedMapelId]);

  const scopedScores = useMemo(() => {
    if (!selectedKelasId && !selectedMapelId) return semesterScores;

    return semesterScores.filter((score) => {
      const santri = unwrap(score.santri);
      if (!santri) return false;
      const kelas = unwrap(santri.kelas);
      const mapel = unwrap(score.mapel);
      if (selectedKelasId && kelas?.id !== selectedKelasId) return false;
      if (selectedMapelId && mapel?.id !== selectedMapelId) return false;
      return true;
    });
  }, [semesterScores, selectedKelasId, selectedMapelId]);

  /**
   * Agregasi per santri — rumus tetap seperti sebelumnya:
   * rata-rata = mean nilai akhir, remedial = nilai akhir < KKM mapel.
   */
  const santriRows = useMemo(() => {
    const map = new Map<string, SantriRiskRow>();

    for (const score of scopedScores) {
      const santri = unwrap(score.santri);
      if (!santri) continue;

      const profile = unwrap(santri.profiles);
      const kelas = unwrap(santri.kelas);
      const mapel = unwrap(score.mapel);
      const nilai = Number(score.nilai_akhir) || 0;
      const kkm = Number(mapel?.kkm) || 0;
      const remedial = nilai < kkm;

      const row =
        map.get(santri.id) ??
        ({
          id: santri.id,
          nis: santri.nis,
          nama: profile?.full_name || "-",
          kelas: kelas?.nama_kelas || "-",
          kelas_id: kelas?.id || "",
          total_mapel: 0,
          rata_rata: 0,
          tuntas: 0,
          remedial: 0,
          mapel_remedial: [],
          mapel_nilai: [],
        } as SantriRiskRow);

      const detail: MapelNilai = {
        id: mapel?.id || `${santri.id}-${row.total_mapel}`,
        nama: mapel?.nama_mapel || "-",
        nilai,
        kkm,
        remedial,
      };

      row.total_mapel += 1;
      row.rata_rata += nilai;
      row.mapel_nilai.push(detail);

      if (remedial) {
        row.remedial += 1;
        row.mapel_remedial.push(detail);
      } else {
        row.tuntas += 1;
      }

      map.set(santri.id, row);
    }

    return [...map.values()]
      .map((row) => ({
        ...row,
        rata_rata: row.total_mapel
          ? Number((row.rata_rata / row.total_mapel).toFixed(2))
          : 0,
      }))
      .sort((a, b) => b.remedial - a.remedial || b.rata_rata - a.rata_rata);
  }, [scopedScores]);

  const amanRows = useMemo(
    () => santriRows.filter((row) => riskLevelOf(row) === "aman"),
    [santriRows]
  );
  const perhatianRows = useMemo(
    () => santriRows.filter((row) => riskLevelOf(row) === "perhatian"),
    [santriRows]
  );
  const berisikoRows = useMemo(
    () => santriRows.filter((row) => riskLevelOf(row) === "berisiko"),
    [santriRows]
  );

  // Santri yang memerlukan pendampingan (remedial >= 1), paling berat di atas.
  const attentionRows = useMemo(
    () =>
      santriRows
        .filter((row) => row.remedial > 0)
        .sort((a, b) => b.remedial - a.remedial || a.rata_rata - b.rata_rata),
    [santriRows]
  );

  const totalNilai = scopedScores.length;
  const totalRemedial = santriRows.reduce((sum, row) => sum + row.remedial, 0);
  const rataRataGlobal = santriRows.length
    ? Number(
        (
          santriRows.reduce((sum, row) => sum + row.rata_rata, 0) /
          santriRows.length
        ).toFixed(2)
      )
    : 0;

  // Rata-rata nilai akhir per mapel + KKM mapel untuk garis acuan.
  const mapelAverages = useMemo(() => {
    const map = new Map<
      string,
      { nama: string; kkm: number; total: number; jumlah: number }
    >();

    for (const score of scopedScores) {
      const mapel = unwrap(score.mapel);
      if (!mapel) continue;
      const nilai = Number(score.nilai_akhir) || 0;
      const current = map.get(mapel.id) ?? {
        nama: mapel.nama_mapel,
        kkm: Number(mapel.kkm) || 0,
        total: 0,
        jumlah: 0,
      };
      current.total += nilai;
      current.jumlah += 1;
      map.set(mapel.id, current);
    }

    return [...map.values()]
      .filter((item) => item.jumlah > 0)
      .map((item) => ({
        nama: item.nama,
        kkm: item.kkm,
        jumlah: item.jumlah,
        rata: Number((item.total / item.jumlah).toFixed(2)),
      }))
      .sort((a, b) => a.nama.localeCompare(b.nama, "id"));
  }, [scopedScores]);

  const filtersActive = Boolean(selectedKelasId || selectedMapelId);

  function resetFilters() {
    setSelectedKelasId("");
    setSelectedMapelId("");
  }

  const tableColumns: Array<DataTableColumn<SantriRiskRow>> = [
    {
      key: "nama",
      label: "Santri",
      render: (row) => {
        const level = riskLevelOf(row);
        return (
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className={cn(
                "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold",
                level === "berisiko"
                  ? "border-rose-500/20 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                  : level === "perhatian"
                  ? "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                  : "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              )}
            >
              {row.nama.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate font-medium text-foreground">{row.nama}</p>
              <p className="font-mono text-[11px] text-muted-foreground">
                NIS {row.nis}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      key: "kelas",
      label: "Kelas",
      render: (row) => <Badge variant="secondary">{row.kelas}</Badge>,
    },
    {
      key: "total_mapel",
      label: "Mapel",
      align: "center",
      hideOnMobile: true,
    },
    {
      key: "rata_rata",
      label: "Rata-rata",
      align: "center",
      render: (row) => (
        <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
          {formatNilai(row.rata_rata)}
        </span>
      ),
    },
    {
      key: "tuntas",
      label: "Tuntas",
      align: "center",
      render: (row) => (
        <span className="font-mono text-xs tabular-nums text-emerald-600 dark:text-emerald-300">
          {row.tuntas}
        </span>
      ),
    },
    {
      key: "remedial",
      label: "Remedial",
      align: "center",
      render: (row) => (
        <span className="font-mono text-xs tabular-nums text-rose-600 dark:text-rose-300">
          {row.remedial}
        </span>
      ),
    },
    {
      key: "status",
      label: "Status",
      sortable: false,
      align: "center",
      render: (row) => {
        const level = riskLevelOf(row);
        return (
          <Badge variant={LEVEL_META[level].variant}>
            {LEVEL_META[level].label}
          </Badge>
        );
      },
    },
  ];

  const tableFilters: Array<DataTableFilter<SantriRiskRow>> = [
    {
      id: "status",
      label: "Status",
      options: [
        { value: "aman", label: "Aman" },
        { value: "perhatian", label: "Perlu perhatian" },
        { value: "berisiko", label: "Risiko tinggi" },
      ],
      getValue: (row) => riskLevelOf(row),
    },
  ];

  const hasData = semesterScores.length > 0;
  const hasScopedData = santriRows.length > 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Analitik"
        title="Analitik & Early Warning"
        description="Pantau sebaran nilai dan santri yang membutuhkan pendampingan akademik pada semester berjalan."
        icon={<BarChart3 className="h-5 w-5" aria-hidden="true" />}
        meta={
          <>
            <Badge variant="info">
              Semester {selectedSemester || "belum dipilih"}
            </Badge>
            <Badge variant="warning">
              Ambang risiko ≥ {KKM_MIN_MAPEL_BERISIKO} mapel di bawah KKM
            </Badge>
            {hasScopedData && (
              <Badge variant="secondary">
                {santriRows.length} santri · {totalNilai} catatan nilai
              </Badge>
            )}
          </>
        }
        actions={
          <>
            <Button
              variant="outline"
              onClick={loadData}
              disabled={loading}
              className="h-11 gap-2"
            >
              <RefreshCw
                className={cn("h-4 w-4", loading && "animate-spin")}
                aria-hidden="true"
              />
              Muat ulang
            </Button>
            <Button asChild variant="outline" className="h-11 gap-2">
              <Link href="/admin/santri">
                <Users className="h-4 w-4" aria-hidden="true" />
                Data Santri
              </Link>
            </Button>
          </>
        }
      />

      {/* Bar filter glass */}
      <Card className="relative overflow-hidden border-border/70 bg-card/60 shadow-sm backdrop-blur-xl">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-500/40 to-transparent"
        />
        <div className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-end">
          <div className="grid flex-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <SelectField
              id="semester"
              label="Semester"
              value={selectedSemester}
              onChange={(value) => {
                setSelectedSemester(value);
                resetFilters();
              }}
              placeholder="Pilih semester"
              disabled={semesters.length === 0}
              options={semesters.map((semester) => ({
                value: semester,
                label: semester,
              }))}
              hint={
                semesters.length === 0 && !loading
                  ? "Belum ada semester dengan nilai"
                  : undefined
              }
            />
            <SelectField
              id="kelas"
              label="Kelas"
              value={selectedKelasId}
              onChange={(value) => {
                setSelectedKelasId(value);
                setSelectedMapelId("");
              }}
              placeholder="Semua kelas"
              disabled={!hasData}
              options={kelasOptions.map((kelas) => ({
                value: kelas.id,
                label: kelas.nama,
              }))}
            />
            <SelectField
              id="mapel"
              label="Mata Pelajaran"
              value={selectedMapelId}
              onChange={setSelectedMapelId}
              placeholder="Semua mata pelajaran"
              disabled={!hasData}
              options={mapelOptions.map((mapel) => ({
                value: mapel.id,
                label: mapel.nama,
              }))}
            />
          </div>

          <div className="flex items-center gap-2 lg:pb-0.5">
            {filtersActive && (
              <Button
                variant="ghost"
                onClick={resetFilters}
                className="h-11 gap-1.5"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                Reset filter
              </Button>
            )}
            <div className="hidden items-center gap-1.5 rounded-xl border border-border/60 bg-background/40 px-3 py-2 text-[11px] text-muted-foreground sm:flex">
              <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {selectedSemester
                  ? `${santriRows.length} santri · ${totalNilai} nilai`
                  : "Pilih semester untuk melihat analitik"}
              </span>
            </div>
          </div>
        </div>
      </Card>

      {error && <FormError message={error} />}

      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Card key={index} className="border-border/70 bg-card/70 p-5">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="mt-4 h-8 w-16" />
                <Skeleton className="mt-3 h-3 w-28" />
              </Card>
            ))}
          </div>
          <div className="grid gap-4 lg:grid-cols-5">
            <Card className="border-border/70 bg-card/70 p-5 lg:col-span-2">
              <Skeleton className="h-5 w-36" />
              <Skeleton className="mx-auto mt-6 h-[188px] w-[188px] rounded-full" />
            </Card>
            <Card className="border-border/70 bg-card/70 p-5 lg:col-span-3">
              <Skeleton className="h-5 w-44" />
              <Skeleton className="mt-6 h-[260px] w-full rounded-xl" />
            </Card>
          </div>
        </div>
      ) : !hasData ? (
        <Card className="border-dashed border-border/70 bg-card/60">
          <EmptyState
            icon={<BookOpen className="mx-auto h-10 w-10 text-emerald-500" />}
            title="Belum ada nilai pada semester ini"
            description="Analitik dan early warning akan tampil otomatis setelah ustadz mengisi nilai santri pada semester yang dipilih."
          />
        </Card>
      ) : !hasScopedData ? (
        <Card className="border-dashed border-border/70 bg-card/60">
          <EmptyState
            icon={
              <AlertTriangle className="mx-auto h-10 w-10 text-amber-500" />
            }
            title="Tidak ada data pada filter ini"
            description="Kombinasi kelas dan mata pelajaran yang dipilih belum memiliki nilai. Coba pilih kombinasi lain atau reset filter."
            action={
              <Button variant="outline" onClick={resetFilters}>
                Reset filter
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <RiskStatCard
              label="Aman"
              value={amanRows.length}
              note={`${persen(
                amanRows.length,
                santriRows.length
              )}% tuntas seluruh mapel`}
              icon={CheckCircle2}
              tone="emerald"
            />
            <RiskStatCard
              label="Perlu Perhatian"
              value={perhatianRows.length}
              note="1 mapel di bawah KKM"
              icon={AlertTriangle}
              tone="amber"
            />
            <RiskStatCard
              label="Berisiko"
              value={berisikoRows.length}
              note={`≥ ${KKM_MIN_MAPEL_BERISIKO} mapel di bawah KKM`}
              icon={ShieldAlert}
              tone="rose"
            />
            <RiskStatCard
              label="Rata-rata Nilai"
              value={rataRataGlobal}
              decimals={2}
              note="Rata-rata akademik pada filter ini"
              icon={Award}
              tone="neutral"
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-5">
            <Card className="border-border/70 bg-card/70 p-5 shadow-sm backdrop-blur lg:col-span-2">
              <div className="mb-4">
                <h2 className="text-sm font-semibold tracking-tight text-foreground">
                  Distribusi Risiko
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Klasifikasi santri berdasarkan jumlah nilai di bawah KKM.
                </p>
              </div>
              <RiskDonut
                aman={amanRows.length}
                perhatian={perhatianRows.length}
                berisiko={berisikoRows.length}
              />
            </Card>

            <Card className="border-border/70 bg-card/70 p-5 shadow-sm backdrop-blur lg:col-span-3">
              <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold tracking-tight text-foreground">
                    Rata-rata Nilai per Mapel
                  </h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Rata-rata nilai akhir dibandingkan KKM masing-masing mapel.
                  </p>
                </div>
                <Badge variant="secondary" className="shrink-0">
                  {mapelAverages.length} mapel
                </Badge>
              </div>
              <MapelAverageChart items={mapelAverages} />
            </Card>
          </div>

          {berisikoRows.length > 0 && (
            <div className="flex items-start gap-3 rounded-2xl border border-rose-500/25 bg-rose-500/[0.07] p-4">
              <ShieldAlert
                className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-300"
                aria-hidden="true"
              />
              <div className="min-w-0 text-sm">
                <p className="font-semibold text-rose-700 dark:text-rose-200">
                  {berisikoRows.length} santri berisiko tinggi
                </p>
                <p className="mt-0.5 leading-relaxed text-rose-700/80 dark:text-rose-200/80">
                  Memiliki minimal {KKM_MIN_MAPEL_BERISIKO} mata pelajaran dengan
                  nilai di bawah KKM pada {selectedSemester}. Prioritaskan
                  pendampingan untuk santri berikut.
                </p>
              </div>
            </div>
          )}

          <Card className="overflow-hidden border-border/70 bg-card/70 shadow-sm backdrop-blur">
            <div className="flex flex-col gap-3 border-b border-border/60 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div className="min-w-0">
                <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight text-foreground">
                  <ShieldAlert
                    className="h-4 w-4 text-rose-500"
                    aria-hidden="true"
                  />
                  Early Warning
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Santri dengan nilai di bawah KKM · {selectedSemester}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="danger" className="gap-1">
                  <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                  {berisikoRows.length} risiko tinggi
                </Badge>
                <Badge variant="warning" className="gap-1">
                  <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                  {perhatianRows.length} perlu perhatian
                </Badge>
              </div>
            </div>

            {attentionRows.length === 0 ? (
              <EmptyState
                icon={
                  <Award className="mx-auto h-10 w-10 text-emerald-500" />
                }
                title="Tidak ada santri berisiko"
                description={`Semua santri tuntas pada minimal ${
                  KKM_MIN_MAPEL_BERISIKO - 1
                } mapel di semester ini.`}
              />
            ) : (
              <ul className="grid gap-3 p-4 sm:p-5 lg:grid-cols-2">
                {attentionRows.map((santri) => {
                  const level = riskLevelOf(santri);

                  return (
                    <li
                      key={santri.id}
                      className={cn(
                        "group relative overflow-hidden rounded-2xl border border-border/70 bg-background/40 p-4 transition-colors",
                        level === "berisiko"
                          ? "hover:border-rose-500/35"
                          : "hover:border-amber-500/35"
                      )}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-3">
                          <span
                            aria-hidden="true"
                            className={cn(
                              "flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
                              level === "berisiko"
                                ? "border-rose-500/25 bg-gradient-to-br from-rose-500/15 to-pink-500/15 text-rose-700 dark:text-rose-300"
                                : "border-amber-500/25 bg-gradient-to-br from-amber-500/15 to-orange-500/15 text-amber-700 dark:text-amber-300"
                            )}
                          >
                            {santri.nama.charAt(0).toUpperCase()}
                          </span>                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-foreground">
                              {santri.nama}
                            </p>
                            <p className="mt-0.5 font-mono text-[11px] leading-tight text-muted-foreground">
                              NIS {santri.nis}
                            </p>
                            <p className="font-mono text-[11px] leading-tight text-muted-foreground">
                              Kelas {santri.kelas}
                            </p>
                          </div>
                        </div>
                        <Badge
                          variant={LEVEL_META[level].variant}
                          className="shrink-0"
                        >
                          {LEVEL_META[level].label}
                        </Badge>
                      </div>

                      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                        <span className="font-mono font-semibold text-foreground">
                          {santri.remedial} dari {santri.total_mapel}
                        </span>{" "}
                        mapel di bawah KKM · rata-rata{" "}
                        <span className="font-mono font-semibold text-foreground">
                          {formatNilai(santri.rata_rata)}
                        </span>
                      </p>

                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {santri.mapel_remedial.map((mapel) => (
                          <span
                            key={`${santri.id}-${mapel.id}`}
                            className="inline-flex max-w-full items-center gap-1 rounded-full border border-rose-500/20 bg-rose-500/10 px-2 py-0.5 text-[10px] font-medium text-rose-700 dark:text-rose-300"
                          >
                            <span className="truncate">{mapel.nama}</span>
                            <span className="shrink-0 font-mono opacity-80">
                              {formatNilai(mapel.nilai)}
                            </span>
                            <span className="shrink-0 opacity-60">
                              / {mapel.kkm}
                            </span>
                          </span>
                        ))}
                      </div>

                      <div className="mt-3 flex items-center gap-3">
                        <div
                          className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
                          role="presentation"
                        >
                          <div
                            className={cn(
                              "h-full rounded-full",
                              level === "berisiko"
                                ? "bg-gradient-to-r from-rose-500 to-pink-500"
                                : "bg-gradient-to-r from-amber-500 to-orange-500"
                            )}
                            style={{
                              width: `${persen(
                                santri.remedial,
                                santri.total_mapel
                              )}%`,
                            }}
                          />
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setDetailSantri(santri)}
                          aria-label={`Lihat detail nilai ${santri.nama}`}
                          className="h-11 shrink-0 gap-1.5 sm:h-9"
                        >
                          Detail
                          <ArrowRight
                            className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <section className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold tracking-tight text-foreground">
                  Ringkasan Semua Santri
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Rekap nilai pada {selectedSemester}
                  {selectedKelasId
                    ? ` · ${kelasOptions.find((k) => k.id === selectedKelasId)?.nama ?? ""}`
                    : ""}

                  {selectedMapelId
                    ? ` · ${mapelOptions.find((m) => m.id === selectedMapelId)?.nama ?? ""}`
                    : ""}
                </p>
              </div>
              <Badge variant="secondary">
                {totalRemedial} nilai di bawah KKM
              </Badge>
            </div>

            <DataTable<SantriRiskRow>
              columns={tableColumns}
              data={santriRows}
              idExtractor={(row) => row.id}
              filters={tableFilters}
              mobileTitleKey="nama"
              searchPlaceholder="Cari nama santri atau NIS..."
              emptyTitle="Belum ada santri dinilai"
              emptyDescription="Nilai santri pada semester ini belum tersedia."
              emptyIcon={
                <Users className="mx-auto h-9 w-9 text-muted-foreground" />
              }
            />
          </section>
        </>
      )}

      <RiskDetailModal
        santri={detailSantri}
        onClose={() => setDetailSantri(null)}
      />
    </div>
  );
}
