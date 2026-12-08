"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { LogOut, PanelLeftClose, PanelLeftOpen } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import {
  TooltipProvider,
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";
import { NAV_CONFIG, ROLE_LABELS, Role } from "./nav-config";

interface SidebarProps {
  profile: {
    full_name?: string | null;
    email?: string | null;
    role?: string | null;
  } | null;
  onLogout: () => void;
  collapsed: boolean;
  setCollapsed: (v: boolean) => void;
}

const navTransition = { type: "spring" as const, damping: 26, stiffness: 180 };

export function Sidebar({
  profile,
  onLogout,
  collapsed,
  setCollapsed,
}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const reduceMotion = useReducedMotion();

  const role = (profile?.role as Role) || "santri";
  const navItems = NAV_CONFIG[role] || NAV_CONFIG.santri;
  const fullName = profile?.full_name || "-";
  const email = profile?.email || "-";

  // Preferensi collapse disimpan di localStorage (hanya di klien).
  const isCollapsed = collapsed;

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = localStorage.getItem("akademik:sidebar:collapsed") === "1";
    if (saved !== collapsed) setCollapsed(saved);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    localStorage.setItem(
      "akademik:sidebar:collapsed",
      isCollapsed ? "1" : "0"
    );
  }, [isCollapsed]);

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-border bg-card/95 backdrop-blur-xl transition-[width] duration-300 lg:flex",
        isCollapsed ? "w-20" : "w-72"
      )}
      aria-label="Navigasi utama"
    >
      <div className="flex-1 overflow-y-auto">
        <div className="flex flex-col gap-1">
          {/* Logo */}
          <div
            className={cn(
              "flex items-center gap-3 px-4 py-5",
              isCollapsed && "justify-center px-2"
            )}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 shadow-lg shadow-emerald-500/30">
              <span className="text-sm font-bold text-white">PA</span>
            </div>
            {!isCollapsed && (
              <div className="flex min-w-0 flex-col">
                <h2 className="truncate text-sm font-bold leading-tight gradient-text">
                  Portal Akademik
                </h2>
                <p className="truncate text-[10px] text-muted-foreground">
                  Sistem Monitoring Santri
                </p>
              </div>
            )}
          </div>

          {/* Nav */}
          <nav className="mt-2 px-2" aria-label="Menu peran">
            <ul className="space-y-1">
              {navItems.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <li key={item.href}>
                    <motion.button
                      whileHover={reduceMotion || isCollapsed ? undefined : { x: 4 }}
                      transition={navTransition}
                      onClick={() => router.push(item.href)}
                      aria-current={isActive ? "page" : undefined}
                      aria-label={item.label}
                      title={isCollapsed ? item.label : undefined}
                      className={cn(
                        "flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background",
                        isCollapsed && "justify-center px-2",
                        isActive
                          ? "border border-emerald-500/20 bg-gradient-to-r from-emerald-500/15 to-teal-500/15 text-emerald-700 shadow-sm shadow-emerald-500/10 dark:text-emerald-300"
                          : "text-foreground hover:bg-accent hover:text-accent-foreground"
                      )}
                    >
                      <span className="h-5 w-5 shrink-0" aria-hidden="true">
                        {item.icon}
                      </span>
                      {!isCollapsed && (
                        <span className="flex-1 text-left">{item.label}</span>
                      )}
                      {isActive && !isCollapsed && (
                        <span
                          className="ml-auto h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400"
                          aria-hidden="true"
                        />
                      )}
                    </motion.button>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </div>

      {/* Collapse */}
      <div className="px-2 py-2">
        <button
          type="button"
          onClick={() => setCollapsed(!isCollapsed)}
          className={cn(
            "flex min-h-11 w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            isCollapsed && "justify-center px-2"
          )}
          aria-label={isCollapsed ? "Buka sidebar" : "Tutup sidebar"}
          aria-pressed={isCollapsed}
        >
          {isCollapsed ? (
            <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
          ) : (
            <>
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              <span>Sembunyikan</span>
            </>
          )}
        </button>
      </div>

      {/* Footer profil */}
      <div className="border-t border-border p-3">
        <div
          className={cn(
            "flex items-center gap-3 rounded-xl px-2 py-2",
            isCollapsed && "justify-center px-0"
          )}
        >
          <Avatar
            fallback={fullName.charAt(0).toUpperCase()}
            className="h-8 w-8 border border-emerald-500/20 bg-gradient-to-br from-emerald-500/15 to-teal-500/15 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300"
            aria-label={`Avatar ${fullName}`}
          />
          {!isCollapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-foreground">
                {fullName}
              </p>
              <Badge variant="secondary" className="mt-0.5 text-[10px]">
                {ROLE_LABELS[role] || role}
              </Badge>
              <p className="mt-1 truncate text-[11px] text-muted-foreground">
                {email}
              </p>
            </div>
          )}
        </div>

        <div className={cn("mt-2", isCollapsed && "flex justify-center")}>
          {isCollapsed ? (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-11 w-11"
                    onClick={onLogout}
                    aria-label="Keluar dari sesi"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Keluar</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={onLogout}
              className="w-full"
              aria-label="Keluar dari sesi"
            >
              Keluar
            </Button>
          )}
        </div>
      </div>
    </aside>
  );
}
