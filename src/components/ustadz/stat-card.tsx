import type { LucideIcon } from "lucide-react";

import { AnimatedCounter } from "@/components/ui/animated-counter";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export interface UstadzStatCardProps {
  label: string;
  value: number;
  note: string;
  icon: LucideIcon;
  /** Kelas gradient Tailwind, contoh: "from-emerald-500 to-teal-500". */
  accent: string;
  suffix?: string;
  decimals?: number;
}

export function UstadzStatCard({
  label,
  value,
  note,
  icon: Icon,
  accent,
  suffix,
  decimals = 0,
}: UstadzStatCardProps) {
  return (
    <Card className="group relative overflow-hidden border-border/70 bg-card/70 p-5 shadow-sm backdrop-blur transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-emerald-500/30 hover:shadow-lg hover:shadow-emerald-500/5 motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-12 h-28 w-28 rounded-full bg-gradient-to-br from-emerald-500/15 to-teal-500/15 opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100"
      />
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase leading-tight tracking-wider text-muted-foreground">
          {label}
        </p>
        <span
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md shadow-emerald-500/20",
            accent
          )}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      </div>
      <AnimatedCounter
        value={value}
        suffix={suffix}
        decimals={decimals}
        className="mt-3 block font-sans text-3xl text-foreground"
      />
      <p className="mt-3 flex items-center gap-1.5 text-[11px] leading-snug text-muted-foreground">
        <span
          className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500"
          aria-hidden="true"
        />
        {note}
      </p>
    </Card>
  );
}
