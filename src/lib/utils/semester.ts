/**
 * Urutkan daftar semester dari yang paling baru ke paling lama.
 *
 * Format semester yang dipakai aplikasi: "Ganjil 2025/2026" / "Genap 2024/2025".
 * Urutan alfabet biasa salah (Genap < Ganjil), jadi urutkan berdasarkan
 * tahun ajaran lebih dulu, lalu Ganjil sebelum Genap.
 */
export function sortSemestersDesc(semesters: string[]): string[] {
  const weight = (semester: string) => {
    const yearMatch = semester.match(/(\d{4})\s*\/\s*(\d{4})/);
    const startYear = yearMatch ? Number(yearMatch[1]) : 0;
    const isGenap = /genap/i.test(semester) ? 1 : 0;
    return startYear * 2 + isGenap;
  };

  return [...semesters].sort((a, b) => weight(b) - weight(a));
}
