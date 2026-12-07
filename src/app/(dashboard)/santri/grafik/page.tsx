"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle, TrendingDown, TrendingUp } from "lucide-react";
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
        .select(`
          semester,
          nilai_akhir,
          mapel:mata_pelajaran (nama_mapel, kkm)
        `)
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
        .select(`
          nilai_akhir,
          mapel:mata_pelajaran (nama_mapel, kkm)
        `)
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
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-slate-900" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-600 flex items-center gap-3">
        <AlertCircle className="h-5 w-5" />
        <p className="text-sm">{error}</p>
      </div>
    );
  }

  if (semesterPoints.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
        <AlertCircle className="h-10 w-10 text-slate-300 mx-auto mb-3" />
        <p className="text-slate-600 font-medium">Belum ada data nilai</p>
        <p className="text-sm text-slate-500 mt-1">
          Grafik akan muncul setelah ustadz menginput nilai.
        </p>
      </div>
    );
  }

  const latest = semesterPoints[semesterPoints.length - 1];
  const previous = semesterPoints[semesterPoints.length - 2];
  const selisih = previous ? latest.rata_rata - previous.rata_rata : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Grafik Perkembangan
          </h1>
          <p className="text-sm text-muted-foreground">
            Lihat tren rata-rata nilai dan perbandingan dengan KKM.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-slate-700">Semester:</label>
          <select
            value={selectedSemester}
            onChange={(e) => setSelectedSemester(e.target.value)}
            className="border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {semesterPoints.map((point) => (
              <option key={point.semester} value={point.semester}>
                {point.semester}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">
              Rata-rata Semester Ini
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-900">
              {latest.rata_rata}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              dari {latest.total_mapel} mata pelajaran
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">
              Perubahan vs Semester Lalu
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div
              className={`text-3xl font-bold flex items-center gap-2 ${
                selisih >= 0 ? "text-emerald-600" : "text-red-600"
              }`}
            >
              {selisih >= 0 ? (
                <TrendingUp className="h-6 w-6" />
              ) : (
                <TrendingDown className="h-6 w-6" />
              )}
              {selisih > 0 ? "+" : ""}
              {previous ? selisih.toFixed(2) : "-"}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {previous
                ? `dibanding ${previous.semester}`
                : "belum ada pembanding"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">
              Semester Terbaik
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-900">
              {Math.max(...semesterPoints.map((point) => point.rata_rata))}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {
                semesterPoints.reduce((best, point) =>
                  point.rata_rata > best.rata_rata ? point : best
                ).semester
              }
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-slate-900">
          Tren Rata-rata per Semester
        </h2>
        <p className="text-sm text-slate-500 mb-4">
          Garis putus-putus menandakan target kelulusan (75).
        </p>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={semesterPoints} margin={{ top: 8, right: 24, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="semester" tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
              <Tooltip />
              <ReferenceLine
                y={75}
                stroke="#f59e0b"
                strokeDasharray="4 4"
                label={{ value: "Target 75", position: "right", fontSize: 11 }}
              />
              <Line
                type="monotone"
                dataKey="rata_rata"
                name="Rata-rata"
                stroke="#2563eb"
                strokeWidth={3}
                dot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-slate-900">
          Nilai vs KKM — {selectedSemester}
        </h2>
        <p className="text-sm text-slate-500 mb-4">
          Hijau tuntas, merah di bawah KKM.
        </p>
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={mapelPoints}
              margin={{ top: 8, right: 12, bottom: 72, left: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="nama"
                interval={0}
                angle={-20}
                textAnchor="end"
                height={78}
                tick={{ fontSize: 11 }}
              />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="kkm" name="KKM" fill="#e2e8f0" radius={[4, 4, 0, 0]} />
              <Bar dataKey="nilai" name="Nilai Akhir" radius={[4, 4, 0, 0]}>
                {mapelPoints.map((point, index) => (
                  <Cell
                    key={index}
                    fill={point.nilai >= point.kkm ? "#059669" : "#dc2626"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
