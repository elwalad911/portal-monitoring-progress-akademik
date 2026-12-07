"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { upsertScoresBatch, getScoresByKelasMapelSemester } from "@/lib/actions/scores";
import { type ScoreInput } from "@/lib/validations/scores";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

interface SantriScore {
  id: string;
  nis: string;
  full_name: string;
  nilai_harian: number;
  nilai_uts: number;
  nilai_uas: number;
  nilai_akhir: number;
  catatan: string | null;
}

interface MapelInfo {
  id: string;
  kode_mapel: string;
  nama_mapel: string;
  kategori: string;
  kkm: number;
}

interface KelasInfo {
  id: string;
  nama_kelas: string;
}

interface PengampuPair {
  kelas_id: string;
  mapel_id: string;
}

const ACTIVE_SEMESTER =
  process.env.NEXT_PUBLIC_ACTIVE_SEMESTER || "Ganjil 2025/2026";

export default function GradebookPage() {
  const [kelasOptions, setKelasOptions] = useState<KelasInfo[]>([]);
  const [mapelOptions, setMapelOptions] = useState<MapelInfo[]>([]);
  const [pengampuPairs, setPengampuPairs] = useState<PengampuPair[]>([]);
  const [selectedKelasId, setSelectedKelasId] = useState<string>("");
  const [selectedMapelId, setSelectedMapelId] = useState<string>("");
  const [semester, setSemester] = useState("");
  const [semesterOptions, setSemesterOptions] = useState<string[]>([
    ACTIVE_SEMESTER,
  ]);
  const [scores, setScores] = useState<SantriScore[]>([]);
  const [formData, setFormData] = useState<Record<string, ScoreInput>>({});
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Ambil data awal (kelas & mapel yang diampu ustadz)
  useEffect(() => {
    fetchInitialData();
  }, []);

  async function fetchInitialData() {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data: pengampu } = await supabase
      .from("ustadz_pengampu")
      .select(`
        *,
        kelas (id, nama_kelas),
        mata_pelajaran (id, kode_mapel, nama_mapel, kategori, kkm)
      `)
      .eq("ustadz_id", user?.id ?? "");

    const kelasMap = new Map<string, KelasInfo>();
    const mapelMap = new Map<string, MapelInfo>();

    pengampu?.forEach((p) => {
      kelasMap.set(p.kelas.id, { id: p.kelas.id, nama_kelas: p.kelas.nama_kelas });
      mapelMap.set(p.mata_pelajaran.id, {
        id: p.mata_pelajaran.id,
        kode_mapel: p.mata_pelajaran.kode_mapel,
        nama_mapel: p.mata_pelajaran.nama_mapel,
        kategori: p.mata_pelajaran.kategori,
        kkm: p.mata_pelajaran.kkm,
      });
    });

    setKelasOptions(Array.from(kelasMap.values()));
    setMapelOptions(Array.from(mapelMap.values()));
    setPengampuPairs(
      (pengampu ?? []).map((p) => ({
        kelas_id: p.kelas_id,
        mapel_id: p.mapel_id,
      }))
    );

    // Dukung tautan "Input Nilai" dari dasbor:
    // /ustadz/gradebook?kelas_id=...&mapel_id=...
    const params = new URLSearchParams(window.location.search);
    const kelasId = params.get("kelas_id") || "";
    const mapelId = params.get("mapel_id") || "";
    const validPair = (pengampu ?? []).some(
      (p) => p.kelas_id === kelasId && p.mapel_id === mapelId
    );

    if (validPair) {
      setSelectedKelasId(kelasId);
      setSelectedMapelId(mapelId);
      setSemester(ACTIVE_SEMESTER);
    }
  }

  // Saat kelas atau mapel berubah, ambil data nilai yang sudah ada
  useEffect(() => {
    if (!selectedKelasId || !selectedMapelId || !semester) return;
    loadScores();
  }, [selectedKelasId, selectedMapelId, semester]);

  async function loadScores() {
    setIsLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const supabase = createClient();

      // Ambil daftar santri di kelas (roster) + nilai yang sudah ada
      const [{ data: santriRows, error: santriError }, result, { data: semesterRows }] =
        await Promise.all([
          supabase
            .from("santri")
            .select(`
              id,
              nis,
              profiles!santri_profile_id_fkey (full_name)
            `)
            .eq("kelas_id", selectedKelasId)
            .order("nis", { ascending: true }),
          getScoresByKelasMapelSemester({
            kelas_id: selectedKelasId,
            mapel_id: selectedMapelId,
            semester,
          }),
          supabase
            .from("akademik_scores")
            .select("semester, santri!inner(kelas_id)")
            .eq("mapel_id", selectedMapelId)
            .eq("santri.kelas_id", selectedKelasId),
        ]);

      if (santriError) {
        setError(santriError.message);
        return;
      }

      if (result.error) {
        setError(result.error);
        return;
      }

      // Gabungkan semester aktif + semester yang sudah punya data
      const optionSet = new Set<string>([ACTIVE_SEMESTER, semester]);
      (semesterRows || []).forEach((row: any) => {
        if (row.semester) optionSet.add(row.semester);
      });
      setSemesterOptions(Array.from(optionSet));

      const scoreBySantri = new Map<string, any>();
      (result.data || []).forEach((s: any) => scoreBySantri.set(s.santri_id, s));

      // Tampilkan seluruh santri di kelas, termasuk yang belum punya nilai
      const formatted: SantriScore[] = (santriRows || []).map((santri: any) => {
        const profile = Array.isArray(santri.profiles)
          ? santri.profiles[0]
          : santri.profiles;
        const existing = scoreBySantri.get(santri.id);

        return {
          id: santri.id,
          nis: santri.nis || "-",
          full_name: profile?.full_name || "-",
          nilai_harian: Number(existing?.nilai_harian) || 0,
          nilai_uts: Number(existing?.nilai_uts) || 0,
          nilai_uas: Number(existing?.nilai_uas) || 0,
          nilai_akhir: Number(existing?.nilai_akhir) || 0,
          catatan: existing?.catatan || "",
        };
      });

      setScores(formatted);

      // Inisialisasi form data
      const newFormData: Record<string, ScoreInput> = {};
      formatted.forEach((s) => {
        newFormData[s.id] = {
          santri_id: s.id,
          mapel_id: selectedMapelId,
          semester,
          nilai_harian: s.nilai_harian,
          nilai_uts: s.nilai_uts,
          nilai_uas: s.nilai_uas,
          catatan: s.catatan,
        };
      });
      setFormData(newFormData);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }

  // Update nilai saat input berubah
  const handleInputChange = useCallback(
    (santriId: string, field: keyof ScoreInput, value: string) => {
      setFormData((prev) => ({
        ...prev,
        [santriId]: {
          ...prev[santriId],
          [field]: field === "catatan" ? value : Number(value) || 0,
        },
      }));
      setError(null);
      setSuccess(null);
    },
    []
  );

  // Hitung nilai akhir untuk preview
  const hitungNilaiAkhir = (harian: number, uts: number, uas: number) => {
    return Math.round((harian * 0.3 + uts * 0.3 + uas * 0.4) * 100) / 100;
  };

  // Tentukan predikat
  const getPredikat = (nilaiAkhir: number) => {
    if (nilaiAkhir >= 85) return "A";
    if (nilaiAkhir >= 75) return "B";
    if (nilaiAkhir >= 65) return "C";
    return "D";
  };

  // Tentukan status
  const getStatus = (nilaiAkhir: number, kkm: number) => {
    return nilaiAkhir >= kkm ? "TUNTAS" : "REMEDIAL";
  };

  // Simpan semua nilai
  async function handleSave() {
    if (Object.keys(formData).length === 0) {
      setError("Tidak ada data nilai untuk disimpan.");
      return;
    }

    setIsSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const values = Object.values(formData);
      const result = await upsertScoresBatch(values);

      if (result.error) {
        setError(result.error);
        return;
      }

      await loadScores();
      setSuccess("Semua nilai berhasil disimpan.");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsSaving(false);
    }
  }

  const mapel = mapelOptions.find((m) => m.id === selectedMapelId);
  const kkm = mapel?.kkm || 70;

  const canSave = selectedKelasId && selectedMapelId && semester && scores.length > 0;

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row gap-4 items-end">
            <div className="flex-1">
              <Label htmlFor="kelas_id">Kelas</Label>
              <select
                id="kelas_id"
                value={selectedKelasId}
                onChange={(e) => {
                  setSelectedKelasId(e.target.value);
                  setSelectedMapelId("");
                  setSemester("");
                  setScores([]);
                  setFormData({});
                }}
                className="border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Pilih kelas</option>
                {kelasOptions.map((k) => (
                  <option key={k.id} value={k.id}>{k.nama_kelas}</option>
                ))}
              </select>
            </div>
            <div className="flex-1">
              <Label htmlFor="mapel_id">Mata Pelajaran</Label>
              <select
                id="mapel_id"
                value={selectedMapelId}
                onChange={(e) => {
                  const value = e.target.value;
                  setSelectedMapelId(value);
                  setSemester(value ? ACTIVE_SEMESTER : "");
                  setScores([]);
                  setFormData({});
                }}
                className="border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                disabled={!selectedKelasId}
              >
                <option value="">Pilih mata pelajaran</option>
                {mapelOptions
                  .filter((m) =>
                    pengampuPairs.some(
                      (p) =>
                        p.kelas_id === selectedKelasId && p.mapel_id === m.id
                    )
                  )
                  .map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.kode_mapel} — {m.nama_mapel}
                    </option>
                  ))}
              </select>
            </div>
            <div className="flex-1">
              <Label htmlFor="semester">Semester</Label>
              <select
                id="semester"
                value={semester}
                onChange={(e) => {
                  setSemester(e.target.value);
                  setScores([]);
                  setFormData({});
                }}
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                disabled={!selectedMapelId}
              >
                <option value="">Pilih semester</option>
                {semesterOptions.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            {canSave && (
              <Button
                onClick={handleSave}
                disabled={isSaving}
                className="mt-8 md:mt-0"
              >
                {isSaving ? "Menyimpan..." : "Simpan Semua Nilai"}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert>
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}

      {/* Tabel Input Nilai */}
      {isLoading ? (
        <LoadingSkeleton height="400px" />
      ) : scores.length === 0 ? (
        selectedKelasId && selectedMapelId && semester ? (
          <EmptyState
            title="Belum ada santri di kelas ini"
            description="Tambahkan data santri terlebih dahulu melalui menu admin."
            icon="📝"
          />
        ) : null
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>No</TableHead>
                <TableHead>NIS</TableHead>
                <TableHead>Nama Santri</TableHead>
                <TableHead>Harian (30%)</TableHead>
                <TableHead>UTS (30%)</TableHead>
                <TableHead>UAS (40%)</TableHead>
                <TableHead>Nilai Akhir</TableHead>
                <TableHead>Predikat</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-48">Catatan</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {scores.map((s, index) => {
                const fd = formData[s.id] || {
                  santri_id: s.id,
                  mapel_id: selectedMapelId,
                  semester,
                  nilai_harian: s.nilai_harian,
                  nilai_uts: s.nilai_uts,
                  nilai_uas: s.nilai_uas,
                  catatan: s.catatan || "",
                };
                const nilaiAkhir = hitungNilaiAkhir(
                  fd.nilai_harian,
                  fd.nilai_uts,
                  fd.nilai_uas
                );
                const predikat = getPredikat(nilaiAkhir);
                const status = getStatus(nilaiAkhir, kkm);
                const statusColor =
                  status === "TUNTAS" ? "text-emerald-700 bg-emerald-50" : "text-red-700 bg-red-50";
                const predikatColor =
                  predikat === "A"
                    ? "text-emerald-700 bg-emerald-50"
                    : predikat === "B"
                    ? "text-blue-700 bg-blue-50"
                    : predikat === "C"
                    ? "text-amber-700 bg-amber-50"
                    : "text-red-700 bg-red-50";

                return (
                  <TableRow key={s.id}>
                    <TableCell className="text-sm font-medium">{index + 1}</TableCell>
                    <TableCell className="text-sm">{s.nis}</TableCell>
                    <TableCell className="text-sm font-medium">{s.full_name}</TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        min="0"
                        max="100"
                        value={fd.nilai_harian}
                        onChange={(e) =>
                          handleInputChange(s.id, "nilai_harian", e.target.value)
                        }
                        className="w-20 text-center"
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        min="0"
                        max="100"
                        value={fd.nilai_uts}
                        onChange={(e) =>
                          handleInputChange(s.id, "nilai_uts", e.target.value)
                        }
                        className="w-20 text-center"
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        min="0"
                        max="100"
                        value={fd.nilai_uas}
                        onChange={(e) =>
                          handleInputChange(s.id, "nilai_uas", e.target.value)
                        }
                        className="w-20 text-center"
                      />
                    </TableCell>
                    <TableCell className="font-mono font-semibold text-sm">
                      {nilaiAkhir.toFixed(2)}
                    </TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded text-xs font-bold ${predikatColor}`}>
                        {predikat}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded text-xs font-bold ${statusColor}`}>
                        {status}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Input
                        value={fd.catatan ?? ""}
                        onChange={(e) =>
                          handleInputChange(s.id, "catatan", e.target.value)
                        }
                        placeholder="Catatan..."
                        className="w-full text-sm"
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}