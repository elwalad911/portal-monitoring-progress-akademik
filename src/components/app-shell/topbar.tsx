"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { Bell, Search, Calendar, type LucideProps } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { BREADCRUMB_LABELS, Role } from "@/components/app-shell/nav-config";

interface TopbarProps {
  activeSemester: string;
  profile: { full_name?: string | null; email?: string | null; role?: string | null } | null;
  onNotificationOpen: () => void;
  onProfileMenuOpen: () => void;
  onMenuOpen: () => void;
  onCommandOpen: () => void;
}

const breadcrumbParts = (pathname: string): Array<{ label: string; href?: string }> => {
  const segments = pathname.split("/").filter(Boolean);
  const parts: Array<{ label: string; href?: string }> = [];
  let acc = "";
  for (const seg of segments) {
    acc = `${acc}/${seg}`;
    const label = BREADCRUMB_LABELS[acc] || seg;
    parts.push({ label, href: acc === pathname ? undefined : acc });
  }
  if (parts.length === 0) parts.push({ label: "Beranda", href: "/" });
  return parts;
};

export function Topbar({
  activeSemester,
  profile,
  onNotificationOpen,
  onProfileMenuOpen,
  onMenuOpen,
  onCommandOpen,
}: TopbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const crumbs = breadcrumbParts(pathname);
  const role = (profile?.role as Role) || "santri";

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-background/70 backdrop-blur-md supports-[backdrop-filter]:bg-background/60 transition-all duration-300">
      <div className="flex h-14 items-center justify-between px-4 lg:px-6 gap-3">
        {/* Kiri: toggle sidebar (mobile) + breadcrumb */}
        <div className="flex items-center gap-3">
          <button
            onClick={onMenuOpen}
            className="lg:hidden flex h-11 w-11 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Buka menu navigasi"
          >
            <span className="sr-only">Buka menu navigasi</span>
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="4" y1="12" x2="20" y2="12" />
              <line x1="4" y1="6" x2="20" y2="6" />
              <line x1="4" y1="18" x2="20" y2="18" />
            </svg>
          </button>
          <div className="hidden lg:flex items-center gap-1">
            <ol className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
              {crumbs.map((crumb, i) => (
                <li key={crumb.label} className="flex items-center gap-1">
                  {i > 0 && (
                    <span className="text-slate-400">›</span>
                  )}
                  {crumb.href ? (
                    <a
                      href={crumb.href}
                      onClick={(e) => {
                        e.preventDefault();
                        router.push(crumb.href as string);
                      }}
                      className="hover:text-foreground transition-colors"
                    >
                      {crumb.label}
                    </a>
                  ) : (
                    <span className="text-foreground font-medium">{crumb.label}</span>
                  )}
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* Tengah: command palette */}
        <div className="hidden lg:flex-1 lg:max-w-md lg:px-4">
          <Button
            variant="outline"
            size="sm"
            onClick={onCommandOpen}
            className="w-full px-3 text-left gap-2"
            aria-label="Buka pencarian cepat"
          >
            <Search className="h-4 w-4 text-muted-foreground" />
            <span>Cari halaman atau aksi…</span>
          </Button>
        </div>

        {/* Kanan: notifikasi, tema, semester, profil */}
        <div className="flex items-center gap-2">
          {/* Notifikasi */}
          <div className="relative">
            <button
              onClick={onNotificationOpen}
              className="relative p-2 text-foreground hover:bg-accent rounded-lg transition-colors"
              aria-label="Notifikasi"
            >
              <Bell className="h-5 w-5" />
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-destructive border border-background border-2" />
            </button>
          </div>

          {/* Theme */}
          <ThemeToggle className="hidden sm:block" />

          {/* Semester chip */}
          <div className="hidden sm:flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-accent/50 border border-border/60 text-xs font-medium text-muted-foreground">
            <Calendar className="h-3 w-3" />
            <span>{activeSemester}</span>
          </div>

          {/* Profil menu */}
          <div className="relative">
            <button
              onClick={onProfileMenuOpen}
              className="flex items-center gap-2 px-2 py-1 rounded-xl hover:bg-accent transition-colors"
              aria-label="Menu profil"
            >
              <span className="hidden sm:block text-xs text-muted-foreground">
                {profile?.full_name || "Pengguna"}
              </span>
              <Avatar
                fallback={(profile?.full_name || "U").charAt(0).toUpperCase()}
                className="h-8 w-8"
                aria-label={`Avatar ${profile?.full_name}`}
              />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
