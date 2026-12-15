"use client";

import * as React from "react";
import {
  FileText,
  AlertTriangle,
  UserCheck,
  Printer,
  ShieldCheck,
  Smartphone,
  type LucideProps,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Reveal } from "@/components/ui/reveal";
import { Spotlight } from "@/components/ui/spotlight";

interface FeatureCardProps {
  title: string;
  description: string;
  icon: React.ElementType;
  variant: "emerald" | "teal" | "rose";
  className?: string;
}

const ICON_COLORS: Record<string, string> = {
  emerald: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 dark:bg-emerald-900/20",
  teal: "text-teal-500 dark:text-teal-400 bg-teal-500/10 dark:bg-teal-900/20",
  rose: "text-rose-600 dark:text-rose-400 bg-rose-500/10 dark:bg-rose-900/20",
};

export function FeatureCard({
  title,
  description,
  icon: Icon,
  variant,
  className,
}: FeatureCardProps) {
  return (
    <Spotlight className={cn("group relative", className)}>
      <div className="rounded-3xl p-6 bg-card border border-border text-foreground shadow-sm transition-[transform,box-shadow,border-color] duration-200 group-hover:-translate-y-0.5 group-hover:border-emerald-500/50 group-hover:shadow-lg group-hover:shadow-emerald-500/5 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0">
        <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4">
          <Icon className={cn("h-6 w-6", ICON_COLORS[variant])} />
        </div>
        <h3 className="text-lg font-bold">{title}</h3>
        <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
          {description}
        </p>
      </div>
    </Spotlight>
  );
}

const FEATURES: FeatureCardProps[] = [
  {
    title: "Rapor & Nilai Real-Time",
    description:
      "Lihat nilai akhir per mata pelajaran dan capaian KKM langsung dari portal, kapan saja.",
    icon: FileText,
    variant: "emerald",
  },
  {
    title: "Early Warning Santri Berisiko",
    description:
      "Peringatan dini bagi santri yang nilai di bawah KKM untuk mendapatkan bimbingan segera.",
    icon: AlertTriangle,
    variant: "rose",
  },
  {
    title: "Plotting Ustadz & Kelas",
    description:
    "Atur pengampu mata pelajaran dan kelas yang diampu oleh setiap ustadz dengan cepat.",
    icon: UserCheck,
    variant: "teal",
  },
  {
    title: "Cetak Rapor PDF",
    description:
      "Unduh dan cetak rapor dalam format PDF yang siap digunakan untuk berkas akademik.",
    icon: Printer,
    variant: "emerald",
  },
  {
    title: "Keamanan Data Per Peran",
    description:
      "Akses data dibatasi sesuai peran (super_admin, ustadz, wali_santri) dengan RBAC dan RLS.",
    icon: ShieldCheck,
    variant: "teal",
  },
  {
    title: "Akses Dari HP",
    description:
      "Akses portal dari ponsel dengan tampilan yang responsif dan nyaman di layar kecil.",
    icon: Smartphone,
    variant: "rose",
  },
];

export function Features() {
  return (
    <section id="fitur" className="py-20 lg:py-24 bg-background">
      <div className="max-w-7xl mx-auto px-4 lg:px-6">
        <Reveal>
          <div className="flex flex-col items-center gap-4 text-center mb-16">
            <h2 className="text-3xl font-bold tracking-tight">Fitur Unggulan</h2>
            <p className="text-muted-foreground max-w-md">
              Semua yang diperlukan untuk memantau progres akademik santri.
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {/* Baris 1: 2 besar + 1 kecil */}
          <Reveal delay={0.1}>
            <FeatureCard {...FEATURES[0]} className="md:col-span-2 lg:col-span-2" />
          </Reveal>
          <Reveal delay={0.2}>
            <FeatureCard {...FEATURES[1]} className="md:col-span-2 lg:col-span-2" />
          </Reveal>
          {/* Baris 2: 2 kecil di tengah */}
          <Reveal delay={0.3}>
            <FeatureCard {...FEATURES[2]} />
          </Reveal>
          <Reveal delay={0.4}>
            <FeatureCard {...FEATURES[3]} />
          </Reveal>
          {/* Baris 3: 2 kecil */}
          <Reveal delay={0.5}>
            <FeatureCard {...FEATURES[4]} />
          </Reveal>
          <Reveal delay={0.6}>
            <FeatureCard {...FEATURES[5]} />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
