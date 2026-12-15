"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Calendar, ChevronRight, Menu, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { BREADCRUMB_LABELS } from "@/components/app-shell/nav-config";

interface TopbarProps {
  activeSemester: string;
  profile: { full_name?: string | null; email?: string | null; role?: string | null } | null;
  onNotificationOpen: () => void;
  onProfileMenuOpen: () => void;
  onMenuOpen: () => void;
  onCommandOpen: () => void;
}

const breadcrumbParts = (
  pathname: string
): Array<{ label: string; href?: string }> => {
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
  const crumbs = breadcrumbParts(pathname);

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-background/80 backdrop-blur-md supports-[backdrop-filter]:bg-background/65">
      <div className="flex h-14 items-center justify-between gap-3 px-4 lg:px-6">
        {/* Kiri: toggle sidebar (mobile) + breadcrumb */}
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onMenuOpen}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:hidden"
            aria-label="Buka menu navigasi"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <nav aria-label="Breadcrumb" className="hidden min-w-0 lg:block">
            <ol className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
              {crumbs.map((crumb, i) => (
                <li key={`${crumb.label}-${i}`} className="flex items-center gap-1">
                  {i > 0 && (
                    <ChevronRight
                      className="h-3 w-3 shrink-0 text-muted-foreground/60"
                      aria-hidden="true"
                    />
                  )}
                  {crumb.href ? (
                    <Link
                      href={crumb.href}
                      className="rounded px-0.5 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="font-medium text-foreground" aria-current="page">
                      {crumb.label}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        </div>

        {/* Tengah: command palette */}
        <div className="hidden lg:flex lg:max-w-md lg:flex-1 lg:px-4">
          <Button
            variant="outline"
            onClick={onCommandOpen}
            className="w-full justify-start gap-2 text-left font-normal text-muted-foreground"
            aria-label="Buka pencarian cepat (Ctrl+K)"
          >
            <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">Cari halaman atau aksi…</span>
            <kbd
              className="ml-auto hidden shrink-0 rounded-md border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground xl:inline-flex"
              aria-hidden="true"
            >
              Ctrl K
            </kbd>
          </Button>
        </div>

        {/* Kanan: notifikasi, tema, semester, profil */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onCommandOpen}
            className="flex h-11 w-11 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:hidden"
            aria-label="Buka pencarian cepat"
          >
            <Search className="h-5 w-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onNotificationOpen}
            className="relative flex h-11 w-11 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            aria-label="Lihat notifikasi"
          >
            <Bell className="h-5 w-5" aria-hidden="true" />
            <span
              aria-hidden="true"
              className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-destructive ring-2 ring-background"
            />
          </button>

          <ThemeToggle className="hidden sm:block" />

          <div className="hidden items-center gap-2 rounded-xl border border-border/60 bg-accent/40 px-2.5 py-1.5 text-xs font-medium text-muted-foreground xl:flex">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="whitespace-nowrap">{activeSemester}</span>
          </div>

          <button
            type="button"
            onClick={onProfileMenuOpen}
            className="flex h-11 items-center gap-2 rounded-xl px-1.5 transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:px-2"
            aria-label="Buka menu profil"
          >
            <span className="hidden max-w-[9rem] truncate text-xs font-medium text-muted-foreground sm:block">
              {profile?.full_name || "Pengguna"}
            </span>
            <Avatar
              fallback={(profile?.full_name || "U").charAt(0).toUpperCase()}
              className="h-8 w-8 border border-emerald-500/20 bg-gradient-to-br from-emerald-500/15 to-teal-500/15 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300"
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
    </header>
  );
}
