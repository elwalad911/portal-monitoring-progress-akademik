"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { AlertCircle, BarChart3, TrendingDown, TrendingUp } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { PageHeader } from "@/components/shared/page-header";
import { FormError } from "@/components/shared/form-controls";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface RawScore {
  semester: string;
  nilai_akhir: number | null;
  mapel:
    | { nama_mapel: string; kkm: number }
    | { nama_mapel: string; kkm: number }[]
    | null;
}

interface SemesterPoint {
  semester: string;
  rata_rata: number;
  total_mapel: number;
}

interface MapelPoint {
  nama: string;
  nilai: number;
  kkm: number;
}

function unwrap<T>(value: T | T[] | null): T | null {
  if (!value) return null;
  return Array.isArray(value) ? value[0] || null : value;
}

function semesterOrder(semester: string): number {
  const match = semester.match(/(Ganjil|Genap)\s+(\d{4})\/(\d{4})/i);
  if (!match) return 0;
  const year = Number(match[2]);
  const term = match[1].toLowerCase() === "ganjil" ? 1 : 2;
  return year * 10 + term;
}

const tooltipStyle = {
  backgroundColor: "hsl(var(--popover))",
  border: "1px solid hsl(var(--border))",
  borderRadius: "0.75rem",
  fontSize: "12px",
  color: "hsl(var(--popover-foreground))",
  boxShadow: "0 12px 32px -16px rgba(0,0,0,0.35)",
} as const;

