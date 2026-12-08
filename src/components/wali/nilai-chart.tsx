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
import { CheckCircle2, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

export interface NilaiChartItem {
  nama_mapel: string;
  nilai_akhir: number;
  kkm: number;
}

interface ChartDatum {
  nama: string;
  pendek: string;
  nilai: number;
  kkm: number;
  tuntas: boolean;
}

interface ChartTooltipPayload {
  payload?: ChartDatum;
}

function truncate(value: string, max: number) {
  const clean = value.trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trimEnd()}…`;
}

/** Deteksi desktop agar label kategori bisa lebih panjang. */
function useIsDesktop() {
  const [isDesktop, setIsDesktop] = React.useState(false);

  React.useEffect(() => {
    const query = window.matchMedia("(min-width: 640px)");
    const update = () => setIsDesktop(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return isDesktop;
}

/** Baru animasikan bar setelah grafik benar-benar terlihat. */
function useInView<T extends HTMLElement>() {
  const ref = React.useRef<T>(null);
  const [inView, setInView] = React.useState(false);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { ref, inView };
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = React.useState(false);

  React.useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return reduced;
}

function ChartTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: ChartTooltipPayload[];
}) {
  const datum = payload?.[0]?.payload;
  if (!active || !datum) return null;

  return (
    <div className="pointer-events-none min-w-[10rem] max-w-[14rem] rounded-xl border border-border/70 bg-card/95 p-3 shadow-xl backdrop-blur-md">
      <p className="text-xs font-semibold leading-snug text-foreground">
        {datum.nama}
      </p>
      <p className="mt-1 font-mono text-2xl font-bold leading-none text-foreground">
        {datum.nilai}
      </p>
      <p className="mt-1 text-[11px] text-muted-foreground">
        KKM mata pelajaran {datum.kkm}
      </p>
      <span
        className={cn(
          "mt-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold",
          datum.tuntas
            ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
            : "bg-rose-500/12 text-rose-700 dark:text-rose-300"
        )}
      >
        {datum.tuntas ? (
          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
        ) : (
          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
        )}
        {datum.tuntas ? "Tuntas" : "Di bawah KKM"}
      </span>
    </div>
  );
}

/** KKM acuan garis referensi: nilai KKM yang paling banyak dipakai. */
function getKkmAcuan(items: NilaiChartItem[]) {
  if (items.length === 0) return 0;
  const counts = new Map<number, number>();
  for (const item of items) {
    counts.set(item.kkm, (counts.get(item.kkm) ?? 0) + 1);
  }
  let best = items[0].kkm;
  let bestCount = -1;
  for (const [kkm, count] of counts) {
    if (count > bestCount) {
      best = kkm;
      bestCount = count;
    }
  }
  return best;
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

/**
 * Label kategori dibuat satu baris dengan ellipsis supaya tidak pernah
 * terpotong jadi dua baris di layar sempit.
 */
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
      {truncate(String(payload?.value ?? ""), 14)}
    </text>
  );
}

const tooltipCursor = {
  fill: "hsl(var(--muted))",
  opacity: 0.35,
};

export function NilaiChart({ items }: { items: NilaiChartItem[] }) {
  const isDesktop = useIsDesktop();
  const reducedMotion = usePrefersReducedMotion();
  const { ref, inView } = useInView<HTMLDivElement>();
  const [ready, setReady] = React.useState(false);

  // Render setelah mount agar ResponsiveContainer mendapat ukuran nyata.
  React.useEffect(() => {
    setReady(true);
  }, []);

  const kkmAcuan = React.useMemo(() => getKkmAcuan(items), [items]);

  const data: ChartDatum[] = React.useMemo(
    () =>
      items.map((item) => ({
        nama: item.nama_mapel,
        pendek: truncate(item.nama_mapel, isDesktop ? 18 : 14),
        nilai: item.nilai_akhir,
        kkm: item.kkm,
        tuntas: item.nilai_akhir >= item.kkm,
      })),
    [items, isDesktop]
  );

  // Tunda render grafik sampai container terlihat: ResponsiveContainer
  // butuh ukuran nyata, dan bar jadi ikut beranimasi saat pertama muncul.
  const shouldRender = ready && (inView || reducedMotion);
  const animate = !reducedMotion;
  const summary = data
    .map((d) => `${d.nama}: ${d.nilai} (KKM ${d.kkm})`)
    .join("; ");

  return (
    <div
      ref={ref}
      className="h-[260px] w-full min-w-0 sm:h-[320px]"
      role="img"
      aria-label={`Grafik nilai per mata pelajaran. ${summary}`}
    >
      {shouldRender && (
        <ResponsiveContainer width="100%" height="100%">
          {isDesktop ? (
            <BarChart
              data={data}
              margin={{ top: 28, right: 52, bottom: 4, left: 0 }}
            >
              <defs>
                <linearGradient id="waliTuntas" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#34d399" />
                  <stop offset="100%" stopColor="#0f766e" />
                </linearGradient>
                <linearGradient id="waliRemedial" x1="0" y1="0" x2="0" y2="1">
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
                height={46}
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
                content={<ChartTooltip />}
                cursor={tooltipCursor}
                wrapperStyle={{ outline: "none" }}
              />
              <ReferenceLine
                y={kkmAcuan}
                stroke="#f59e0b"
                strokeDasharray="6 4"
                strokeWidth={1.5}
                label={{
                  value: `KKM ${kkmAcuan}`,
                  position: "right",
                  fill: "#d97706",
                  fontSize: 10,
                }}
              />
              <Bar
                dataKey="nilai"
                radius={[8, 8, 0, 0]}
                maxBarSize={46}
                isAnimationActive={animate}
                animationDuration={900}
                animationEasing="ease-out"
              >
                {data.map((datum) => (
                  <Cell
                    key={datum.nama}
                    fill={
                      datum.tuntas
                        ? "url(#waliTuntas)"
                        : "url(#waliRemedial)"
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          ) : (
            <BarChart
              data={data}
              layout="vertical"
              margin={{ top: 30, right: 34, bottom: 4, left: 0 }}
            >
              <defs>
                <linearGradient id="waliTuntas" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#0f766e" />
                  <stop offset="100%" stopColor="#34d399" />
                </linearGradient>
                <linearGradient id="waliRemedial" x1="0" y1="0" x2="1" y2="0">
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
                height={24}
              />
              <YAxis
                type="category"
                dataKey="pendek"
                width={98}
                interval={0}
                tickLine={false}
                axisLine={false}
                tick={<CategoryTick />}
              />
              <Tooltip
                content={<ChartTooltip />}
                cursor={tooltipCursor}
                wrapperStyle={{ outline: "none" }}
              />
              <ReferenceLine
                x={kkmAcuan}
                stroke="#f59e0b"
                strokeDasharray="6 4"
                strokeWidth={1.5}
                label={{
                  value: `KKM ${kkmAcuan}`,
                  position: "top",
                  fill: "#d97706",
                  fontSize: 10,
                }}
              />
              <Bar
                dataKey="nilai"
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
                        ? "url(#waliTuntas)"
                        : "url(#waliRemedial)"
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          )}
        </ResponsiveContainer>
      )}
    </div>
  );
}
