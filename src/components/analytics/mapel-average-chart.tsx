"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { useChartReady } from "@/components/analytics/chart-utils";
import { formatNilai } from "@/components/analytics/types";
import { cn } from "@/lib/utils";

export interface MapelAverageItem {
  nama: string;
  rata: number;
  kkm: number;
  jumlah: number;
}

interface Datum {
  nama: string;
  pendek: string;
  rata: number;
  kkm: number;
  jumlah: number;
  tuntas: boolean;
}

function truncate(value: string, max: number) {
  const clean = value.trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trimEnd()}…`;
}

const axisTick = {
  fontSize: 10,
  fill: "hsl(var(--muted-foreground))",
};

interface CategoryTickProps {
  x?: number;
  y?: number;
  payload?: { value?: string };
}

function CategoryTick({ x = 0, y = 0, payload }: CategoryTickProps) {
  return (
    <text
      x={x}
      y={y}
      dy={3}
      textAnchor="end"
      fontSize={10}
      fill="hsl(var(--muted-foreground))"
    >
      {truncate(String(payload?.value ?? ""), 18)}
    </text>
  );
}

const tooltipCursor = {
  fill: "hsl(var(--muted))",
  opacity: 0.35,
};

function AverageTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload?: Datum }>;
}) {
  const datum = payload?.[0]?.payload;
  if (!active || !datum) return null;

  const selisih = Number((datum.rata - datum.kkm).toFixed(2));

  return (
    <div className="pointer-events-none min-w-[10rem] max-w-[15rem] rounded-xl border border-border/70 bg-card/95 p-3 shadow-xl backdrop-blur-md">
      <p className="text-xs font-semibold leading-snug text-foreground">
        {datum.nama}
      </p>
      <p className="mt-1 font-mono text-2xl font-bold leading-none text-foreground">
        {formatNilai(datum.rata)}
      </p>
      <p className="mt-1 text-[11px] text-muted-foreground">
        Rata-rata dari {datum.jumlah} nilai · KKM {datum.kkm}
      </p>
      <span
        className={cn(
          "mt-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold",
          datum.tuntas
            ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
            : "bg-rose-500/12 text-rose-700 dark:text-rose-300"
        )}
      >
        {datum.tuntas
          ? `+${selisih} poin di atas KKM`
          : `${Math.abs(selisih)} poin di bawah KKM`}
      </span>
    </div>
  );
}

/**
 * Rata-rata nilai akhir per mata pelajaran dengan garis KKM.
 * Rata-rata dihitung dari nilai akhir yang sudah ada pada cakupan filter.
 */
export function MapelAverageChart({ items }: { items: MapelAverageItem[] }) {
  const { ref, isDesktop, shouldRender, animate } =
    useChartReady<HTMLDivElement>();

  const data: Datum[] = React.useMemo(
    () =>
      items.map((item) => ({
        nama: item.nama,
        pendek: truncate(item.nama, isDesktop ? 20 : 16),
        rata: item.rata,
        kkm: item.kkm,
        jumlah: item.jumlah,
        tuntas: item.rata >= item.kkm,
      })),
    [items, isDesktop]
  );

  const kkmValues = React.useMemo(
    () => [...new Set(items.map((item) => item.kkm))].sort((a, b) => a - b),
    [items]
  );

  const summary = items
    .map((item) => `${item.nama}: ${formatNilai(item.rata)} (KKM ${item.kkm})`)
    .join("; ");

  const height = isDesktop
    ? 300
    : Math.max(220, Math.min(420, items.length * 46));

  return (
    <div className="min-w-0">
      <div
        ref={ref}
        className="w-full min-w-0"
        style={{ height }}
        role="img"
        aria-label={`Rata-rata nilai per mata pelajaran. ${summary}`}
      >
        {shouldRender && (
          <ResponsiveContainer width="100%" height="100%">
            {isDesktop ? (
              <BarChart
                data={data}
                margin={{ top: 20, right: 12, bottom: 4, left: 0 }}
              >
                <defs>
                  <linearGradient id="analitikTuntas" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#34d399" />
                    <stop offset="100%" stopColor="#0f766e" />
                  </linearGradient>
                  <linearGradient id="analitikRemedial" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fb7185" />
                    <stop offset="100%" stopColor="#be123c" />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  vertical={false}
                  stroke="hsl(var(--border))"
                  strokeDasharray="4 4"
                />
                <XAxis
                  dataKey="pendek"
                  interval={0}
                  tickLine={false}
                  axisLine={false}
                  tick={axisTick}
                  height={44}
                  tickMargin={8}
                />
                <YAxis
                  domain={[0, 100]}
                  ticks={[0, 25, 50, 75, 100]}
                  width={34}
                  tickLine={false}
                  axisLine={false}
                  tick={axisTick}
                />
                <Tooltip
                  content={<AverageTooltip />}
                  cursor={tooltipCursor}
                  wrapperStyle={{ outline: "none" }}
                />
                {kkmValues.map((kkm) => (
                  <ReferenceLine
                    key={`kkm-${kkm}`}
                    y={kkm}
                    stroke="#f59e0b"
                    strokeOpacity={0.55}
                    strokeDasharray="6 4"
                    strokeWidth={1.25}
                  />
                ))}
                <Bar
                  dataKey="rata"
                  radius={[8, 8, 0, 0]}
                  maxBarSize={52}
                  isAnimationActive={animate}
                  animationDuration={900}
                  animationEasing="ease-out"
                >
                  {data.map((datum) => (
                    <Cell
                      key={datum.nama}
                      fill={
                        datum.tuntas
                          ? "url(#analitikTuntas)"
                          : "url(#analitikRemedial)"
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            ) : (
              <BarChart
                data={data}
                layout="vertical"
                margin={{ top: 8, right: 20, bottom: 4, left: 0 }}
              >
                <defs>
                  <linearGradient id="analitikTuntas" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#0f766e" />
                    <stop offset="100%" stopColor="#34d399" />
                  </linearGradient>
                  <linearGradient id="analitikRemedial" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#be123c" />
                    <stop offset="100%" stopColor="#fb7185" />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  horizontal={false}
                  stroke="hsl(var(--border))"
                  strokeDasharray="4 4"
                />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  ticks={[0, 50, 100]}
                  tickLine={false}
                  axisLine={false}
                  tick={axisTick}
                  height={22}
                />
                <YAxis
                  type="category"
                  dataKey="pendek"
                  width={104}
                  interval={0}
                  tickLine={false}
                  axisLine={false}
                  tick={<CategoryTick />}
                />
                <Tooltip
                  content={<AverageTooltip />}
                  cursor={tooltipCursor}
                  wrapperStyle={{ outline: "none" }}
                />
                {kkmValues.map((kkm) => (
                  <ReferenceLine
                    key={`kkm-${kkm}`}
                    x={kkm}
                    stroke="#f59e0b"
                    strokeOpacity={0.55}
                    strokeDasharray="6 4"
                    strokeWidth={1.25}
                  />
                ))}
                <Bar
                  dataKey="rata"
                  barSize={16}
                  radius={[0, 8, 8, 0]}
                  isAnimationActive={animate}
                  animationDuration={900}
                  animationEasing="ease-out"
                >
                  {data.map((datum) => (
                    <Cell
                      key={datum.nama}
                      fill={
                        datum.tuntas
                          ? "url(#analitikTuntas)"
                          : "url(#analitikRemedial)"
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            )}
          </ResponsiveContainer>
        )}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-2.5 w-2.5 rounded-sm bg-emerald-500/70"
            aria-hidden="true"
          />
          Rata-rata ≥ KKM
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-2.5 w-2.5 rounded-sm bg-rose-500/70"
            aria-hidden="true"
          />
          Rata-rata &lt; KKM
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-0 w-4 border-t border-dashed border-amber-500"
            aria-hidden="true"
          />
          Garis KKM tiap mapel
        </span>
      </div>
    </div>
  );
}
