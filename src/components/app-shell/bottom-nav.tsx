"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";

import { cn } from "@/lib/utils";
import { NAV_CONFIG, MAIN_NAV_BY_ROLE, Role } from "@/components/app-shell/nav-config";

interface BottomNavProps {
  profile: { role?: string | null } | null;
}

const ICON_BY_HREF: Record<string, React.ReactNode> = {
  "/admin": <span>🏠</span>,
  "/admin/kelas": <span>🏫</span>,
  "/admin/mapel": <span>📖</span>,
  "/admin/santri": <span>👥</span>,
  "/admin/analytics": <span>📊</span>,
  "/ustadz": <span>🏠</span>,
  "/ustadz/kelas": <span>🏫</span>,
  "/ustadz/gradebook": <span>📝</span>,
  "/santri": <span>🏠</span>,
  "/santri/grafik": <span>📈</span>,
  "/santri/profile": <span>👤</span>,
  "/wali": <span>🏠</span>,
  "/wali/rapor": <span>📄</span>,
};

export function BottomNav({ profile }: BottomNavProps) {
  const pathname = usePathname();
  const router = useRouter();

  const role = (profile?.role as Role) || "santri";
  const mainHrefs = MAIN_NAV_BY_ROLE[role] || MAIN_NAV_BY_ROLE.santri;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-30 bg-background/80 backdrop-blur-md border-t border-border px-4 pb-6 pt-2 lg:hidden">
      <div className="flex justify-around gap-1">
        {mainHrefs.map((href) => {
          const isActive = pathname === href;
          return (
            <button
              key={href}
              onClick={() => router.push(href)}
              className={cn(
                "flex flex-col items-center gap-1 px-3 py-2 rounded-xl transition-colors",
                isActive
                  ? "bg-gradient-to-b from-emerald-500/15 to-teal-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                  : "text-muted-foreground hover:text-foreground"
              )}
              aria-label="Navigasi cepat"
              aria-current={isActive ? "page" : undefined}
            >
              <span className="text-lg">{ICON_BY_HREF[href]}</span>
              <span className="text-[10px] font-medium leading-tight">
                {isActive ? getActiveLabel(href) : ""}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

function getActiveLabel(href: string): string {
  const map: Record<string, string> = {
    "/admin": "Dasbor",
    "/admin/kelas": "Kelas",
    "/admin/mapel": "Mapel",
    "/admin/santri": "Santri",
    "/admin/analytics": "Analitik",
    "/ustadz": "Dasbor",
    "/ustadz/kelas": "Kelas",
    "/ustadz/gradebook": "Nilai",
    "/santri": "Dasbor",
    "/santri/grafik": "Grafik",
    "/santri/profile": "Profil",
    "/wali": "Dasbor",
    "/wali/rapor": "Rapor",
  };
  return map[href] || "";
}
