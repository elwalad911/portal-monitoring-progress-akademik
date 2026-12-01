import { z } from "zod";

// ==========================================
// SKema Validasi Kelas
// ==========================================
export const kelasSchema = z.object({
  nama_kelas: z.string().min(2, "Nama kelas minimal 2 karakter"),
  tingkat: z.coerce.number().int().min(1).max(12, "Tingkat harus 1-12"),
  tahun_ajaran: z.string().min(1, "Tahun ajaran wajib diisi"),
});

export type KelasInput = z.infer<typeof kelasSchema>;

// ==========================================
// Skema Validasi Mata Pelajaran
// ==========================================
export const mapelSchema = z.object({
  kode_mapel: z.string().min(2, "Kode mapel minimal 2 karakter"),
  nama_mapel: z.string().min(2, "Nama mapel minimal 2 karakter"),
  kategori: z.enum(["UMUM", "DINIYAH"], {
    required_error: "Kategori wajib dipilih",
  }),
  kkm: z.coerce.number().min(0).max(100, "KKM harus 0-100"),
});

export type MapelInput = z.infer<typeof mapelSchema>;

// ==========================================
// Skema Validasi Santri
// ==========================================
export const santriSchema = z.object({
  nis: z.string().min(2, "NIS minimal 2 karakter"),
  full_name: z.string().min(2, "Nama lengkap wajib diisi"),
  email: z.string().email("Format email tidak valid"),
  kelas_id: z.string().uuid("Kelas wajib dipilih"),
  wali_profile_id: z.string().uuid().optional().nullable(),
  profile_id: z.string().uuid().optional().nullable(),
});

export type SantriInput = z.infer<typeof santriSchema>;

// ==========================================
// Skema Validasi Plotting Ustadz Pengampu
// ==========================================
export const pengampuSchema = z.object({
  ustadz_id: z.string().uuid("Ustadz wajib dipilih"),
  mapel_id: z.string().uuid("Mata pelajaran wajib dipilih"),
  kelas_id: z.string().uuid("Kelas wajib dipilih"),
});

export type PengampuInput = z.infer<typeof pengampuSchema>;