export default function SantriGrafikPage() {
  const [semesterPoints, setSemesterPoints] = useState<SemesterPoint[]>([]);
  const [selectedSemester, setSelectedSemester] = useState("");
  const [mapelPoints, setMapelPoints] = useState<MapelPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClient();

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        setError("Sesi Anda berakhir. Silakan login kembali.");
        return;
      }

      const { data: santri, error: santriError } = await supabase
        .from("santri")
        .select("id")
        .eq("profile_id", user.id)
        .single();

      if (santriError || !santri) {
        setError("Data santri tidak ditemukan.");
        return;
      }

      const { data, error: scoresError } = await supabase
        .from("akademik_scores")
        .select(
          `
          semester,
          nilai_akhir,
          mapel:mata_pelajaran (nama_mapel, kkm)
        `
        )
        .eq("santri_id", santri.id);

      if (scoresError) {
        setError(scoresError.message);
        return;
      }

      const rows = (data || []) as unknown as RawScore[];
      const groups = new Map<string, number[]>();

      rows.forEach((row) => {
        if (!row.semester) return;
        const list = groups.get(row.semester) || [];
        list.push(Number(row.nilai_akhir) || 0);
        groups.set(row.semester, list);
      });

      const points = Array.from(groups.entries())
        .map(([semester, values]) => ({
          semester,
          total_mapel: values.length,
          rata_rata: Number(
            (
              values.reduce((sum, value) => sum + value, 0) / values.length
            ).toFixed(2)
          ),
        }))
        .sort((a, b) => semesterOrder(a.semester) - semesterOrder(b.semester));

      setSemesterPoints(points);
      setSelectedSemester(
        points.length > 0 ? points[points.length - 1].semester : ""
      );
    } catch (err: any) {
      setError(err.message || "Gagal memuat data grafik");
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    let active = true;

    async function loadMapel() {
      if (!selectedSemester) {
        setMapelPoints([]);
        return;
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data: santri } = await supabase
        .from("santri")
        .select("id")
        .eq("profile_id", user.id)
        .single();

      if (!santri) return;

      const { data } = await supabase
        .from("akademik_scores")
        .select(
          `
          nilai_akhir,
          mapel:mata_pelajaran (nama_mapel, kkm)
        `
        )
        .eq("santri_id", santri.id)
        .eq("semester", selectedSemester);

      if (!active) return;

      const mapped = ((data || []) as unknown as RawScore[])
        .map((row) => {
          const mapel = unwrap(row.mapel);
          return {
            nama: mapel?.nama_mapel || "-",
            nilai: Number(row.nilai_akhir) || 0,
            kkm: Number(mapel?.kkm) || 0,
          };
        })
        .sort((a, b) => a.nama.localeCompare(b.nama));

      setMapelPoints(mapped);
    }

    loadMapel();
    return () => {
      active = false;
    };
  }, [selectedSemester, supabase]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-8 w-64 max-w-full" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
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
          title="Grafik Perkembangan"
          description="Pantau tren nilai dan capaian Anda dari semester ke semester."
          icon={<BarChart3 className="h-5 w-5" />}
        />
        <FormError message={error} />
      </div>
    );
  }

  if (semesterPoints.length === 0) {
    return (
      <div className="space-y-4">
        <PageHeader
          eyebrow="Ruang Santri"
          title="Grafik Perkembangan"
          description="Pantau tren nilai dan capaian Anda dari semester ke semester."
          icon={<BarChart3 className="h-5 w-5" />}
        />
        <Card className="border-border/70 bg-card/70 p-4 backdrop-blur">
          <EmptyState
            icon={<AlertCircle className="h-7 w-7" />}
            title="Belum ada data nilai"
            description="Grafik akan muncul setelah ustadz menginput nilai untuk semester ini."
          />
        </Card>
      </div>
    );
  }

  const latest = semesterPoints[semesterPoints.length - 1];
  const previous = semesterPoints[semesterPoints.length - 2];
  const selisih = previous ? latest.rata_rata - previous.rata_rata : 0;
  const best = semesterPoints.reduce((currentBest, point) =>
    point.rata_rata > currentBest.rata_rata ? point : currentBest
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Ruang Santri"
        title="Grafik Perkembangan"
        description="Lihat tren rata-rata nilai dan perbandingan capaian dengan KKM."
        icon={<BarChart3 className="h-5 w-5" />}
        actions={
          <div className="flex items-center gap-2">
            <label
              htmlFor="semester-grafik"
              className="text-sm font-medium text-muted-foreground"
            >
              Semester
            </label>
            <select
              id="semester-grafik"
              value={selectedSemester}
              onChange={(e) => setSelectedSemester(e.target.value)}
              className="h-11 rounded-xl border border-input bg-background px-3 pr-8 text-sm text-foreground transition-colors hover:border-border focus-visible:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              {semesterPoints.map((point) => (
                <option key={point.semester} value={point.semester}>
                  {point.semester}
                </option>
              ))}
            </select>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card className="hover-lift border-border/70 bg-card/70 p-5 backdrop-blur">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Rata-rata Semester Ini
          </p>
          <p className="mt-3 text-3xl font-bold tabular-nums text-foreground">
            {latest.rata_rata}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            dari {latest.total_mapel} mata pelajaran
          </p>
        </Card>

        <Card className="hover-lift border-border/70 bg-card/70 p-5 backdrop-blur">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Perubahan vs Semester Lalu
          </p>
          <p
            className={cn(
              "mt-3 flex items-center gap-2 text-3xl font-bold tabular-nums",
              selisih >= 0
                ? "text-emerald-700 dark:text-emerald-300"
                : "text-rose-700 dark:text-rose-300"
            )}
          >
            {selisih >= 0 ? (
              <TrendingUp className="h-6 w-6" aria-hidden="true" />
            ) : (
              <TrendingDown className="h-6 w-6" aria-hidden="true" />
            )}
            {previous ? `${selisih > 0 ? "+" : ""}${selisih.toFixed(2)}` : "-"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {previous
              ? `dibanding ${previous.semester}`
              : "belum ada pembanding"}
          </p>
        </Card>

        <Card className="hover-lift border-border/70 bg-card/70 p-5 backdrop-blur">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Semester Terbaik
          </p>
          <p className="mt-3 text-3xl font-bold tabular-nums text-foreground">
            {best.rata_rata}
          </p>
          <p className="mt-1 truncate text-xs text-muted-foreground">
            {best.semester}
          </p>
        </Card>
      </div>

      <Card className="border-border/70 bg-card/70 p-5 backdrop-blur sm:p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Tren Rata-rata per Semester
            </h2>
            <p className="text-sm text-muted-foreground">
              Garis putus-putus menandakan target kelulusan (75).
            </p>
          </div>
          <Badge variant="warning">Target 75</Badge>
        </div>
        <div
          className="h-72 w-full"
          role="img"
          aria-label={`Grafik garis tren rata-rata nilai dari ${semesterPoints.length} semester.`}
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={semesterPoints}
              margin={{ top: 8, right: 24, left: 0, bottom: 8 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#64748b"
                strokeOpacity={0.25}
                vertical={false}
              />
              <XAxis
                dataKey="semester"
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                tickLine={false}
                axisLine={{ stroke: "hsl(var(--border))" }}
              />
              <YAxis
                domain={[0, 100]}
                width={32}
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                cursor={{ stroke: "hsl(var(--border))" }}
              />
              <ReferenceLine
                y={75}
                stroke="#f59e0b"
                strokeDasharray="4 4"
                label={{
                  value: "Target 75",
                  position: "right",
                  fontSize: 11,
                  fill: "hsl(var(--muted-foreground))",
                }}
              />
              <Line
                type="monotone"
                dataKey="rata_rata"
                name="Rata-rata"
                stroke="#059669"
                strokeWidth={3}
                dot={{ r: 4, fill: "#059669", strokeWidth: 0 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="border-border/70 bg-card/70 p-5 backdrop-blur sm:p-6">
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-foreground">
            Nilai vs KKM — {selectedSemester}
          </h2>
          <p className="text-sm text-muted-foreground">
            Hijau tuntas, merah di bawah KKM.
          </p>
        </div>
        <div
          className="h-80 w-full"
          role="img"
          aria-label={`Grafik batang perbandingan nilai akhir dan KKM untuk ${mapelPoints.length} mata pelajaran.`}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={mapelPoints}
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
                width={32}
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                tickLine={false}
                axisLine={false}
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
                {mapelPoints.map((point, index) => (
                  <Cell
                    key={index}
                    fill={point.nilai >= point.kkm ? "#059669" : "#e11d48"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
