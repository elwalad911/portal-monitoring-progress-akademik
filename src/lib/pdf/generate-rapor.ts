import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

export interface RaporItem {
  nama_mapel: string;
  kategori: string;
  kkm: number;
  nilai_harian: number;
  nilai_uts: number;
  nilai_uas: number;
  nilai_akhir: number;
}

export interface RaporData {
  nama_santri: string;
  nis: string;
  kelas: string;
  semester: string;
  nama_wali?: string;
  items: RaporItem[];
}

export function getPredikat(nilai: number): string {
  if (nilai >= 85) return "A";
  if (nilai >= 75) return "B";
  if (nilai >= 65) return "C";
  return "D";
}

export function getStatus(nilai: number, kkm: number): "TUNTAS" | "REMEDIAL" {
  return nilai >= kkm ? "TUNTAS" : "REMEDIAL";
}

export function hitungRataRata(items: RaporItem[]): number {
  if (items.length === 0) return 0;
  const total = items.reduce((sum, item) => sum + item.nilai_akhir, 0);
  return Number((total / items.length).toFixed(2));
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function generateRaporPdf(data: RaporData): void {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text("PORTAL MONITORING AKADEMIK SANTRI", 105, 16, {
    align: "center",
  });
  doc.setFontSize(12);
  doc.text("LAPORAN HASIL BELAJAR (RAPOR)", 105, 23, { align: "center" });

  doc.setDrawColor(37, 99, 235);
  doc.setLineWidth(0.8);
  doc.line(14, 27, 196, 27);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(`Nama Santri : ${data.nama_santri}`, 14, 35);
  doc.text(`NIS : ${data.nis}`, 14, 41);
  doc.text(`Kelas : ${data.kelas}`, 120, 35);
  doc.text(`Semester : ${data.semester}`, 120, 41);

  autoTable(doc, {
    startY: 48,
    head: [
      [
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
      ],
    ],
    body: data.items.map((item, index) => [
      String(index + 1),
      item.nama_mapel,
      item.kategori,
      String(item.kkm),
      item.nilai_harian.toFixed(1),
      item.nilai_uts.toFixed(1),
      item.nilai_uas.toFixed(1),
      item.nilai_akhir.toFixed(2),
      getPredikat(item.nilai_akhir),
      getStatus(item.nilai_akhir, item.kkm),
    ]),
    styles: { fontSize: 8.5, cellPadding: 2 },
    headStyles: {
      fillColor: [37, 99, 235],
      textColor: 255,
      fontStyle: "bold",
      halign: "center",
    },
    columnStyles: {
      0: { halign: "center", cellWidth: 10 },
      2: { halign: "center", cellWidth: 20 },
      3: { halign: "center", cellWidth: 12 },
      4: { halign: "center", cellWidth: 15 },
      5: { halign: "center", cellWidth: 15 },
      6: { halign: "center", cellWidth: 15 },
      7: { halign: "center", cellWidth: 16 },
      8: { halign: "center", cellWidth: 18 },
      9: { halign: "center", cellWidth: 22 },
    },
    didParseCell: (hookData) => {
      if (
        hookData.section === "body" &&
        hookData.column.index === 9 &&
        hookData.cell.raw === "REMEDIAL"
      ) {
        hookData.cell.styles.textColor = [185, 28, 28];
        hookData.cell.styles.fontStyle = "bold";
      }
    },
  });

  const lastTable = (doc as unknown as { lastAutoTable?: { finalY: number } })
    .lastAutoTable;
  const summaryY = (lastTable?.finalY || 48) + 10;

  const rataRata = hitungRataRata(data.items);
  const totalRemedial = data.items.filter(
    (item) => item.nilai_akhir < item.kkm
  ).length;

  doc.setFontSize(10);
  doc.text(`Rata-rata Nilai Akhir : ${rataRata}`, 14, summaryY);
  doc.text(`Predikat Rata-rata : ${getPredikat(rataRata)}`, 14, summaryY + 6);
  doc.text(`Mata Pelajaran Remedial : ${totalRemedial}`, 14, summaryY + 12);

  doc.setFontSize(9);
  doc.text(
    `Dicetak pada ${new Date().toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    })}`,
    196,
    summaryY + 12,
    { align: "right" }
  );

  doc.setFontSize(8);
  doc.setTextColor(100);
  doc.text(
    "Dokumen ini dihasilkan otomatis oleh Portal Monitoring Akademik Santri.",
    105,
    288,
    { align: "center" }
  );

  doc.save(
    `Rapor_${slugify(data.nama_santri)}_${slugify(data.semester)}.pdf`
  );
}
