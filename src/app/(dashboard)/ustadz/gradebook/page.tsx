"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Info,
  Loader2,
  Save,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import {
  getScoresByKelasMapelSemester,
  upsertScoresBatch,
} from "@/lib/actions/scores";
import { type ScoreInput } from "@/lib/validations/scores";
import { PageHeader } from "@/components/shared/page-header";
import {
  FormError,
  SelectField,
} from "@/components/shared/form-controls";
import { StickySaveBar } from "@/components/ustadz/sticky-save-bar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { notify } from "@/components/ui/toaster";
import { cn } from "@/lib/utils";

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

const NUMERIC_FIELDS = ["harian", "uts", "uas"] as const;
type NumericField = (typeof NUMERIC_FIELDS)[number];

interface DraftRow {
  harian: string;
  uts: string;
  uas: string;
  catatan: string;
}

const EMPTY_ROW: DraftRow = { harian: "", uts: "", uas: "", catatan: "" };

function toNumber(value: string) {
  if (value.trim() === "") return 0;
  const parsed = Number(value.replace(",", "."));
  return Number.isFinite(parsed) ? parsed : 0;
}

function fieldError(value: string): string | null {
  if (value.trim() === "") return null;
  const parsed = Number(value.replace(",", "."));
  if (!Number.isFinite(parsed)) return "Harus berupa angka";
  if (parsed < 0 || parsed > 100) return "Nilai 0–100";
  return null;
}

function hitungNilaiAkhir(harian: number, uts: number, uas: number) {
  return Math.round((harian * 0.3 + uts * 0.3 + uas * 0.4) * 100) / 100;
}

