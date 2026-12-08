import type { LucideIcon } from "lucide-react";

import { AnimatedCounter } from "@/components/ui/animated-counter";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type Tone = "emerald" | "amber" | "rose" | "neutral";

interface ToneStyle {
  card: string;
  icon: string;
  value: string;
  dot: string;
  glow: string;
}

const TONES: Record<Tone, ToneStyle> = {
  emerald: {
    card: "hover:border-emerald-500/35",
    icon: "from-emerald-500 to-teal-500 shadow-emerald-500/25",
    value: "text-emerald-600 dark:text-emerald-300",
    dot: "bg-emerald-500",
    glow: "from-emerald-500/15 via-teal-500/10 to-cyan-500/10",
  },
  amber: {
    card: "hover:border-amber-500/35",
    icon: "from-amber-500 to-orange-500 shadow-amber-500/25",
    value: "text-amber-600 dark:text-amber-300",
    dot: "bg-amber-500",
    glow: "from-amber-500/15 via-orange-500/10 to-yellow-500/10",
  },
  rose: {
    card: "hover:border-rose-500/35",
    icon: "from-rose-500 to-pink-600 shadow-rose-500/25",
    value: "text-rose-600 dark:text-rose-300",
    dot: "bg-rose-500",
    glow: "from-rose-500/15 via-pink-500/10 to-red-500/10",
  },
  neutral: {
    card: "hover:border-emerald-500/25",
    icon: "from-slate-700 to-slate-900 shadow-slate-900/20 dark:from-slate-600 dark:to-slate-800",
    value: "text-foreground",
    dot: "bg-emerald-500",
    glow: "from-emerald-500/10 via-teal-500/10 to-sky-500/10",
  },
};

export interface RiskStatCardProps {
  label: string;
  value: number;
  note: string;
  icon: LucideIcon;
  tone?: Tone;
  suffix?: string;
  decimals?: number;
}

/** Kartu ringkasan risiko dengan warna semantik dan counter animasi. */
export function RiskStatCard({
  label,
  value,
  note,
  icon: Icon,
  tone = "neutral",
  suffix,
  decimals = 0,
}: RiskStatCardProps) {
  const style = TONES[tone];

  return (
    <Card
      className={cn(
        "group relative overflow-hidden border-border/70 bg-card/70 p-5 shadow-sm backdrop-blur transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:shadow-lg motion-reduce:transition-none motion-reduce:hover:translate-y-0",
        style.card
      )}
    >
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute -right-10 -top-12 h-28 w-28 rounded-full bg-gradient-to-br opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100",
          style.glow
        )}
      />
      <div className="relative flex items-start justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase leading-tight tracking-wider text-muted-foreground">
          {label}
        </p>
        <span
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md",
            style.icon
          )}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      </div>

      <AnimatedCounter
        value={value}
        suffix={suffix}
        decimals={decimals}
        className={cn("relative mt-3 block font-sans text-3xl", style.value)}
      />

      <p className="relative mt-3 flex items-center gap-1.5 text-[11px] leading-snug text-muted-foreground">
        <span
          className={cn("h-1.5 w-1.5 shrink-0 rounded-full", style.dot)}
          aria-hidden="true"
        />
        {note}
      </p>
    </Card>
  );
}
