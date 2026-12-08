import type { createServerClient } from "@/lib/supabase/server";

type ServerSupabaseClient = Awaited<ReturnType<typeof createServerClient>>;

export interface PengampuPair {
  kelas_id: string;
  mapel_id: string;
}

export interface PairProgress {
  /** Jumlah santri aktif di kelas tersebut. */
  totalSantri: number;
  /** Jumlah santri yang sudah punya nilai untuk mapel ini pada semester aktif. */
  terisi: number;
  /** Persentase pengisian 0-100. */
  persen: number;
}

export function pairKey(kelasId: string, mapelId: string) {
  return `${kelasId}::${mapelId}`;
}

/**
 * Hitung progres pengisian nilai per pasangan kelas + mapel.
 *
 * Hanya memakai data yang memang dapat dibaca ustadz lewat RLS:
 * roster santri di kelas yang diampu dan nilai pada mapel yang diampu.
 * Tidak ada data contoh/tren yang dikarang.
 */
export async function loadPairProgress(
  supabase: ServerSupabaseClient,
  pairs: PengampuPair[],
  semester: string
): Promise<Map<string, PairProgress>> {
  const result = new Map<string, PairProgress>();
  if (pairs.length === 0) return result;

  const kelasIds = [...new Set(pairs.map((pair) => pair.kelas_id))];
  const mapelIds = [...new Set(pairs.map((pair) => pair.mapel_id))];

  const [santriRes, scoreRes] = await Promise.all([
    supabase.from("santri").select("id, kelas_id").in("kelas_id", kelasIds),
    supabase
      .from("akademik_scores")
      .select("santri_id, mapel_id")
      .eq("semester", semester)
      .in("mapel_id", mapelIds),
  ]);

  const santriByKelas = new Map<string, string[]>();
  for (const row of santriRes.data ?? []) {
    if (!row.kelas_id) continue;
    const list = santriByKelas.get(row.kelas_id) ?? [];
    list.push(row.id);
    santriByKelas.set(row.kelas_id, list);
  }

  const filled = new Set(
    (scoreRes.data ?? []).map((row) => pairKey(row.santri_id, row.mapel_id))
  );

  for (const pair of pairs) {
    const santriIds = santriByKelas.get(pair.kelas_id) ?? [];
    const terisi = santriIds.filter((id) =>
      filled.has(pairKey(id, pair.mapel_id))
    ).length;

    result.set(pairKey(pair.kelas_id, pair.mapel_id), {
      totalSantri: santriIds.length,
      terisi,
      persen:
        santriIds.length > 0
          ? Math.round((terisi / santriIds.length) * 100)
          : 0,
    });
  }

  return result;
}
