"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { sortSemestersDesc } from "@/lib/utils/semester";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle, AlertTriangle, Award, TrendingDown, Users } from "lucide-react";

const ACTIVE_SEMESTER =
  process.env.NEXT_PUBLIC_ACTIVE_SEMESTER || "Ganjil 2025/2026";

const KKM_MIN_MAPEL_BERISIKO = 2;

interface RawScore {
  semester: string;
  nilai_akhir: number | null;
  santri_id: string;
  santri:
    | {
        id: string;
        nis: string;
        profiles: { full_name: string } | { full_name: string }[] | null;
        kelas: { nama_kelas: string } | { nama_kelas: string }[] | null;
      }
    | {
        id: string;
        nis: string;
        profiles: { full_name: string } | { full_name: string }[] | null;
        kelas: { nama_kelas: string } | { nama_kelas: string }[] | null;
      }[]
    | null;
  mapel:
    | { nama_mapel: string; kkm: number }
    | { nama_mapel: string; kkm: number }[]
    | null;
}

interface SantriRow {
  id: string;
  nis: string;
  nama: string;
  kelas: string;
  total_mapel: number;
  rata_rata: number;
  tuntas: number;
  remedial: number;
  mapel_remedial: Array<{ nama: string; nilai: number; kkm: number }>;
}

function unwrap<T>(value: T | T[] | null): T | null {
  if (!value) return null;
  return Array.isArray(value) ? value[0] || null : value;
}

