"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle, BookOpen, Award, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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

// Helper untuk mapping data dari Supabase query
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

// Type untuk mata_pelajaran dari Supabase query
interface MataPelajaran {
  nama_mapel: string;
  kategori: string;
  kkm: number;
}

// Helper untuk mapping data dari Supabase query
function getMataPelajaran(item: MataPelajaran | MataPelajaran[] | null): MataPelajaran | null {
  if (item === null) return null;
  if (Array.isArray(item)) {
    return item.length > 0 ? item[0] : null;
  }
  return item;
}

export default function WaliDashboard() {
  const [children, setChildren] = useState<Child[]>([]);
  const [childScores, setChildScores] = useState<Record<string, ChildScoreSummary>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedChild, setSelectedChild] = useState<string>("");
  const [semesters, setSemesters] = useState<string[]>([]);
  const [selectedSemester, setSelectedSemester] = useState("");

  const supabase = createClient();

  useEffect(() => {
    loadDashboard();
  }, [selectedChild, selectedSemester]);

  async function loadDashboard() {
    setLoading(true);
    setError(null);

    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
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

      // Get children (santri yang wali_profile_id = user.id)
      const { data: santriList, error: santriError } = await supabase
        .from("santri")
        .select(`
          id,
          profile_id,
          nis,
          profiles!santri_profile_id_fkey(full_name),
          kelas:kelas (nama_kelas)
        `)
        .eq("wali_profile_id", user.id)
        .order("nis");

      if (santriError) {
        console.error("Error fetching children:", santriError);
        setChildren([]);
      } else {
        const mappedChildren = (santriList || []).map((item: any) => mapSantriToChild(item)).filter(Boolean) as Child[];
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

      if (!semestersError && semestersData) {
        const uniqueSemesters = sortSemestersDesc([
          ...new Set(semestersData.map((s) => s.semester)),
        ]);
        setSemesters(uniqueSemesters);
        if (uniqueSemesters.length > 0 && !selectedSemester) {
          setSelectedSemester(uniqueSemesters[0]);
        }
      }

      // Get scores for selected child
      if (selectedChild && selectedSemester) {
        const childId = selectedChild;

        const { data: scores, error: scoresError } = await supabase
          .from("akademik_scores")
          .select(`
            nilai_akhir,
            mata_pelajaran (nama_mapel, kategori, kkm)
          `)
          .eq("santri_id", childId)
          .eq("semester", selectedSemester);

        if (scoresError) {
          console.error("Error fetching scores:", scoresError);
        } else {
          // Type assertion untuk scores
          const scoresTyped = scores as Array<{ nilai_akhir: number | null; mata_pelajaran: MataPelajaran | MataPelajaran[] | null }>;
          
          if (scoresTyped && scoresTyped.length > 0) {
            const totalNilai = scoresTyped.reduce((sum, s) => sum + (s.nilai_akhir || 0), 0);
            const child = children.find((c) => c.id === childId);

            setChildScores((prev) => ({
              ...prev,
              [childId]: {
                child_id: childId,
                child_name: child?.full_name || "Anak",
                total_mapel: scoresTyped.length,
                rata_rata: parseFloat((totalNilai / scoresTyped.length).toFixed(2)),
                mapel: scoresTyped.map((s) => {
                  const mp = getMataPelajaran(s.mata_pelajaran);
                  return ({
                    nama_mapel: mp?.nama_mapel || "-",
                    nilai_akhir: s.nilai_akhir || 0,
                    kkm: Number(mp?.kkm) || 0,
                  });
                }),
              },
            }));
          } else {
            setChildScores((prev) => ({
              ...prev,
              [childId]: {
                child_id: childId,
                child_name: children.find((c) => c.id === childId)?.full_name || "Anak",
                total_mapel: 0,
                rata_rata: 0,
                mapel: [],
              },
            }));
          }
        }
      }

      // Calculate summary
      const childIds = children.map((c) => c.id);
      if (childIds.length > 0 && selectedSemester) {
        const { data: allScores, error: allScoresError } = await supabase
          .from("akademik_scores")
          .select("nilai_akhir, santri_id")
          .in("santri_id", childIds)
          .eq("semester", selectedSemester);

        if (!allScoresError && allScores && allScores.length > 0) {
          const totalNilai = allScores.reduce((sum, s) => sum + (s.nilai_akhir || 0), 0);
          const totalMapel = allScores.length;
          const anakDenganNilai = new Set(allScores.map((s) => s.santri_id)).size;

          setSummary({
            total_anak: children.length,
            rata_rata_nilai: parseFloat((totalNilai / totalMapel).toFixed(2)),
            anak_yang_aktif: anakDenganNilai,
          });
        }
      }
    } catch (err) {
      console.error("Error:", err);
      setError("Terjadi kesalahan saat memuat data");
    } finally {
      setLoading(false);
    }
  }

  const [summary, setSummary] = useState<WaliSummary | null>(null);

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
          <h1 className="text-3xl font-bold text-slate-900">Dashboard Wali Santri</h1>
          <p className="text-slate-500">Lacak perkembangan akademik anak Anda</p>
        </div>

        <div className="flex items-center gap-3">
          {children.length > 0 && (
            <>
              <select
                value={selectedChild}
                onChange={(e) => setSelectedChild(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {children.map((child) => (
                  <option key={child.id} value={child.id}>
                    {child.full_name}
                  </option>
                ))}
              </select>

              <select
                value={selectedSemester}
                onChange={(e) => setSelectedSemester(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {semesters.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>

              <a
                href="/wali/rapor"
                className="px-3 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 transition-colors"
              >
                Cetak Rapor
              </a>
            </>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      {children.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Anak</CardTitle>
              <BookOpen className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900">{summary?.total_anak || 0}</div>
              <p className="text-xs text-slate-500 mt-1">Santri terdaftar</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Rata-rata Kelas</CardTitle>
              <Award className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900">{summary?.rata_rata_nilai || 0}</div>
              <p className="text-xs text-slate-500 mt-1">Dari semua anak</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Anak Aktif</CardTitle>
              <TrendingUp className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900">{summary?.anak_yang_aktif || 0}</div>
              <p className="text-xs text-slate-500 mt-1">Anak dengan nilai</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Grafik Nilai Anak */}
      {children.length > 0 &&
        childScores[selectedChild]?.mapel &&
        childScores[selectedChild].mapel.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-200 p-6 mb-8">
            <div className="mb-4">
              <h2 className="text-xl font-semibold text-slate-900">
                Grafik Nilai per Mata Pelajaran
              </h2>
              <p className="text-sm text-slate-500">
                {selectedSemester} — hijau tuntas, merah di bawah KKM
              </p>
            </div>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={childScores[selectedChild].mapel.map((m) => ({
                    nama: m.nama_mapel,
                    nilai: m.nilai_akhir,
                    kkm: m.kkm,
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
                    {childScores[selectedChild].mapel.map((m, index) => (
                      <Cell
                        key={index}
                        fill={m.nilai_akhir >= m.kkm ? "#059669" : "#dc2626"}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

      {children.length === 0 ? (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 text-blue-700 flex items-start gap-4">
          <BookOpen className="h-8 w-8 flex-shrink-0" />
          <div>
            <h3 className="font-semibold text-lg">Tidak ada anak terdaftar</h3>
            <p className="text-sm mt-2">
              Anda belum terdaftar sebagai wali santri di sistem. Silakan hubungi admin untuk pendaftaran.
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="p-6 border-b border-slate-200 bg-slate-50">
            <h2 className="text-xl font-semibold text-slate-900">
              Nilai {children.find((c) => c.id === selectedChild)?.full_name}
            </h2>
            <p className="text-sm text-slate-500">
              {children.find((c) => c.id === selectedChild)?.kelas_nama || "-"} • {selectedSemester}
            </p>
          </div>

          {childScores[selectedChild]?.mapel && childScores[selectedChild].mapel.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-100">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Mata Pelajaran
                    </th>
                    <th className="px-6 py-4 text-center text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Nilai Akhir
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {childScores[selectedChild].mapel.map((m, index) => (
                    <tr key={index} className={index % 2 === 0 ? "bg-white" : "bg-slate-50"}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">
                        {m.nama_mapel}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <span
                          className={`px-3 py-1 inline-flex text-sm leading-5 font-semibold rounded-full ${
                            m.nilai_akhir >= 75
                              ? "bg-green-100 text-green-800"
                              : m.nilai_akhir >= 60
                              ? "bg-yellow-100 text-yellow-800"
                              : "bg-red-100 text-red-800"
                          }`}
                        >
                          {m.nilai_akhir}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-8 text-center">
              <AlertCircle className="h-12 w-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500">
                {selectedSemester
                  ? "Belum ada nilai untuk semester ini"
                  : "Pilih semester untuk melihat nilai"}
              </p>
            </div>
          )}
        </div>
      )}

      {children.length > 1 && (
        <div className="mt-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Anak Lainnya</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {children
              .filter((c) => c.id !== selectedChild)
              .map((child) => (
                <div
                  key={child.id}
                  className="border border-slate-200 rounded-lg p-4 hover:border-blue-500 transition-colors cursor-pointer"
                  onClick={() => setSelectedChild(child.id)}
                >
                  <h4 className="font-semibold text-slate-900">{child.full_name}</h4>
                  <p className="text-sm text-slate-500">
                    {child.kelas_nama || "Belum terdaftar di kelas"}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">Klik untuk melihat nilai</p>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
