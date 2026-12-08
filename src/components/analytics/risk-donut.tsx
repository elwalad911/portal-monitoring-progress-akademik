"use client";

import * as React from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

import { AnimatedCounter } from "@/components/ui/animated-counter";
import { cn } from "@/lib/utils";
import { useChartReady } from "@/components/analytics/chart-utils";

export interface RiskDonutProps {
  aman: number;
  perhatian: number;
  berisiko: number;
}

interface Segment {
  key: string;
  label: string;
  color: string;
  dot: string;
  text: string;
  value: number;
  persen: number;
  total: number;
}

const SEGMENT_STYLE = [
  {
    key: "aman",
    label: "Aman",
    color: "#10b981",
    dot: "bg-emerald-500",
    text: "text-emerald-600 dark:text-emerald-300",
  },
  {
    key: "perhatian",
    label: "Perlu perhatian",
    color: "#f59e0b",
    dot: "bg-amber-500",
    text: "text-amber-600 dark:text-amber-300",
  },
  {
    key: "berisiko",
    label: "Berisiko",
    color: "#f43f5e",
    dot: "bg-rose-500",
    text: "text-rose-600 dark:text-rose-300",
  },
] as const;

function DonutTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload?: Segment }>;
}) {
  const datum = payload?.[0]?.payload;
  if (!active || !datum) return null;

  return (
    <div className="pointer-events-none min-w-[9.5rem] rounded-xl border border-border/70 bg-card/95 p-3 shadow-xl backdrop-blur-md">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
        <span
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: datum.color }}
          aria-hidden="true"
        />
        {datum.label}
      </p>
      <p className="mt-1 font-mono text-2xl font-bold leading-none text-foreground">
        {datum.value}
      </p>
      <p className="mt-1 text-[11px] text-muted-foreground">
        {datum.persen}% dari {datum.total} santri
      </p>
    </div>
  );
}

/**
 * Donut distribusi risiko. Jumlah tiap segmen berasal dari klasifikasi
 * nilai di bawah KKM yang sudah dipakai halaman analitik.
 */
export function RiskDonut({ aman, perhatian, berisiko }: RiskDonutProps) {
  const { ref, shouldRender, animate } = useChartReady<HTMLDivElement>();

  const total = aman + perhatian + berisiko;
  const counts: Record<string, number> = { aman, perhatian, berisiko };

  const data: Segment[] = React.useMemo(
    () =>
      SEGMENT_STYLE.map((segment) => {
        const value = counts[segment.key] ?? 0;
        return {
          ...segment,
          value,
          total,
          persen: total > 0 ? Math.round((value / total) * 100) : 0,
        };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [aman, perhatian, berisiko]
  );

  // Sembunyikan irisan kosong agar ring 100% tidak tampak bercelah.
  const pieData = data.filter((segment) => segment.value > 0);

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
      <div
        ref={ref}
        role="img"
        aria-label={`Distribusi risiko: ${aman} aman, ${perhatian} perlu perhatian, ${berisiko} berisiko dari ${total} santri.`}
        className="relative h-[188px] w-[188px] shrink-0"
      >
        {shouldRender && (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={pieData}
                dataKey="value"
                nameKey="label"
                innerRadius="66%"
                outerRadius="94%"
                paddingAngle={pieData.length > 1 ? 3 : 0}
                cornerRadius={6}
                startAngle={90}
                endAngle={-270}
                stroke="none"
                isAnimationActive={animate}
                animationDuration={900}
                animationEasing="ease-out"
              >
                {pieData.map((datum) => (
                  <Cell key={datum.key} fill={datum.color} />
                ))}
              </Pie>
              <Tooltip
                content={<DonutTooltip />}
                wrapperStyle={{ outline: "none" }}
              />
            </PieChart>
          </ResponsiveContainer>
        )}

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <AnimatedCounter
            value={total}
            className="font-sans text-3xl text-foreground"
          />
          <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            santri dinilai
          </span>
        </div>
      </div>

      <ul className="w-full min-w-0 space-y-2">
        {data.map((datum) => (
          <li
            key={datum.key}
            className="flex items-center justify-between gap-3 rounded-xl border border-border/60 bg-background/40 px-3 py-2"
          >
            <span className="flex min-w-0 items-center gap-2">
              <span
                className={cn("h-2 w-2 shrink-0 rounded-full", datum.dot)}
                aria-hidden="true"
              />
              <span className="truncate text-xs font-medium text-foreground">
                {datum.label}
              </span>
            </span>
            <span className="flex shrink-0 items-baseline gap-1.5">
              <span
                className={cn(
                  "font-mono text-sm font-bold tabular-nums",
                  datum.text
                )}
              >
                {datum.value}
              </span>
              <span className="w-8 text-right font-mono text-[10px] text-muted-foreground">
                {datum.persen}%
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