function getPredikat(nilaiAkhir: number) {
  if (nilaiAkhir >= 85) return "A";
  if (nilaiAkhir >= 75) return "B";
  if (nilaiAkhir >= 65) return "C";
  return "D";
}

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
  const [draft, setDraft] = useState<Record<string, DraftRow>>({});
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savingIds, setSavingIds] = useState<Set<string>>(new Set());

  const baselineRef = useRef<Record<string, DraftRow>>({});
  const tableRef = useRef<HTMLTableElement>(null);
  const saveRef = useRef<HTMLButtonElement>(null);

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
      .select(
        `
        *,
        kelas (id, nama_kelas),
        mata_pelajaran (id, kode_mapel, nama_mapel, kategori, kkm)
      `
      )
      .eq("ustadz_id", user?.id ?? "");

    const kelasMap = new Map<string, KelasInfo>();
    const mapelMap = new Map<string, MapelInfo>();

    pengampu?.forEach((p) => {
      kelasMap.set(p.kelas.id, {
        id: p.kelas.id,
        nama_kelas: p.kelas.nama_kelas,
      });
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedKelasId, selectedMapelId, semester]);

  async function loadScores() {
    setIsLoading(true);
    setError(null);

    try {
      const supabase = createClient();

      // Ambil daftar santri di kelas (roster) + nilai yang sudah ada
      const [
        { data: santriRows, error: santriError },
        result,
        { data: semesterRows },
      ] = await Promise.all([
        supabase
          .from("santri")
          .select(
            `
              id,
              nis,
              profiles!santri_profile_id_fkey (full_name)
            `
          )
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
      (result.data || []).forEach((s: any) =>
        scoreBySantri.set(s.santri_id, s)
      );

      // Tampilkan seluruh santri di kelas, termasuk yang belum punya nilai
      const formatted: SantriScore[] = (santriRows || []).map(
        (santri: any) => {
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
        }
      );

      setScores(formatted);

      // Nilai awal dipakai sebagai pembanding "belum disimpan".
      // Santri tanpa record ditampilkan kosong (bukan 0) supaya jelas.
      const initialDraft: Record<string, DraftRow> = {};
      const baseline: Record<string, DraftRow> = {};

      formatted.forEach((santri) => {
        const existing = scoreBySantri.get(santri.id);
        const row: DraftRow = {
          harian: existing ? String(santri.nilai_harian) : "",
          uts: existing ? String(santri.nilai_uts) : "",
          uas: existing ? String(santri.nilai_uas) : "",
          catatan: existing?.catatan || "",
        };

        initialDraft[santri.id] = { ...row };
        baseline[santri.id] = { ...row };
      });

      baselineRef.current = baseline;
      setDraft(initialDraft);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }

  const mapel = mapelOptions.find((m) => m.id === selectedMapelId);
  const kelas = kelasOptions.find((k) => k.id === selectedKelasId);
  const kkm = mapel?.kkm || 70;

  const mapelUntukKelas = mapelOptions.filter((m) =>
    pengampuPairs.some(
      (p) => p.kelas_id === selectedKelasId && p.mapel_id === m.id
    )
  );

  const updateCell = useCallback(
    (santriId: string, field: keyof DraftRow, value: string) => {
      setDraft((prev) => ({
        ...prev,
        [santriId]: {
          ...(prev[santriId] ?? EMPTY_ROW),
          [field]: value,
        },
      }));
      setError(null);
    },
    []
  );

  const isRowDirty = useCallback((santriId: string) => {
    const baseline = baselineRef.current[santriId];
    const current = draft[santriId];
    if (!baseline || !current) return false;

    return (
      toNumber(baseline.harian) !== toNumber(current.harian) ||
      toNumber(baseline.uts) !== toNumber(current.uts) ||
      toNumber(baseline.uas) !== toNumber(current.uas) ||
      baseline.catatan !== current.catatan
    );
  }, [draft]);

  const changedIds = useMemo(
    () => scores.filter((santri) => isRowDirty(santri.id)).map((s) => s.id),
    [scores, isRowDirty]
  );

  const invalidCount = useMemo(() => {
    let count = 0;
    for (const row of Object.values(draft)) {
      for (const field of NUMERIC_FIELDS) {
        if (fieldError(row[field])) count += 1;
      }
    }
    return count;
  }, [draft]);

  function computeRow(santriId: string) {
    const row = draft[santriId] ?? EMPTY_ROW;
    const errors: Record<NumericField, string | null> = {
      harian: fieldError(row.harian),
      uts: fieldError(row.uts),
      uas: fieldError(row.uas),
    };

    const values = {
      harian: toNumber(row.harian),
      uts: toNumber(row.uts),
      uas: toNumber(row.uas),
    };

    const isBlank =
      row.harian.trim() === "" &&
      row.uts.trim() === "" &&
      row.uas.trim() === "";

    const nilaiAkhir = hitungNilaiAkhir(
      values.harian,
      values.uts,
      values.uas
    );

    const status = isBlank
      ? "BELUM"
      : nilaiAkhir >= kkm
      ? "TUNTAS"
      : "REMEDIAL";

    return { row, errors, values, isBlank, nilaiAkhir, status };
  }

  const summary = useMemo(() => {
    const filled = scores
      .map((santri) => computeRow(santri.id))
      .filter((row) => !row.isBlank);

    const rataRata =
      filled.length > 0
        ? filled.reduce((total, row) => total + row.nilaiAkhir, 0) /
          filled.length
        : 0;

    return {
      rataRata: Number(rataRata.toFixed(2)),
      tuntas: filled.filter((row) => row.status === "TUNTAS").length,
      remedial: filled.filter((row) => row.status === "REMEDIAL").length,
      belum: scores.length - filled.length,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scores, draft, kkm]);

  const canSave = Boolean(
    selectedKelasId && selectedMapelId && semester && scores.length > 0
  );
  const saveDisabled = !canSave || isSaving || invalidCount > 0;

  function focusCell(rowIndex: number, field: string) {
    const el = tableRef.current?.querySelector<HTMLInputElement>(
      `input[data-cell="${rowIndex}:${field}"]`
    );
    if (!el) return false;
    el.focus();
    el.select();
    return true;
  }

  function handleCellKeyDown(
    event: React.KeyboardEvent<HTMLInputElement>,
    index: number,
    field: string
  ) {
    if (event.key !== "Enter") return;
    event.preventDefault();

    const target = event.shiftKey ? index - 1 : index + 1;
    if (target >= 0 && target < scores.length) {
      focusCell(target, field);
    } else if (!event.shiftKey) {
      saveRef.current?.focus();
    }
  }

  async function handleSave() {
    if (!canSave || invalidCount > 0) {
      if (invalidCount > 0) {
        notify({
          title: "Periksa kembali nilai",
          description: "Nilai harus berupa angka pada rentang 0–100.",
          variant: "warning",
        });
      }
      return;
    }

    setIsSaving(true);
    setSavingIds(new Set(changedIds));
    setError(null);

    try {
      // Bentuk payload tetap sama: seluruh roster dikirim ke server action.
      const values: ScoreInput[] = scores.map((santri) => {
        const row = draft[santri.id] ?? EMPTY_ROW;
        return {
          santri_id: santri.id,
          mapel_id: selectedMapelId,
          semester,
          nilai_harian: toNumber(row.harian),
          nilai_uts: toNumber(row.uts),
          nilai_uas: toNumber(row.uas),
          catatan: row.catatan,
        };
      });

      const result = await upsertScoresBatch(values);

      if (result.error) {
        setError(result.error);
        notify({
          title: "Gagal menyimpan nilai",
          description: result.error,
          variant: "error",
        });
        return;
      }

      await loadScores();
      notify({
        title: "Nilai tersimpan",
        description: `${values.length} nilai berhasil disimpan untuk ${
          mapel?.nama_mapel ?? "mata pelajaran ini"
        }.`,
        variant: "success",
      });
    } catch (err: any) {
      setError(err.message);
      notify({
        title: "Gagal menyimpan nilai",
        description: err.message,
        variant: "error",
      });
    } finally {
      setIsSaving(false);
      setSavingIds(new Set());
    }
  }

  const hintText =
    invalidCount > 0
      ? "Perbaiki nilai yang ditandai merah"
      : `${mapel?.nama_mapel ?? "Mata pelajaran"} · ${
          kelas?.nama_kelas ?? "Kelas"
        }`;

  const tableReady =
    Boolean(selectedKelasId && selectedMapelId && semester) && !isLoading;

  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      <PageHeader
        eyebrow="Area Ustadz"
        title="Input Nilai"
        description="Isi nilai harian, UTS, dan UAS. Gunakan Tab atau Enter untuk berpindah sel."
        icon={<ClipboardList className="h-5 w-5" aria-hidden="true" />}
        meta={
          <>
            <Badge variant="info">Semester {ACTIVE_SEMESTER}</Badge>
            {mapel && <Badge variant="outline">KKM {Number(mapel.kkm)}</Badge>}
            {scores.length > 0 && (
              <Badge variant="secondary">{scores.length} santri</Badge>
            )}
          </>
        }
        actions={
          <Button asChild variant="outline" className="h-11 gap-2">
            <Link href="/ustadz">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Kembali
            </Link>
          </Button>
        }
      />

      {/* Filter */}
      <Card className="border-border/70 bg-card/70 shadow-sm backdrop-blur">
        <div className="grid gap-4 p-4 sm:p-5 lg:grid-cols-3">
          <SelectField
            id="kelas_id"
            label="Kelas"
            value={selectedKelasId}
            onChange={(value) => {
              setSelectedKelasId(value);
              setSelectedMapelId("");
              setSemester("");
              setScores([]);
              setDraft({});
              baselineRef.current = {};
            }}
            placeholder="Pilih kelas"
            options={kelasOptions.map((k) => ({
              value: k.id,
              label: k.nama_kelas,
            }))}
          />
          <SelectField
            id="mapel_id"
            label="Mata Pelajaran"
            value={selectedMapelId}
            onChange={(value) => {
              setSelectedMapelId(value);
              setSemester(value ? ACTIVE_SEMESTER : "");
              setScores([]);
              setDraft({});
              baselineRef.current = {};
            }}
            placeholder="Pilih mata pelajaran"
            disabled={!selectedKelasId}
            options={mapelUntukKelas.map((m) => ({
              value: m.id,
              label: `${m.kode_mapel} — ${m.nama_mapel}`,
            }))}
          />
          <SelectField
            id="semester"
            label="Semester"
            value={semester}
            onChange={(value) => {
              setSemester(value);
              setScores([]);
              setDraft({});
              baselineRef.current = {};
            }}
            placeholder="Pilih semester"
            disabled={!selectedMapelId}
            options={semesterOptions.map((s) => ({ value: s, label: s }))}
          />
        </div>
      </Card>

      {error && <FormError message={error} />}

      {!selectedKelasId || !selectedMapelId || !semester ? (
        <Card className="border-dashed border-border/70 bg-card/60">
          <EmptyState
            icon={<BookOpen className="mx-auto h-10 w-10 text-emerald-500" />}
            title="Pilih kelas dan mata pelajaran"
            description="Daftar santri dan kolom nilai akan muncul setelah kelas, mata pelajaran, dan semester dipilih."
          />
        </Card>
      ) : isLoading ? (
        <Card className="overflow-hidden border-border/70 bg-card/70 shadow-sm backdrop-blur">
          <div className="space-y-4 p-4 sm:p-5">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-4 w-64 max-w-full" />
            <div className="mt-4 divide-y divide-border/50">
              {Array.from({ length: 5 }).map((_, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between gap-4 py-4"
                >
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                  <div className="flex gap-2">
                    {Array.from({ length: 3 }).map((_, cell) => (
                      <Skeleton key={cell} className="h-11 w-16 rounded-lg" />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>
      ) : scores.length === 0 ? (
        <Card className="border-border/70 bg-card/70 backdrop-blur">
          <EmptyState
            icon={<BookOpen className="mx-auto h-10 w-10 text-emerald-500" />}
            title="Belum ada santri di kelas ini"
            description="Tambahkan data santri terlebih dahulu melalui menu admin."
          />
        </Card>
      ) : (
        <Card className="overflow-hidden border-border/70 bg-card/70 shadow-sm backdrop-blur">
          <div className="flex flex-col gap-3 border-b border-border/60 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="min-w-0">
              <h2 className="text-base font-semibold tracking-tight text-foreground">
                Daftar Nilai
              </h2>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {mapel?.nama_mapel} · Kelas {kelas?.nama_kelas} · {semester}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {changedIds.length > 0 ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-amber-500"
                    aria-hidden="true"
                  />
                  {changedIds.length} perubahan belum disimpan
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Semua perubahan tersimpan
                </span>
              )}

              <Button
                ref={saveRef}
                onClick={handleSave}
                loading={isSaving}
                disabled={saveDisabled}
                className="hidden h-10 gap-2 sm:inline-flex"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                Simpan Nilai
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-b border-border/60 bg-muted/20 px-4 py-2.5 text-[11px] text-muted-foreground sm:px-5">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-sm bg-emerald-500/60"
                aria-hidden="true"
              />
              Tuntas
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-sm bg-rose-500/60"
                aria-hidden="true"
              />
              Di bawah KKM ({kkm})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-sm bg-amber-500/60"
                aria-hidden="true"
              />
              Belum diisi
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Info className="h-3 w-3" aria-hidden="true" />
              Tab / Enter untuk pindah sel
            </span>
          </div>

          <div className="overflow-x-auto">
            <table
              ref={tableRef}
              className="w-full min-w-[900px] border-collapse text-sm"
            >
              <thead>
                <tr className="border-b border-border/70 bg-card/95">
                  <th className="sticky left-0 top-0 z-30 w-[15rem] border-b border-border/70 bg-card px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Santri
                  </th>
                  {(
                    [
                      { field: "harian", label: "Harian", weight: "30%" },
                      { field: "uts", label: "UTS", weight: "30%" },
                      { field: "uas", label: "UAS", weight: "40%" },
                    ] as const
                  ).map((column) => (
                    <th
                      key={column.field}
                      className="sticky top-0 z-10 border-b border-border/70 bg-card/95 px-2 py-3 text-center text-[11px] font-semibold uppercase tracking-wide text-muted-foreground backdrop-blur"
                    >
                      <span className="block">{column.label}</span>
                      <span className="block text-[10px] font-normal normal-case tracking-normal text-muted-foreground/70">
                        {column.weight}
                      </span>
                    </th>
                  ))}
                  <th className="sticky top-0 z-10 border-b border-border/70 bg-card/95 px-3 py-3 text-center text-[11px] font-semibold uppercase tracking-wide text-muted-foreground backdrop-blur">
                    Akhir
                  </th>
                  <th className="sticky top-0 z-10 border-b border-border/70 bg-card/95 px-3 py-3 text-center text-[11px] font-semibold uppercase tracking-wide text-muted-foreground backdrop-blur">
                    Predikat
                  </th>
                  <th className="sticky top-0 z-10 border-b border-border/70 bg-card/95 px-3 py-3 text-center text-[11px] font-semibold uppercase tracking-wide text-muted-foreground backdrop-blur">
                    Status
                  </th>
                  <th className="sticky top-0 z-10 border-b border-border/70 bg-card/95 px-3 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-muted-foreground backdrop-blur">
                    Catatan
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {scores.map((santri, index) => {
                  const {
                    row,
                    errors,
                    isBlank,
                    nilaiAkhir,
                    status,
                  } = computeRow(santri.id);
                  const dirty = isRowDirty(santri.id);
                  const saving = savingIds.has(santri.id);
                  const predikat = isBlank ? "—" : getPredikat(nilaiAkhir);
                  const belowKkm = !isBlank && nilaiAkhir < kkm;

                  return (
                    <tr
                      key={santri.id}
                      className={cn(
                        "transition-colors hover:bg-emerald-500/[0.03]",
                        dirty && "bg-amber-500/[0.045]"
                      )}
                    >
                      <td className="sticky left-0 z-10 bg-card px-4 py-3">
                        <div className="flex items-start gap-2.5">
                          <span className="mt-0.5 w-5 shrink-0 font-mono text-[11px] text-muted-foreground">
                            {index + 1}.
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-foreground">
                              {santri.full_name}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              NIS {santri.nis}
                            </p>
                            <div className="mt-1 h-3.5">
                              {saving ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-600 dark:text-emerald-300">
                                  <Loader2
                                    className="h-3 w-3 animate-spin"
                                    aria-hidden="true"
                                  />
                                  Menyimpan…
                                </span>
                              ) : dirty ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-600 dark:text-amber-300">
                                  <span
                                    className="h-1.5 w-1.5 rounded-full bg-amber-500"
                                    aria-hidden="true"
                                  />
                                  Belum disimpan
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-600 dark:text-emerald-300">
                                  <CheckCircle2
                                    className="h-3 w-3"
                                    aria-hidden="true"
                                  />
                                  Tersimpan
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {NUMERIC_FIELDS.map((field) => (
                        <td key={field} className="px-2 py-3">
                          <div className="flex flex-col items-center gap-1">
                            <input
                              type="text"
                              inputMode="decimal"
                              maxLength={6}
                              value={row[field]}
                              onChange={(event) =>
                                updateCell(santri.id, field, event.target.value)
                              }
                              onKeyDown={(event) =>
                                handleCellKeyDown(event, index, field)
                              }
                              onFocus={(event) => event.target.select()}
                              disabled={isSaving}
                              data-cell={`${index}:${field}`}
                              aria-label={`Nilai ${field} ${santri.full_name}`}
                              aria-invalid={errors[field] ? true : undefined}
                              aria-describedby={
                                errors[field]
                                  ? `err-${santri.id}-${field}`
                                  : undefined
                              }
                              placeholder="—"
                              className={cn(
                                "h-11 w-[4.75rem] rounded-lg border bg-background px-1 text-center text-sm font-semibold tabular-nums text-foreground transition-colors placeholder:font-normal placeholder:text-muted-foreground/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-60",
                                errors[field]
                                  ? "border-rose-500/60 bg-rose-500/5 text-rose-700 focus-visible:ring-rose-500/60 dark:text-rose-300"
                                  : row[field].trim() === ""
                                  ? "border-amber-500/40 bg-amber-500/[0.07] focus-visible:ring-amber-500/60"
                                  : "border-input focus-visible:ring-emerald-500/60"
                              )}
                            />
                            {errors[field] && (
                              <span
                                id={`err-${santri.id}-${field}`}
                                className="text-[10px] font-medium text-rose-600 dark:text-rose-400"
                              >
                                {errors[field]}
                              </span>
                            )}
                          </div>
                        </td>
                      ))}

                      <td className="px-3 py-3 text-center">
                        <span
                          className={cn(
                            "inline-flex min-w-[3.25rem] justify-center rounded-full px-2.5 py-1 font-mono text-sm font-semibold",
                            isBlank
                              ? "bg-amber-500/10 text-amber-700 dark:text-amber-300"
                              : belowKkm
                              ? "bg-rose-500/10 text-rose-700 dark:text-rose-300"
                              : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                          )}
                        >
                          {isBlank ? "—" : nilaiAkhir.toFixed(2)}
                        </span>
                      </td>

                      <td className="px-3 py-3 text-center">
                        <span className="font-mono text-sm font-semibold text-foreground">
                          {predikat}
                        </span>
                      </td>

                      <td className="px-3 py-3 text-center">
                        {status === "BELUM" ? (
                          <Badge variant="warning" className="gap-1">
                            <AlertTriangle
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                            Belum dinilai
                          </Badge>
                        ) : status === "TUNTAS" ? (
                          <Badge variant="success" className="gap-1">
                            <CheckCircle2
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                            Tuntas
                          </Badge>
                        ) : (
                          <Badge variant="danger" className="gap-1">
                            <AlertTriangle
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                            Remedial
                          </Badge>
                        )}
                      </td>

                      <td className="px-3 py-3">
                        <input
                          type="text"
                          maxLength={500}
                          value={row.catatan}
                          onChange={(event) =>
                            updateCell(santri.id, "catatan", event.target.value)
                          }
                          onKeyDown={(event) =>
                            handleCellKeyDown(event, index, "catatan")
                          }
                          disabled={isSaving}
                          data-cell={`${index}:catatan`}
                          aria-label={`Catatan untuk ${santri.full_name}`}
                          placeholder="Catatan…"
                          className="h-11 w-44 rounded-lg border border-input bg-background px-3 text-sm text-foreground transition-colors placeholder:text-muted-foreground/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-60"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="grid gap-3 border-t border-border/60 bg-muted/20 p-4 sm:grid-cols-4 sm:p-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-300">
                <ClipboardList className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                  Rata-rata
                </p>
                <p className="font-mono text-sm font-semibold text-foreground">
                  {summary.rataRata}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                  Tuntas
                </p>
                <p className="text-sm font-semibold text-foreground">
                  {summary.tuntas} santri
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-300">
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                  Di bawah KKM
                </p>
                <p className="text-sm font-semibold text-foreground">
                  {summary.remedial} santri
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-300">
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                  Belum dinilai
                </p>
                <p className="text-sm font-semibold text-foreground">
                  {summary.belum} santri
                </p>
              </div>
            </div>
          </div>
        </Card>
      )}

      <StickySaveBar
        open={canSave}
        saving={isSaving}
        disabled={saveDisabled}
        count={changedIds.length}
        hint={hintText}
        onSave={handleSave}
      />
    </div>
  );
}
