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
import { Download, FileText, Loader2, UserRound } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { FormError } from "@/components/shared/form-controls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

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

const selectClass =
  "h-11 rounded-xl border border-input bg-background px-3 pr-8 text-sm text-foreground transition-colors hover:border-border focus-visible:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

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
        .select(
          `
          id,
          nis,
          profiles!santri_profile_id_fkey (full_name),
          kelas:kelas (nama_kelas)
        `
        )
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
        .select(
          `
          nilai_harian,
          nilai_uts,
          nilai_uas,
          nilai_akhir,
          mapel:mata_pelajaran (nama_mapel, kategori, kkm)
        `
        )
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
  const remedial = items.filter((item) => item.nilai_akhir < item.kkm).length;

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
      <PageHeader
        eyebrow="Ruang Wali Santri"
        title="Export Rapor PDF"
        description="Unduh laporan hasil belajar anak dalam format PDF siap cetak."
        icon={<FileText className="h-5 w-5" />}
        actions={
          children.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <label className="sr-only" htmlFor="pilih-anak">
                Pilih anak
              </label>
              <select
                id="pilih-anak"
                value={selectedChild}
                onChange={(e) => setSelectedChild(e.target.value)}
                className={selectClass}
              >
                {children.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.full_name}
                  </option>
                ))}
              </select>

              <label className="sr-only" htmlFor="pilih-semester-rapor">
                Pilih semester
              </label>
              <select
                id="pilih-semester-rapor"
                value={selectedSemester}
                onChange={(e) => setSelectedSemester(e.target.value)}
                className={selectClass}
              >
                {semesters.length === 0 && (
                  <option value="">Belum ada nilai</option>
                )}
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
                  <Loader2
                    className="h-4 w-4 animate-spin motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                ) : (
                  <Download className="h-4 w-4" aria-hidden="true" />
                )}
                {isGenerating ? "Menyiapkan…" : "Unduh PDF"}
              </Button>
            </div>
          ) : undefined
        }
      />

      {error && <FormError message={error} />}

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-28 w-full rounded-2xl" />
          <Skeleton className="h-[360px] w-full rounded-2xl" />
        </div>
      ) : children.length === 0 ? (
        <Card className="border-border/70 bg-card/70 p-4 backdrop-blur">
          <EmptyState
            icon={<UserRound className="h-7 w-7" />}
            title="Tidak ada anak terdaftar"
            description="Anda belum terhubung dengan data santri. Hubungi admin untuk pendaftaran."
          />
        </Card>
      ) : items.length === 0 ? (
        <Card className="border-border/70 bg-card/70 p-4 backdrop-blur">
          <EmptyState
            icon={<FileText className="h-7 w-7" />}
            title="Belum ada nilai untuk semester ini"
            description="Pilih semester lain atau tunggu ustadz menginput nilai."
          />
        </Card>
      ) : (
        <>
          <Card className="border-border/70 bg-card/70 p-5 backdrop-blur sm:p-6">
            <div className="mb-4 flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                <FileText className="h-4 w-4" aria-hidden="true" />
              </span>
              <h2 className="text-lg font-semibold text-foreground">
                Pratinjau Rapor
              </h2>
            </div>
            <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Nama Santri
                </dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {child?.full_name}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  NIS
                </dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {child?.nis}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Kelas
                </dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {child?.kelas_nama}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Semester
                </dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {selectedSemester}
                </dd>
              </div>
            </dl>
          </Card>

          <Card className="overflow-hidden border-border/70 bg-card/70 backdrop-blur">
            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[880px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-border/70 bg-muted/40">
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
                        scope="col"
                        className="whitespace-nowrap px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
                      >
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, index) => {
                    const status = getStatus(item.nilai_akhir, item.kkm);
                    return (
                      <tr
                        key={`${item.nama_mapel}-${index}`}
                        className="border-b border-border/50 transition-colors last:border-0 hover:bg-emerald-500/[0.045]"
                      >
                        <td className="px-4 py-3 text-sm tabular-nums text-muted-foreground">
                          {index + 1}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-sm font-medium text-foreground">
                          {item.nama_mapel}
                        </td>
                        <td className="px-4 py-3 text-sm text-muted-foreground">
                          {item.kategori}
                        </td>
                        <td className="px-4 py-3 text-sm tabular-nums text-muted-foreground">
                          {item.kkm}
                        </td>
                        <td className="px-4 py-3 text-sm tabular-nums text-muted-foreground">
                          {item.nilai_harian}
                        </td>
                        <td className="px-4 py-3 text-sm tabular-nums text-muted-foreground">
                          {item.nilai_uts}
                        </td>
                        <td className="px-4 py-3 text-sm tabular-nums text-muted-foreground">
                          {item.nilai_uas}
                        </td>
                        <td className="px-4 py-3 text-sm font-semibold tabular-nums text-foreground">
                          {item.nilai_akhir.toFixed(2)}
                        </td>
                        <td className="px-4 py-3 text-sm text-muted-foreground">
                          {getPredikat(item.nilai_akhir)}
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            variant={status === "TUNTAS" ? "success" : "danger"}
                          >
                            {status}
                          </Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="flex flex-col gap-2 border-t border-border/70 bg-muted/20 p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
              <p className="text-muted-foreground">
                Rata-rata Nilai Akhir:{" "}
                <span className="font-semibold text-foreground">{rataRata}</span>
              </p>
              <p className="text-muted-foreground">
                Predikat Rata-rata:{" "}
                <span className="font-semibold text-foreground">
                  {getPredikat(rataRata)}
                </span>
              </p>
              <p className="text-muted-foreground">
                Remedial:{" "}
                <span
                  className={cn(
                    "font-semibold",
                    remedial > 0
                      ? "text-rose-700 dark:text-rose-300"
                      : "text-emerald-700 dark:text-emerald-300"
                  )}
                >
                  {remedial}
                </span>
              </p>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
