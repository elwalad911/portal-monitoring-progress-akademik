export interface MapelNilai {
  id: string;
  nama: string;
  nilai: number;
  kkm: number;
  remedial: boolean;
}

export interface SantriRiskRow {
  id: string;
  nis: string;
  nama: string;
  kelas: string;
  kelas_id: string;
  total_mapel: number;
  rata_rata: number;
  tuntas: number;
  remedial: number;
  mapel_remedial: MapelNilai[];
  /** Seluruh nilai santri pada cakupan filter saat ini (untuk dialog detail). */
  mapel_nilai: MapelNilai[];
}

export type RiskLevel = "aman" | "perhatian" | "berisiko";

export function riskLevelOf(row: Pick<SantriRiskRow, "remedial">): RiskLevel {
  if (row.remedial >= 2) return "berisiko";
  if (row.remedial === 1) return "perhatian";
  return "aman";
}

/** Format angka nilai dengan dua desimal gaya Indonesia. */
export function formatNilai(value: number) {
  return value.toLocaleString("id-ID", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
