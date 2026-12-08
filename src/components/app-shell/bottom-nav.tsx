"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  Building2,
  ClipboardList,
  FileText,
  LayoutDashboard,
  LineChart,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";
import {
  MAIN_NAV_BY_ROLE,
  Role,
} from "@/components/app-shell/nav-config";

interface BottomNavProps {
  profile: { role?: string | null } | null;
}

const NAV_META: Record<string, { label: string; icon: LucideIcon }> = {
  "/admin": { label: "Dasbor", icon: LayoutDashboard },
  "/admin/kelas": { label: "Kelas", icon: Building2 },
  "/admin/mapel": { label: "Mapel", icon: BookOpen },
  "/admin/santri": { label: "Santri", icon: Users },
  "/admin/analytics": { label: "Analitik", icon: BarChart3 },
  "/ustadz": { label: "Dasbor", icon: LayoutDashboard },
  "/ustadz/kelas": { label: "Kelas", icon: Building2 },
  "/ustadz/gradebook": { label: "Nilai", icon: ClipboardList },
  "/santri": { label: "Dasbor", icon: LayoutDashboard },
  "/santri/grafik": { label: "Grafik", icon: LineChart },
  "/santri/profile": { label: "Profil", icon: User },
  "/wali": { label: "Dasbor", icon: LayoutDashboard },
  "/wali/rapor": { label: "Rapor", icon: FileText },
};

function isRouteActive(pathname: string, href: string) {
  if (pathname === href) return true;
  // Jangan anggap "/admin" aktif untuk semua subhalaman admin.
  if (href === "/admin" || href === "/ustadz" || href === "/santri" || href === "/wali") {
    return false;
  }
  return pathname.startsWith(`${href}/`);
}

export function BottomNav({ profile }: BottomNavProps) {
  const pathname = usePathname();
  const router = useRouter();

  const role = (profile?.role as Role) || "santri";
  const mainHrefs = MAIN_NAV_BY_ROLE[role] || MAIN_NAV_BY_ROLE.santri;

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-30 border-t border-border bg-background/90 backdrop-blur-md pb-[max(0.375rem,env(safe-area-inset-bottom))] pt-1.5 lg:hidden"
      aria-label="Navigasi cepat"
    >
      <div className="mx-auto flex max-w-lg items-stretch justify-around gap-1 px-2">
        {mainHrefs.map((href) => {
          const meta = NAV_META[href] ?? { label: "Menu", icon: LayoutDashboard };
          const Icon = meta.icon;
          const isActive = isRouteActive(pathname, href);

          return (
            <button
              key={href}
              type="button"
              onClick={() => router.push(href)}
              className={cn(
                "flex min-h-[52px] min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[11px] font-medium leading-none transition-colors motion-reduce:transition-none active:scale-[0.97] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background",
                isActive
                  ? "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
                  : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
              )}
              aria-label={meta.label}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="truncate">{meta.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
