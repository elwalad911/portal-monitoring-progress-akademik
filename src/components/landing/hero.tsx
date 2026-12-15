"use client";

import * as React from "react";
import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";

interface ParallaxBlobProps {
  className?: string;
}

export function ParallaxBlob({ className }: ParallaxBlobProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [mouse, setMouse] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const el = ref.current;
    if (!el) return;

    const handleMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      setMouse({
        x: (e.clientX - rect.left - rect.width / 2) / rect.width,
        y: (e.clientY - rect.top - rect.height / 2) / rect.height,
      });
    };

    let raf: number;
    const loop = () => {
      setPos((p) => ({
        x: p.x + (mouse.x - p.x) * 0.08,
        y: p.y + (mouse.y - p.y) * 0.08,
      }));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    window.addEventListener("mousemove", handleMove);
    return () => {
      window.removeEventListener("mousemove", handleMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  const reduce =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  return (
    <div
      ref={ref}
      className={cn("absolute inset-0 overflow-hidden pointer-events-none", className)}
    >
      {[1, 2, 3].map((i) => {
        const bg =
          i === 1
            ? "rgba(16, 185, 129, 0.25)"
            : i === 2
              ? "rgba(20, 184, 166, 0.25)"
              : "rgba(6, 182, 212, 0.2)";
        return (
          <div
            key={i}
            className={cn(
              "absolute rounded-full blur-[100px] opacity-40 transition-opacity duration-300",
              reduce ? "opacity-20" : "opacity-40"
            )}
            style={{
              left: `${50 + i * 15 + pos.x * 40}%`,
              top: `${40 + i * -10 + pos.y * 40}%`,
              width: "600px",
              height: "600px",
              background: bg,
            }}
          />
        );
      })}
    </div>
  );
}

export function DashboardMockup() {
  const ref = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const el = ref.current;
    if (!el) return;

    const reduce =
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const handleMove = (e: MouseEvent) => {
      if (reduce) return;
      const rect = el.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      setTilt({ x: x * 6, y: -y * 6 });
    };

    el.addEventListener("mousemove", handleMove);
    return () => el.removeEventListener("mousemove", handleMove);
  }, []);

  const reduce =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const mockupStyle: React.CSSProperties = {
    transform: `rotateX(${tilt.y}deg) rotateY(${tilt.x}deg)`,
  };

  return (
    <div ref={ref} className={cn("relative group", reduce ? "" : "perspective-1000")}>
      <div
        className={cn(
          "relative rounded-3xl p-1.5 bg-gradient-to-br from-emerald-500 to-teal-500",
          reduce ? "" : "transition-transform duration-150 ease-out"
        )}
        style={mockupStyle}
      >
        <div className="relative rounded-3xl bg-card border border-border shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-border/50">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-destructive" />
              <div className="w-2 h-2 rounded-full bg-warning" />
              <div className="w-2 h-2 rounded-full bg-success" />
            </div>
            <div className="text-xs font-mono text-muted-foreground">
              portal-akademik.id
            </div>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-3 gap-4 mb-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="rounded-xl bg-secondary p-4 animate-pulse" />
              ))}
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[4, 3, 5, 2, 4].map((h, i) => (
                <div
                  key={i}
                  className={cn(
                    "w-full rounded-t-sm transition-transform duration-300 group-hover:scale-110 motion-reduce:transition-none motion-reduce:group-hover:scale-100",
                    h % 2 === 0 ? "bg-emerald-500" : "bg-teal-400"
                  )}
                  style={{ height: `${h * 20}%` }}
                />
              ))}
              {[3, 5, 2, 4, 3].map((h, i) => (
                <div
                  key={i}
                  className={cn(
                    "w-full rounded-t-sm transition-transform duration-300 group-hover:scale-110 motion-reduce:transition-none motion-reduce:group-hover:scale-100",
                    h % 2 === 0 ? "bg-emerald-500" : "bg-teal-400"
                  )}
                  style={{ height: `${h * 20}%` }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Hero() {
  const reduce =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  return (
    <section className="relative min-h-[70vh] lg:min-h-[90vh] flex items-center justify-center overflow-hidden pt-16 pb-20 lg:pt-24 lg:pb-24">
      <div className="mesh-bg z-0">
        <div className="noise" />
        <ParallaxBlob />
      </div>

      <div className="relative z-10 w-full px-4 lg:px-6 max-w-7xl mx-auto">
        <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
          <div className="flex flex-col gap-6">
            <Reveal delay={0.1}>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/40 dark:bg-white/10 border border-white/30 backdrop-blur text-xs font-medium text-foreground shadow-sm">
                <span className="relative flex h-2 w-2">
                  <span className="animate-pulse absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-full w-full rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.6)]" />
                </span>
                Sistem sedang diawasi
              </div>
            </Reveal>

            <Reveal delay={0.2}>
              <h1 className="text-4xl lg:text-6xl font-bold leading-tight tracking-tight">
                Pantau perkembangan{" "}
                <span className="gradient-text">akademik santri</span>
              </h1>
            </Reveal>

            <Reveal delay={0.3}>
              <p className="text-lg lg:text-xl text-muted-foreground max-w-xl leading-relaxed">
                Portal monitoring progres akademik untuk pesantren. Pantau nilai,
                rapor, dan peringatan dini dari satu tempat, aman dan terintegrasi
                per peran.
              </p>
            </Reveal>

            <Reveal delay={0.4}>
              <div className="flex flex-col sm:flex-row gap-4">
                <Button variant="gradient" size="lg" asChild className="w-full sm:w-auto">
                  <a href="/login">
                    Masuk ke Portal{" "}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </a>
                </Button>
                <Button variant="outline" size="lg" className="w-full sm:w-auto">
                  Lihat Fitur
                </Button>
              </div>
            </Reveal>
          </div>

          <Reveal delay={0.1}>
            <div className="hidden lg:block">
              <DashboardMockup />
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
