"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface AnimatedCounterProps {
  value: number;
  duration?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}

/**
 * Menghitung naik angka saat komponen masuk viewport.
 * Respect prefers-reduced-motion (langsung tampil nilai akhir).
 */
export function AnimatedCounter({
  value,
  duration = 1.2,
  prefix = "",
  suffix = "",
  className,
}: AnimatedCounterProps) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const [displayValue, setDisplayValue] = React.useState<number>(0);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const el = ref.current;
    if (!el) return;

    const prefersReduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReduce) {
      setDisplayValue(value);
      setMounted(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || mounted) return;
        let start = 0;
        const target = value;
        const startTime = performance.now();

        const step = (now: number) => {
          const elapsed = now - startTime;
          const progress = Math.min(elapsed / (duration * 1000), 1);
          const current = Math.round(progress * target);
          setDisplayValue(current);
          if (progress < 1) {
            requestAnimationFrame(step);
          } else {
            setMounted(true);
          }
        };
        requestAnimationFrame(step);
      },
      { threshold: 0.1 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [value, duration, mounted]);

  const renderedValue = mounted ? displayValue : 0;

  return (
    <span
      ref={ref}
      className={cn("font-mono font-bold tabular-nums", className)}
      aria-live="polite"
    >
      {prefix}{renderedValue}{suffix}
    </span>
  );
}
