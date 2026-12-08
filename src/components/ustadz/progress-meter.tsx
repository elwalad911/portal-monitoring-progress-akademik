import { cn } from "@/lib/utils";

type ProgressTone = "emerald" | "amber" | "rose";

const TONE_BAR: Record<ProgressTone, string> = {
  emerald: "bg-gradient-to-r from-emerald-500 to-teal-500",
  amber: "bg-gradient-to-r from-amber-500 to-orange-500",
  rose: "bg-gradient-to-r from-rose-500 to-rose-600",
};

export interface ProgressMeterProps {
  value: number;
  label?: string;
  note?: string;
  tone?: ProgressTone;
  className?: string;
}

export function ProgressMeter({
  value,
  label = "Nilai terisi",
  note,
  tone = "emerald",
  className,
}: ProgressMeterProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));

  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </p>
        <span className="font-mono text-xs font-semibold text-foreground">
          {clamped}%
        </span>
      </div>
      <div
        className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
      >
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-700 ease-out",
            TONE_BAR[tone]
          )}
          style={{ width: `${clamped}%` }}
        />
      </div>
      {note && (
        <p className="mt-1.5 text-[11px] leading-snug text-muted-foreground">
          {note}
        </p>
      )}
    </div>
  );
}
