"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { LogIn, BookOpen, FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import { Reveal } from "@/components/ui/reveal";

const STEPS = [
  {
    number: "01",
    title: "Masuk ke Portal",
    description: "Login dengan akun yang diberikan admin pesantren.",
    icon: LogIn,
  },
  {
    number: "02",
    title: "Pantau Nilai & Rapor",
    description: "Lihat nilai per mata pelajaran dan capaian KKM anak Anda.",
    icon: BookOpen,
  },
  {
    number: "03",
    title: "Cetak Rapor PDF",
    description: "Unduh rapor dalam format PDF untuk berkas akademik.",
    icon: FileText,
  },
];

export function HowItWorks() {
  const reduceMotion = useReducedMotion();

  return (
    <section id="cara-kerja" className="py-20 lg:py-24 bg-muted/30">
      <div className="max-w-7xl mx-auto px-4 lg:px-6">
        <Reveal>
          <div className="flex flex-col items-center gap-4 text-center mb-16">
            <h2 className="text-3xl font-bold tracking-tight">Cara Kerja</h2>
            <p className="text-muted-foreground max-w-md">
              Tiga langkah sederhana untuk memantau akademik santri.
            </p>
          </div>
        </Reveal>

        <div className="relative">
          {/* Garis penghubung */}
          <svg
            className="absolute left-1/2 top-0 -translate-x-1/2 h-full w-px hidden md:block"
            xmlns="http://www.w3.org/2000/svg"
          >
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="100%"
              stroke="border"
              strokeWidth="1"
              strokeDasharray="200"
              strokeDashoffset="200"
              className={cn(
                "transition-colors duration-300 motion-reduce:transition-none",
                reduceMotion ? "stroke-dashoffset:0" : "stroke-dashoffset:200 animate-[draw_2s_ease-out_forwards]"
              )}
            />
            <style>{`
              @keyframes draw {
                to { stroke-dashoffset: 0; }
              }
            `}</style>
          </svg>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {STEPS.map((step, i) => (
              <div key={step.number} className="relative">
                <Reveal delay={0.1 + i * 0.1}>
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{
                      opacity: 1,
                      y: 0,
                      transition: { duration: 0.6, delay: i * 0.1 },
                    }}
                    className="flex flex-col items-center gap-4"
                  >
                    {/* Nomor lingkaran */}
                    <div className="relative z-10 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/40">
                      <span className="text-lg font-bold">{step.number}</span>
                    </div>
                    {/* Ikon */}
                    <div className="mt-4 w-12 h-12 rounded-2xl flex items-center justify-center bg-emerald-500/10 dark:bg-emerald-900/20">
                      <step.icon className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <h3 className="text-lg font-bold text-center">{step.title}</h3>
                    <p className="text-sm text-muted-foreground text-center max-w-xs">
                      {step.description}
                    </p>
                  </motion.div>
                </Reveal>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
