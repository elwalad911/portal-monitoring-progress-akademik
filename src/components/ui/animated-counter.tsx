"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface AnimatedCounterProps {
  value: number;
  duration?: number;
  prefix?: string;
  suffix?: string;
  /** Jumlah digit di belakang koma (default 0). */
  decimals?: number;
  className?: string;
}

/**
 * Menghitung naik angka saat komponen masuk viewport.
 * Nilai awal dirender sama dengan nilai akhir agar aman saat hydration,
 * lalu animasi berjalan setelah komponen terlihat.
 * Respect prefers-reduced-motion (langsung tampil nilai akhir).
 */
export function AnimatedCounter({
  value,
  duration = 1.2,
  prefix = "",
  suffix = "",
  decimals = 0,
  className,
}: AnimatedCounterProps) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const [displayValue, setDisplayValue] = React.useState<number>(value);
  const animatedRef = React.useRef(false);

  const format = React.useCallback(
    (current: number) =>
      current.toLocaleString("id-ID", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      }),
    [decimals]
  );

  React.useEffect(() => {
    setDisplayValue(value);
    animatedRef.current = false;
  }, [value]);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const el = ref.current;
    if (!el) return;

    const prefersReduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReduce) {
      setDisplayValue(value);
      animatedRef.current = true;
      return;
    }

    let frame = 0;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || animatedRef.current) return;
        animatedRef.current = true;

        const target = value;
        const startTime = performance.now();

        const step = (now: number) => {
          const elapsed = now - startTime;
          const progress = Math.min(elapsed / (duration * 1000), 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          setDisplayValue(eased * target);
          if (progress < 1) {
            frame = requestAnimationFrame(step);
          } else {
            setDisplayValue(target);
          }
        };
        frame = requestAnimationFrame(step);
      },
      { threshold: 0.1 }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [value, duration]);

  return (
    <span ref={ref} className={cn("font-mono font-bold tabular-nums", className)}>
      {prefix}
      {format(displayValue)}
      {suffix}
    </span>
  );
}
