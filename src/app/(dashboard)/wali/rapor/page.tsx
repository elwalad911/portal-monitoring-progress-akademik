"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { sortSemestersDesc } from "@/lib/utils/semester";
import {
  generateRaporPdf,
  getPredikat,
  getStatus,
  hitungRataRata,
  type RaporItem,
} from "@/lib/pdf/generate-rapor";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AlertCircle,
  Download,
  FileText,
  Loader2,
  User,
} from "lucide-react";

interface Child {
  id: string;
  nis: string;
  full_name: string;
  kelas_nama: string;
}

interface RawScore {
  nilai_harian: number | null;
  nilai_uts: number | null;
  nilai_uas: number | null;
  nilai_akhir: number | null;
  mapel:
    | { nama_mapel: string; kategori: string; kkm: number }
    | { nama_mapel: string; kategori: string; kkm: number }[]
    | null;
}

function unwrap<T>(value: T | T[] | null): T | null {
  if (!value) return null;
  return Array.isArray(value) ? value[0] || null : value;
}

export default function WaliRaporPage() {
  const [children, setChildren] = useState<Child[]>([]);
  const [selectedChild, setSelectedChild] = useState("");
  const [semesters, setSemesters] = useState<string[]>([]);
  const [selectedSemester, setSelectedSemester] = useState("");
  const [items, setItems] = useState<RaporItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const supabase = createClient();

  const loadChildren = useCallback(async () => {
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

      const { data: santriList, error: santriError } = await supabase
        .from("santri")
        .select(`
          id,
          nis,
          profiles!santri_profile_id_fkey (full_name),
          kelas:kelas (nama_kelas)
        `)
        .eq("wali_profile_id", user.id)
        .order("nis");

      if (santriError) {
        setError(santriError.message);
        return;
      }

      const mapped: Child[] = (santriList || []).map((santri: any) => {
        const profile = unwrap(santri.profiles);
        const kelas = unwrap(santri.kelas);
        return {
          id: santri.id,
          nis: santri.nis,
          full_name: profile?.full_name || "-",
          kelas_nama: kelas?.nama_kelas || "-",
        };
      });

      setChildren(mapped);

      if (mapped.length > 0) {
        setSelectedChild((current) => current || mapped[0].id);
      }

      const ids = mapped.map((child) => child.id);
      if (ids.length > 0) {
        const { data: semesterRows } = await supabase
          .from("akademik_scores")
          .select("semester")
          .in("santri_id", ids);

        const unique = sortSemestersDesc([
          ...new Set((semesterRows || []).map((row: any) => row.semester)),
        ]);
        setSemesters(unique);
        setSelectedSemester((current) => current || unique[0] || "");
      }
    } catch (err: any) {
      setError(err.message || "Gagal memuat data anak");
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    loadChildren();
  }, [loadChildren]);

  useEffect(() => {
    let active = true;

    async function loadScores() {
      if (!selectedChild || !selectedSemester) {
        setItems([]);
        return;
      }

      setLoading(true);
      const { data, error: scoresError } = await supabase
        .from("akademik_scores")
        .select(`
          nilai_harian,
          nilai_uts,
          nilai_uas,
          nilai_akhir,
          mapel:mata_pelajaran (nama_mapel, kategori, kkm)
        `)
        .eq("santri_id", selectedChild)
        .eq("semester", selectedSemester);

      if (!active) return;

      if (scoresError) {
        setError(scoresError.message);
        setLoading(false);
        return;
      }

      const mapped = ((data || []) as unknown as RawScore[])
        .map((score) => {
          const mapel = unwrap(score.mapel);
          return {
            nama_mapel: mapel?.nama_mapel || "-",
            kategori: mapel?.kategori || "-",
            kkm: Number(mapel?.kkm) || 0,
            nilai_harian: Number(score.nilai_harian) || 0,
            nilai_uts: Number(score.nilai_uts) || 0,
            nilai_uas: Number(score.nilai_uas) || 0,
            nilai_akhir: Number(score.nilai_akhir) || 0,
          } as RaporItem;
        })
        .sort((a, b) => a.nama_mapel.localeCompare(b.nama_mapel));

      setItems(mapped);
      setLoading(false);
    }

    loadScores();
    return () => {
      active = false;
    };
  }, [selectedChild, selectedSemester, supabase]);

  const child = children.find((item) => item.id === selectedChild);
  const rataRata = hitungRataRata(items);

  function handleDownload() {
    if (!child) return;
    setIsGenerating(true);
    try {
      generateRaporPdf({
        nama_santri: child.full_name,
        nis: child.nis,
        kelas: child.kelas_nama,
        semester: selectedSemester,
        items,
      });
    } catch (err: any) {
      setError(err.message || "Gagal membuat PDF");
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Export Rapor PDF</h1>
          <p className="text-sm text-muted-foreground">
            Unduh laporan hasil belajar anak dalam format PDF siap cetak.
          </p>
        </div>

        {children.length > 0 && (
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedChild}
              onChange={(e) => setSelectedChild(e.target.value)}
              className="border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {children.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.full_name}
                </option>
              ))}
            </select>

            <select
              value={selectedSemester}
              onChange={(e) => setSelectedSemester(e.target.value)}
              className="border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {semesters.length === 0 && <option value="">Belum ada nilai</option>}
              {semesters.map((semester) => (
                <option key={semester} value={semester}>
                  {semester}
                </option>
              ))}
            </select>

            <Button
              onClick={handleDownload}
              disabled={isGenerating || items.length === 0}
            >
              {isGenerating ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Download className="h-4 w-4 mr-2" />
              )}
              Unduh PDF
            </Button>
          </div>
        )}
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
      ) : children.length === 0 ? (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 text-blue-700 flex items-start gap-4">
          <User className="h-8 w-8 flex-shrink-0" />
          <div>
            <h3 className="font-semibold text-lg">Tidak ada anak terdaftar</h3>
            <p className="text-sm mt-1">
              Anda belum terhubung dengan data santri. Hubungi admin untuk
              pendaftaran.
            </p>
          </div>
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <FileText className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-600 font-medium">
            Belum ada nilai untuk semester ini
          </p>
          <p className="text-sm text-slate-500 mt-1">
            Pilih semester lain atau tunggu ustadz menginput nilai.
          </p>
        </div>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Pratinjau Rapor</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-slate-700">
                <p>
                  <span className="text-slate-500">Nama Santri:</span>{" "}
                  <span className="font-medium">{child?.full_name}</span>
                </p>
                <p>
                  <span className="text-slate-500">NIS:</span>{" "}
                  <span className="font-medium">{child?.nis}</span>
                </p>
                <p>
                  <span className="text-slate-500">Kelas:</span>{" "}
                  <span className="font-medium">{child?.kelas_nama}</span>
                </p>
                <p>
                  <span className="text-slate-500">Semester:</span>{" "}
                  <span className="font-medium">{selectedSemester}</span>
                </p>
              </div>
            </CardContent>
          </Card>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-100">
                  <tr>
                    {[
                      "No",
                      "Mata Pelajaran",
                      "Kategori",
                      "KKM",
                      "Harian",
                      "UTS",
                      "UAS",
                      "Akhir",
                      "Predikat",
                      "Status",
                    ].map((label) => (
                      <th
                        key={label}
                        className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider whitespace-nowrap"
                      >
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {items.map((item, index) => {
                    const status = getStatus(item.nilai_akhir, item.kkm);
                    return (
                      <tr key={`${item.nama_mapel}-${index}`}>
                        <td className="px-4 py-3 text-sm text-slate-500">
                          {index + 1}
                        </td>
                        <td className="px-4 py-3 text-sm font-medium text-slate-900 whitespace-nowrap">
                          {item.nama_mapel}
                        </td>
                        <td className="px-4 py-3 text-sm text-slate-600">
                          {item.kategori}
                        </td>
                        <td className="px-4 py-3 text-sm text-slate-600">
                          {item.kkm}
                        </td>
                        <td className="px-4 py-3 text-sm text-slate-700">
                          {item.nilai_harian}
                        </td>
                        <td className="px-4 py-3 text-sm text-slate-700">
                          {item.nilai_uts}
                        </td>
                        <td className="px-4 py-3 text-sm text-slate-700">
                          {item.nilai_uas}
                        </td>
                        <td className="px-4 py-3 text-sm font-semibold text-slate-900">
                          {item.nilai_akhir.toFixed(2)}
                        </td>
                        <td className="px-4 py-3 text-sm text-slate-700">
                          {getPredikat(item.nilai_akhir)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                              status === "TUNTAS"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-red-50 text-red-700"
                            }`}
                          >
                            {status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="border-t border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm">
              <p className="text-slate-600">
                Rata-rata Nilai Akhir:{" "}
                <span className="font-semibold text-slate-900">{rataRata}</span>
              </p>
              <p className="text-slate-600">
                Predikat Rata-rata:{" "}
                <span className="font-semibold text-slate-900">
                  {getPredikat(rataRata)}
                </span>
              </p>
              <p className="text-slate-600">
                Remedial:{" "}
                <span className="font-semibold text-red-700">
                  {items.filter((item) => item.nilai_akhir < item.kkm).length}
                </span>
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
