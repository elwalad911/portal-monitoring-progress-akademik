import { z } from "zod";

// ==========================================
// Skema Validasi Input Nilai Akademik
// ==========================================
export const scoreInputSchema = z.object({
  santri_id: z.string().uuid({ message: "ID Santri tidak valid" }),
  mapel_id: z.string().uuid({ message: "ID Mata Pelajaran tidak valid" }),
  semester: z.string().min(4, { message: "Semester wajib diisi" }).max(30),
  nilai_harian: z.coerce.number().min(0, "Nilai minimal 0").max(100, "Nilai maksimal 100"),
  nilai_uts: z.coerce.number().min(0, "Nilai minimal 0").max(100, "Nilai maksimal 100"),
  nilai_uas: z.coerce.number().min(0, "Nilai minimal 0").max(100, "Nilai maksimal 100"),
  catatan: z.string().max(500).optional().nullable(),
});

export type ScoreInput = z.infer<typeof scoreInputSchema>;

// ==========================================
// Skema Validasi Batch Upsert (Array)
// ==========================================
export const batchScoreSchema = z.array(scoreInputSchema);

export type BatchScoreInput = z.infer<typeof batchScoreSchema>;