export default function AdminAnalyticsPage() {
  const [scores, setScores] = useState<RawScore[]>([]);
  const [semesters, setSemesters] = useState<string[]>([]);
  const [selectedSemester, setSelectedSemester] = useState("");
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
            kelas:kelas_id (nama_kelas)
          ),
          mapel:mata_pelajaran (nama_mapel, kkm)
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

  const semesterScores = scores.filter((s) => s.semester === selectedSemester);

  const santriMap = new Map<string, SantriRow>();

  semesterScores.forEach((score) => {
    const santri = unwrap(score.santri);
    if (!santri) return;

    const profile = unwrap(santri.profiles);
    const kelas = unwrap(santri.kelas);
    const mapel = unwrap(score.mapel);
    const nilai = Number(score.nilai_akhir) || 0;
    const kkm = Number(mapel?.kkm) || 0;
    const remedial = nilai < kkm;

    const existing =
      santriMap.get(santri.id) ||
      ({
        id: santri.id,
        nis: santri.nis,
        nama: profile?.full_name || "-",
        kelas: kelas?.nama_kelas || "-",
        total_mapel: 0,
        rata_rata: 0,
        tuntas: 0,
        remedial: 0,
        mapel_remedial: [],
      } as SantriRow);

    existing.total_mapel += 1;
    existing.rata_rata += nilai;
    if (remedial) {
      existing.remedial += 1;
      existing.mapel_remedial.push({
        nama: mapel?.nama_mapel || "-",
        nilai,
        kkm,
      });
    } else {
      existing.tuntas += 1;
    }

    santriMap.set(santri.id, existing);
  });

  const santriRows = Array.from(santriMap.values())
    .map((row) => ({
      ...row,
      rata_rata: row.total_mapel
        ? Number((row.rata_rata / row.total_mapel).toFixed(2))
        : 0,
    }))
    .sort((a, b) => b.remedial - a.remedial || b.rata_rata - a.rata_rata);

  const santriBerisiko = santriRows.filter(
    (s) => s.remedial >= KKM_MIN_MAPEL_BERISIKO
  );

  const totalNilai = semesterScores.length;
  const totalRemedial = santriRows.reduce((sum, s) => sum + s.remedial, 0);
  const rataRataGlobal = santriRows.length
    ? Number(
        (
          santriRows.reduce((sum, s) => sum + s.rata_rata, 0) / santriRows.length
        ).toFixed(2)
      )
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Analitik & Early Warning
          </h1>
          <p className="text-sm text-muted-foreground">
            Pantau santri yang membutuhkan pendampingan akademik.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-slate-700">Semester:</label>
          <select
            value={selectedSemester}
            onChange={(e) => setSelectedSemester(e.target.value)}
            disabled={semesters.length === 0}
            className="border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {semesters.length === 0 && <option value="">Belum ada data</option>}
            {semesters.map((semester) => (
              <option key={semester} value={semester}>
                {semester}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-600 flex items-center gap-3">
          <AlertCircle className="h-5 w-5" />
          <p className="text-sm">{error}</p>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center min-h-[40vh]">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-slate-900" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Santri Dinilai
                </CardTitle>
                <Users className="h-4 w-4 text-blue-600" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-slate-900">
                  {santriRows.length}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  dari {totalNilai} catatan nilai
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Rata-rata Akademik
                </CardTitle>
                <Award className="h-4 w-4 text-emerald-600" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-slate-900">
                  {rataRataGlobal}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  seluruh santri semester ini
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Santri Berisiko
                </CardTitle>
                <AlertTriangle className="h-4 w-4 text-amber-600" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-amber-600">
                  {santriBerisiko.length}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  &ge; {KKM_MIN_MAPEL_BERISIKO} mapel di bawah KKM
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Nilai Remedial
                </CardTitle>
                <TrendingDown className="h-4 w-4 text-red-600" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-red-600">
                  {totalRemedial}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  nilai di bawah KKM
                </p>
              </CardContent>
            </Card>
          </div>

          {santriBerisiko.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5" />
              <div className="text-sm text-amber-800">
                <p className="font-semibold">
                  {santriBerisiko.length} santri perlu pendampingan
                </p>
                <p className="mt-1">
                  Santri berikut memiliki minimal {KKM_MIN_MAPEL_BERISIKO} mata
                  pelajaran dengan nilai di bawah KKM pada semester{" "}
                  {selectedSemester}.
                </p>
              </div>
            </div>
          )}

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-5 border-b border-slate-200 bg-slate-50">
              <h2 className="text-lg font-semibold text-slate-900">
                Early Warning System
              </h2>
              <p className="text-sm text-slate-500">
                Semester {selectedSemester || "-"}
              </p>
            </div>

            {santriBerisiko.length === 0 ? (
              <div className="p-8 text-center text-slate-500">
                <Award className="h-10 w-10 text-emerald-500 mx-auto mb-3" />
                <p className="font-medium text-slate-700">
                  Tidak ada santri berisiko
                </p>
                <p className="text-sm mt-1">
                  Semua santri tuntas pada minimal {KKM_MIN_MAPEL_BERISIKO - 1}{" "}
                  mapel di semester ini.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-100">
                    <tr>
                      <th className="px-5 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                        Santri
                      </th>
                      <th className="px-5 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                        Kelas
                      </th>
                      <th className="px-5 py-3 text-center text-xs font-medium text-slate-500 uppercase tracking-wider">
                        Rata-rata
                      </th>
                      <th className="px-5 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                        Mapel di Bawah KKM
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {santriBerisiko.map((santri) => (
                      <tr key={santri.id}>
                        <td className="px-5 py-4">
                          <div className="text-sm font-medium text-slate-900">
                            {santri.nama}
                          </div>
                          <div className="text-xs text-slate-500">
                            NIS {santri.nis}
                          </div>
                        </td>
                        <td className="px-5 py-4 text-sm text-slate-700">
                          {santri.kelas}
                        </td>
                        <td className="px-5 py-4 text-center">
                          <span className="text-sm font-semibold text-slate-900">
                            {santri.rata_rata}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex flex-wrap gap-2">
                            {santri.mapel_remedial.map((mapel, index) => (
                              <span
                                key={`${santri.id}-${index}`}
                                className="inline-flex items-center rounded-full bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700"
                              >
                                {mapel.nama}: {mapel.nilai} / KKM {mapel.kkm}
                              </span>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-5 border-b border-slate-200 bg-slate-50">
              <h2 className="text-lg font-semibold text-slate-900">
                Ringkasan Semua Santri
              </h2>
            </div>

            {santriRows.length === 0 ? (
              <div className="p-8 text-center text-slate-500">
                Belum ada nilai pada semester ini.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-100">
                    <tr>
                      <th className="px-5 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                        NIS
                      </th>
                      <th className="px-5 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                        Nama
                      </th>
                      <th className="px-5 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                        Kelas
                      </th>
                      <th className="px-5 py-3 text-center text-xs font-medium text-slate-500 uppercase tracking-wider">
                        Mapel
                      </th>
                      <th className="px-5 py-3 text-center text-xs font-medium text-slate-500 uppercase tracking-wider">
                        Rata-rata
                      </th>
                      <th className="px-5 py-3 text-center text-xs font-medium text-slate-500 uppercase tracking-wider">
                        Tuntas
                      </th>
                      <th className="px-5 py-3 text-center text-xs font-medium text-slate-500 uppercase tracking-wider">
                        Remedial
                      </th>
                      <th className="px-5 py-3 text-center text-xs font-medium text-slate-500 uppercase tracking-wider">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {santriRows.map((santri) => {
                      const berisiko =
                        santri.remedial >= KKM_MIN_MAPEL_BERISIKO;
                      return (
                        <tr key={santri.id}>
                          <td className="px-5 py-4 text-sm text-slate-600">
                            {santri.nis}
                          </td>
                          <td className="px-5 py-4 text-sm font-medium text-slate-900">
                            {santri.nama}
                          </td>
                          <td className="px-5 py-4 text-sm text-slate-700">
                            {santri.kelas}
                          </td>
                          <td className="px-5 py-4 text-center text-sm text-slate-700">
                            {santri.total_mapel}
                          </td>
                          <td className="px-5 py-4 text-center text-sm font-semibold text-slate-900">
                            {santri.rata_rata}
                          </td>
                          <td className="px-5 py-4 text-center text-sm text-emerald-700">
                            {santri.tuntas}
                          </td>
                          <td className="px-5 py-4 text-center text-sm text-red-700">
                            {santri.remedial}
                          </td>
                          <td className="px-5 py-4 text-center">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                                berisiko
                                  ? "bg-amber-100 text-amber-800"
                                  : santri.remedial > 0
                                  ? "bg-yellow-50 text-yellow-700"
                                  : "bg-emerald-50 text-emerald-700"
                              }`}
                            >
                              {berisiko
                                ? "PERLU PENDAMPINGAN"
                                : santri.remedial > 0
                                ? "PERHATIAN"
                                : "AMAN"}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
