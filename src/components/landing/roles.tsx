"use client";

import * as React from "react";
import { User, UserCheck, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { Reveal } from "@/components/ui/reveal";
import { Badge } from "@/components/ui/badge";
import { Spotlight } from "@/components/ui/spotlight";

interface RoleCardProps {
  title: string;
  role: string;
  description: string;
  icon: React.ElementType;
  benefits: string[];
  className?: string;
}

const ROLES: RoleCardProps[] = [
  {
    title: "Wali Santri",
    role: "wali_santri",
    description: "Pantau perkembangan anak Anda dengan nyaman dari ponsel.",
    icon: User,
    benefits: [
      "Lihat nilai dan rapor anak secara real-time",
      "Notifikasi early warning jika nilai di bawah KKM",
      "Cetak rapor PDF untuk berkas",
    ],
    className: "",
  },
  {
    title: "Ustadz",
    role: "ustadz",
    description: "Input nilai dan kelola kelas yang diampu dengan efisien.",
    icon: UserCheck,
    benefits: [
      "Input nilai per santri dan mata pelajaran",
      "Lihat daftar kelas yang diampu",
      "Export data nilai untuk laporan",
    ],
    className: "",
  },
  {
    title: "Super Admin",
    role: "super_admin",
    description: "Kelola seluruh data akademik dan plotting ustadz terpusat.",
    icon: ShieldCheck,
    benefits: [
      "Kelola kelas, mata pelajaran, dan santri",
      "Plotting ustadz ke kelas dan mata pelajaran",
      "Analitik & early warning seluruh pesantren",
    ],
    className: "",
  },
];

export function Roles() {
  return (
    <section id="peran" className="py-20 lg:py-24">
      <div className="max-w-7xl mx-auto px-4 lg:px-6">
        <Reveal>
          <div className="flex flex-col items-center gap-4 text-center mb-16">
            <h2 className="text-3xl font-bold tracking-tight">Peran dalam Portal</h2>
            <p className="text-muted-foreground max-w-md">
              Setiap peran memiliki akses yang sesuai untuk menjaga keamanan dan
              kenyamanan penggunanya.
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {ROLES.map((role, i) => (
            <Reveal key={role.title} delay={0.1 + i * 0.1}>
              <Spotlight className={cn("group relative", role.className)}>
                <div className="rounded-3xl p-8 bg-card border border-border text-foreground shadow-sm transition-[transform,box-shadow,border-color] duration-200 group-hover:-translate-y-0.5 group-hover:border-emerald-500/50 group-hover:shadow-lg group-hover:shadow-emerald-500/5 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-6 mx-auto">
                    <role.icon className={cn("h-7 w-7", "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 dark:bg-emerald-900/20")} />
                  </div>
                  <h3 className="text-xl font-bold text-center">{role.title}</h3>
                  <Badge variant="secondary" className="mx-auto mb-4 text-xs">
                    {role.role}
                  </Badge>
                  <p className="text-sm text-muted-foreground text-center mb-6">
                    {role.description}
                  </p>
                  <ul className="space-y-2">
                    {role.benefits.map((b, j) => (
                      <li key={j} className="flex items-start gap-2 text-sm text-muted-foreground">
                        <span className="mt-1 flex shrink-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
                        </span>
                        {b}
                      </li>
                    ))}
                  </ul>
                </div>
              </Spotlight>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
