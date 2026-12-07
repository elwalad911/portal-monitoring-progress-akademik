"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle, Calendar, BookOpen, Award, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { sortSemestersDesc } from "@/lib/utils/semester";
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
function isMataPelajaranArray(item: MataPelajaran | MataPelajaran[]): item is MataPelajaran[] {
  return Array.isArray(item);
}

function getMataPelajaran(item: MataPelajaran | MataPelajaran[] | null): MataPelajaran | null {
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
  }, [selectedSemester]);

  async function loadDashboard() {
    setLoading(true);
    setError(null);

    try {
      // Get current user
      const { data: { user }, error: authError } = await supabase.auth.getUser();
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
        console.error("Error fetching santri:", santriError);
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
          .select(`
            nilai_harian,
            nilai_uts,
            nilai_uas,
            nilai_akhir,
            mata_pelajaran (nama_mapel, kategori, kkm)
          `)
          .eq("santri_id", santri.id)
          .eq("semester", selectedSemester);

        if (scoresError) {
          console.error("Error fetching scores:", scoresError);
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
          const totalNilai = scores.reduce((sum, s) => sum + (s.nilai_akhir || 0), 0);
          const umumCount = scores.filter(s => getMataPelajaran(s.mata_pelajaran)?.kategori === "UMUM").length;
          const diniyahCount = scores.filter(s => getMataPelajaran(s.mata_pelajaran)?.kategori === "DINIYAH").length;

          setSummary({
            total_mapel: scores.length,
            rata_rata_nilai: parseFloat((totalNilai / scores.length).toFixed(2)),
            mapel_umum: umumCount,
            mapel_diniyah: diniyahCount,
          });

          setRecentScores(scores.map(s => {
            const mp = getMataPelajaran(s.mata_pelajaran);
            return ({
              mapel: mp?.nama_mapel || "-",
              nilai_harian: s.nilai_harian || 0,
              nilai_uts: s.nilai_uts || 0,
              nilai_uas: s.nilai_uas || 0,
              nilai_akhir: s.nilai_akhir || 0,
              kategori: mp?.kategori || "UMUM",
              kkm: Number(mp?.kkm) || 0,
            });
          }));
        }
      }
    } catch (err) {
      console.error("Error:", err);
      setError("Terjadi kesalahan saat memuat data");
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-slate-900"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-600 flex items-center gap-3">
          <AlertCircle className="h-6 w-6" />
          <div>
            <h3 className="font-semibold">Error</h3>
            <p>{error}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Dashboard Santri</h1>
          <p className="text-slate-500">Lacak perkembangan akademik Anda</p>
        </div>
        
        {semesters.length > 0 && (
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-slate-700">Semester:</label>
            <select
              value={selectedSemester}
              onChange={(e) => setSelectedSemester(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {semesters.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Rata-rata Nilai</CardTitle>
            <Award className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-900">
              {summary?.rata_rata_nilai || 0}
            </div>
            <p className="text-xs text-slate-500 mt-1">Dari {summary?.total_mapel || 0} mata pelajaran</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Mata Pelajaran</CardTitle>
            <BookOpen className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="flex gap-4 mt-2">
              <div>
                <div className="text-2xl font-bold text-slate-900">{summary?.mapel_umum || 0}</div>
                <p className="text-xs text-slate-500">Umum</p>
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900">{summary?.mapel_diniyah || 0}</div>
                <p className="text-xs text-slate-500">Diniyah</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Status</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-900">Aktif</div>
            <p className="text-xs text-slate-500 mt-1">Santri aktif</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Semester</CardTitle>
            <Calendar className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-900">{selectedSemester || "-"}</div>
            <p className="text-xs text-slate-500 mt-1">Tahun ajaran</p>
          </CardContent>
        </Card>
      </div>

      {/* Grafik Nilai */}
      {recentScores.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 mb-8">
          <div className="mb-4">
            <h2 className="text-xl font-semibold text-slate-900">
              Grafik Nilai per Mata Pelajaran
            </h2>
            <p className="text-sm text-slate-500">
              Semester {selectedSemester} — hijau tuntas, merah di bawah KKM
            </p>
          </div>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={recentScores.map((score) => ({
                  nama: score.mapel,
                  nilai: score.nilai_akhir,
                  kkm: score.kkm,
                }))}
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
                  {recentScores.map((score, index) => (
                    <Cell
                      key={index}
                      fill={
                        score.nilai_akhir >= score.kkm ? "#059669" : "#dc2626"
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Recent Scores */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-200">
          <h2 className="text-xl font-semibold text-slate-900">Nilai Terbaru</h2>
        </div>
        {recentScores.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Mata Pelajaran</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Kategori</th>
                  <th className="px-6 py-4 text-center text-xs font-medium text-slate-500 uppercase tracking-wider">Harian</th>
                  <th className="px-6 py-4 text-center text-xs font-medium text-slate-500 uppercase tracking-wider">UTS</th>
                  <th className="px-6 py-4 text-center text-xs font-medium text-slate-500 uppercase tracking-wider">UAS</th>
                  <th className="px-6 py-4 text-center text-xs font-medium text-slate-500 uppercase tracking-wider">Nilai Akhir</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {recentScores.map((score, index) => (
                  <tr key={index} className={index % 2 === 0 ? "bg-white" : "bg-slate-50"}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">{score.mapel}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        score.kategori === "UMUM" ? "bg-blue-100 text-blue-800" : "bg-purple-100 text-purple-800"
                      }`}>
                        {score.kategori}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-700 text-center">{score.nilai_harian}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-700 text-center">{score.nilai_uts}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-700 text-center">{score.nilai_uas}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-slate-900 text-center">{score.nilai_akhir}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center">
            <AlertCircle className="h-12 w-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500">Belum ada nilai untuk semester ini</p>
          </div>
        )}
      </div>
    </div>
  );
}
