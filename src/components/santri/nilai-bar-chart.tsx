"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Layers } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export interface NilaiBarDatum {
  nama: string;
  nilai: number;
  kkm: number;
}

interface NilaiBarChartProps {
  data: NilaiBarDatum[];
  semester: string;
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
 * Grafik batang nilai akhir vs KKM. Dipisah dari halaman agar recharts
 * hanya dimuat saat komponen ini dibutuhkan (dynamic import).
 */
export function NilaiBarChart({ data, semester }: NilaiBarChartProps) {
  return (
    <Card className="border-border/70 bg-card/70 p-5 backdrop-blur sm:p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Grafik Nilai per Mata Pelajaran
          </h2>
          <p className="text-sm text-muted-foreground">
            Semester {semester} — hijau tuntas, merah di bawah KKM.
          </p>
        </div>
        <Badge variant="outline" className="gap-1">
          <Layers className="h-3 w-3" aria-hidden="true" />
          {data.length} mapel
        </Badge>
      </div>
      <div
        className="h-80 w-full"
        role="img"
        aria-label={`Grafik batang nilai akhir ${data.length} mata pelajaran pada semester ${semester}.`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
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
              {data.map((item, index) => (
                <Cell
                  key={index}
                  fill={item.nilai >= item.kkm ? "#059669" : "#e11d48"}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
