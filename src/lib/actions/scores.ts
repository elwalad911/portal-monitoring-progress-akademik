"use server";

import { createServerClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { batchScoreSchema, type BatchScoreInput } from "@/lib/validations/scores";

// Supabase client dibuat per-request (cookies() hanya valid di dalam request)
async function db() {
  return createServerClient();
}

// ==========================================
// Aksi Upsert Batch Nilai Akademik
// ==========================================
export async function upsertScoresBatch(scores: BatchScoreInput) {
  const validated = batchScoreSchema.safeParse(scores);
  if (!validated.success) {
    return { error: "Validasi gagal", details: validated.error.flatten() };
  }

  const supabase = await db();

  // ustadz_id wajib (NOT NULL) dan diambil dari sesi login, bukan dari client
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: "Anda tidak terautentikasi. Silakan login ulang." };
  }

  // nilai_akhir tidak ada di input schema (GENERATED COLUMN di database)
  const payload = validated.data.map((score) => ({
    ...score,
    ustadz_id: user.id,
  }));

  const { error } = await supabase.from("akademik_scores").upsert(payload, {
    onConflict: "santri_id,mapel_id,semester",
  });

  if (error) {
    // Kode error 42501 = RLS / privilege violation
    if (error.code === "42501") {
      return {
        error:
          "Akses ditolak: Anda tidak memiliki wewenang menginput nilai untuk kelas atau mata pelajaran ini.",
        code: "RLS_POLICY_VIOLATION",
      };
    }
    return { error: error.message };
  }

  revalidatePath("/ustadz/gradebook");
  revalidatePath("/santri");
  revalidatePath("/wali");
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
  const supabase = await db();

  const { data, error } = await supabase
    .from("akademik_scores")
    .select(`
      *,
      santri:akademik_scores_santri_id_fkey (
        id,
        nis,
        kelas_id,
        profiles!santri_profile_id_fkey (
          full_name
        )
      ),
      mata_pelajaran (
        kode_mapel,
        nama_mapel,
        kategori,
        kkm
      )
    `)
    .eq("semester", semester)
    .eq("mapel_id", mapel_id);

  if (error) {
    return { error: error.message, data: [] };
  }

  // Filter di sisi aplikasi untuk memastikan hanya santri di kelas yang diminta
  // (RLS di database juga akan membantu, tapi filter tambahan untuk keamanan)
  const filtered = (data || [])
    .filter((row: any) => row.santri?.kelas_id === kelas_id)
    .sort((a: any, b: any) =>
      String(a.santri?.nis || "").localeCompare(String(b.santri?.nis || ""))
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
  const supabase = await db();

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
