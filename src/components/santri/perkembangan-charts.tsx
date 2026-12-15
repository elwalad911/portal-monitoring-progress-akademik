"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export interface SemesterPoint {
  semester: string;
  rata_rata: number;
  total_mapel: number;
}

export interface MapelPoint {
  nama: string;
  nilai: number;
  kkm: number;
}

interface PerkembanganChartsProps {
  semesterPoints: SemesterPoint[];
  mapelPoints: MapelPoint[];
  selectedSemester: string;
}

const tooltipStyle = {
  backgroundColor: "hsl(var(--popover))",
  border: "1px solid hsl(var(--border))",
  borderRadius: "0.75rem",
  fontSize: "12px",
  color: "hsl(var(--popover-foreground))",
  boxShadow: "0 12px 32px -16px rgba(0,0,0,0.35)",
} as const;

/**
 * Dua grafik halaman perkembangan santri. Dipisah agar recharts
 * dimuat lewat dynamic import dan tidak membebani bundle awal.
 */
export function PerkembanganCharts({
  semesterPoints,
  mapelPoints,
  selectedSemester,
}: PerkembanganChartsProps) {
  return (
    <>
      <Card className="border-border/70 bg-card/70 p-5 backdrop-blur sm:p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Tren Rata-rata per Semester
            </h2>
            <p className="text-sm text-muted-foreground">
              Garis putus-putus menandakan target kelulusan (75).
            </p>
          </div>
          <Badge variant="warning">Target 75</Badge>
        </div>
        <div
          className="h-72 w-full"
          role="img"
          aria-label={`Grafik garis tren rata-rata nilai dari ${semesterPoints.length} semester.`}
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={semesterPoints}
              margin={{ top: 8, right: 24, left: 0, bottom: 8 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#64748b"
                strokeOpacity={0.25}
                vertical={false}
              />
              <XAxis
                dataKey="semester"
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                tickLine={false}
                axisLine={{ stroke: "hsl(var(--border))" }}
              />
              <YAxis
                domain={[0, 100]}
                width={32}
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                cursor={{ stroke: "hsl(var(--border))" }}
              />
              <ReferenceLine
                y={75}
                stroke="#f59e0b"
                strokeDasharray="4 4"
                label={{
                  value: "Target 75",
                  position: "insideTopRight",
                  fontSize: 11,
                  fill: "hsl(var(--muted-foreground))",
                }}
              />
              <Line
                type="monotone"
                dataKey="rata_rata"
                name="Rata-rata"
                stroke="#059669"
                strokeWidth={3}
                dot={{ r: 4, fill: "#059669", strokeWidth: 0 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="border-border/70 bg-card/70 p-5 backdrop-blur sm:p-6">
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-foreground">
            Nilai vs KKM — {selectedSemester}
          </h2>
          <p className="text-sm text-muted-foreground">
            Hijau tuntas, merah di bawah KKM.
          </p>
        </div>
        <div
          className="h-80 w-full"
          role="img"
          aria-label={`Grafik batang perbandingan nilai akhir dan KKM untuk ${mapelPoints.length} mata pelajaran.`}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={mapelPoints}
              margin={{ top: 8, right: 12, bottom: 72, left: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#64748b"
                strokeOpacity={0.25}
                vertical={false}
              />
              <XAxis
                dataKey="nama"
                interval={0}
                angle={-20}
                textAnchor="end"
                height={78}
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                tickLine={false}
                axisLine={{ stroke: "hsl(var(--border))" }}
              />
              <YAxis
                domain={[0, 100]}
                width={32}
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                cursor={{ fill: "hsl(var(--muted))", opacity: 0.4 }}
              />
              <Bar
                dataKey="kkm"
                name="KKM"
                fill="#94a3b8"
                fillOpacity={0.35}
                radius={[4, 4, 0, 0]}
              />
              <Bar dataKey="nilai" name="Nilai Akhir" radius={[4, 4, 0, 0]}>
                {mapelPoints.map((point, index) => (
                  <Cell
                    key={index}
                    fill={point.nilai >= point.kkm ? "#059669" : "#e11d48"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </>
  );
}
