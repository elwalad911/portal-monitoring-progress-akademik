import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  ClipboardList,
  GraduationCap,
  Layers,
  Users,
} from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { createServerClient } from "@/lib/supabase/server";
import { formatAngka } from "@/lib/utils/format";
import { loadPairProgress, pairKey } from "@/lib/ustadz/progress";

const ACTIVE_SEMESTER =
  process.env.NEXT_PUBLIC_ACTIVE_SEMESTER || "Ganjil 2025/2026";

interface KelasDiampu {
  id: string;
  nama_kelas: string;
  tingkat: number;
  tahun_ajaran: string;
  mata_pelajaran: {
    id: string;
    kode_mapel: string;
    nama_mapel: string;
    kategori: string;
    kkm: number;
  }[];
}

export default async function UstadzKelasPage() {
  const supabase = await createServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: pengampu } = await supabase
    .from("ustadz_pengampu")
    .select(
      `
      *,
      kelas (id, nama_kelas, tingkat, tahun_ajaran),
      mata_pelajaran (id, kode_mapel, nama_mapel, kategori, kkm)
    `
    )
    .eq("ustadz_id", user?.id ?? "");

  // Kelompokkan per kelas
  const kelasMap = new Map<string, KelasDiampu>();

  pengampu?.forEach((p) => {
    const kelasId = p.kelas.id;
    if (!kelasMap.has(kelasId)) {
      kelasMap.set(kelasId, {
        id: p.kelas.id,
        nama_kelas: p.kelas.nama_kelas,
        tingkat: p.kelas.tingkat,
        tahun_ajaran: p.kelas.tahun_ajaran,
        mata_pelajaran: [],
      });
    }
    kelasMap.get(kelasId)?.mata_pelajaran.push(p.mata_pelajaran);
  });

  const kelasList = Array.from(kelasMap.values()).sort((a, b) =>
    a.nama_kelas.localeCompare(b.nama_kelas)
  );

  const progressMap = await loadPairProgress(
    supabase,
    (pengampu ?? []).map((p) => ({
      kelas_id: p.kelas_id,
      mapel_id: p.mapel_id,
    })),
    ACTIVE_SEMESTER
  );

  const totalMapel = kelasList.reduce(
    (total, kelas) => total + kelas.mata_pelajaran.length,
    0
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Area Ustadz"
        title="Kelas yang Diampu"
        description="Pilih mata pelajaran untuk melihat daftar santri dan menginput nilai."
        icon={<Layers className="h-5 w-5" aria-hidden="true" />}
        meta={
          <>
            <Badge variant="success">
              {formatAngka(kelasList.length)} kelas
            </Badge>
            <Badge variant="info">{formatAngka(totalMapel)} mata pelajaran</Badge>
            <Badge variant="secondary">Semester {ACTIVE_SEMESTER}</Badge>
          </>
        }
        actions={
          <Button asChild variant="outline" className="h-11 gap-2">
            <Link href="/ustadz/gradebook">
              <ClipboardList className="h-4 w-4" aria-hidden="true" />
              Buka Gradebook
            </Link>
          </Button>
        }
      />

      {kelasList.length === 0 ? (
        <Card className="border-dashed border-border/70 bg-card/60">
          <EmptyState
            icon={<GraduationCap className="mx-auto h-10 w-10 text-emerald-500" />}
            title="Belum ada kelas yang diampu"
            description="Hubungi Super Admin untuk melakukan plotting kelas dan mata pelajaran terlebih dahulu."
          />
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {kelasList.map((kelas) => {
            const firstProgress = progressMap.get(
              pairKey(kelas.id, kelas.mata_pelajaran[0]?.id ?? "")
            );
            const santriTotal = firstProgress?.totalSantri ?? 0;

            return (
              <Card
                key={kelas.id}
                className="group relative overflow-hidden border-border/70 bg-card/70 p-5 shadow-sm backdrop-blur"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-12 -top-14 h-36 w-36 rounded-full bg-gradient-to-br from-emerald-500/15 via-teal-500/10 to-cyan-500/10 opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100"
                />

                <div className="relative flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/25">
                      <GraduationCap className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate text-base font-semibold text-foreground">
                        Kelas {kelas.nama_kelas}
                      </h2>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Tingkat {kelas.tingkat} · {kelas.tahun_ajaran}
                      </p>
                    </div>
                  </div>
                  <Badge variant="secondary" className="shrink-0 gap-1">
                    <Users className="h-3 w-3" aria-hidden="true" />
                    {formatAngka(santriTotal)} santri
                  </Badge>
                </div>

                <ul className="relative mt-4 space-y-2">
                  {kelas.mata_pelajaran.map((mapel) => {
                    const progress = progressMap.get(
                      pairKey(kelas.id, mapel.id)
                    ) ?? { totalSantri: 0, terisi: 0, persen: 0 };

                    return (
                      <li key={mapel.id}>
                        <Link
                          href={`/ustadz/gradebook?kelas_id=${kelas.id}&mapel_id=${mapel.id}`}
                          className="group/mapel flex items-center gap-3 rounded-xl border border-border/60 bg-background/40 p-3 transition-colors hover:border-emerald-500/40 hover:bg-emerald-500/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                        >
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-300">
                            <BookOpen className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="truncate text-sm font-medium text-foreground">
                                {mapel.nama_mapel}
                              </p>
                              <Badge
                                variant={
                                  mapel.kategori === "DINIYAH"
                                    ? "success"
                                    : "info"
                                }
                                className="px-1.5 py-0 text-[9px]"
                              >
                                {mapel.kategori}
                              </Badge>
                            </div>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                              {mapel.kode_mapel} · KKM {Number(mapel.kkm)}
                            </p>
                            <div className="mt-2 flex items-center gap-2">
                              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-[width] duration-700 ease-out"
                                  style={{ width: `${progress.persen}%` }}
                                />
                              </div>
                              <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                                {progress.terisi}/{progress.totalSantri} nilai
                              </span>
                            </div>
                          </div>
                          <ArrowRight
                            className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover/mapel:translate-x-0.5 group-hover/mapel:text-emerald-600"
                            aria-hidden="true"
                          />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
