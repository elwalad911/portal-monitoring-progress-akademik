"use server";

import { createServerClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { batchScoreSchema, type BatchScoreInput } from "@/lib/validations/scores";

const supabase = createServerClient();

// ==========================================
// Aksi Upsert Batch Nilai Akademik
// ==========================================
export async function upsertScoresBatch(scores: BatchScoreInput) {
  const validated = batchScoreSchema.safeParse(scores);
  if (!validated.success) {
    return { error: "Validasi gagal", details: validated.error.flatten() };
  }

  // Hapus nilai_akhir dari payload jika ada (karena GENERATED COLUMN di database)
  const payload = validated.data.map(({ nilai_akhir, ...rest }) => rest);

  const { error } = await supabase.from("akademik_scores").upsert(payload, {
    onConflict: "santri_id,mapel_id,semester",
  });

  if (error) {
    // Kode error 42501 = RLS violation
    if (error.code === "42501") {
      return {
        error: "Akses ditolak: Anda tidak memiliki wewenang menginput nilai untuk kelas atau mata pelajaran ini.",
        code: "RLS_POLICY_VIOLATION",
      };
    }
    return { error: error.message };
  }

  revalidatePath("/ustadz/gradebook");
  return { success: true };
}

// ==========================================
// Aksi Ambil Nilai Berdasarkan Kelas & Mapel & Semester
// ==========================================
export async function getScoresByKelasMapelSemester({
  kelas_id,
  mapel_id,
  semester,
}: {
  kelas_id: string;
  mapel_id: string;
  semester: string;
}) {
  const { data, error } = await supabase
    .from("akademik_scores")
    .select(`
      *,
      santri:akademik_scores_santri_id_fkey (
        nis,
        full_name,
        kelas_id
      ),
      mata_pelajaran (
        kode_mapel,
        nama_mapel,
        kategori,
        kkm
      )
    `)
    .eq("semester", semester)
    .order("santri(full_name)", { ascending: true });

  if (error) {
    return { error: error.message, data: [] };
  }

  // Filter di sisi aplikasi untuk memastikan hanya santri di kelas yang diminta
  // (RLS di database juga akan membantu, tapi filter tambahan untuk keamanan)
  const filtered = (data || []).filter(
    (row: any) => row.santri?.kelas_id === kelas_id
  );

  return { data: filtered, error: null };
}

// ==========================================
// Aksi Ambil Nilai Berdasarkan Santri
// ==========================================
export async function getScoresBySantri({
  santri_id,
  semester,
}: {
  santri_id: string;
  semester?: string;
}) {
  let query = supabase
    .from("akademik_scores")
    .select(`
      *,
      mata_pelajaran (
        kode_mapel,
        nama_mapel,
        kategori,
        kkm
      )
    `)
    .eq("santri_id", santri_id)
    .order("created_at", { ascending: false });

  if (semester) {
    query = query.eq("semester", semester);
  }

  const { data, error } = await query;

  if (error) {
    return { error: error.message, data: [] };
  }

  return { data: data || [], error: null };
}