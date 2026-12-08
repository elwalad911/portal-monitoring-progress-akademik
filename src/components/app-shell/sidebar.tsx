"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  motion,
  AnimatePresence,
  AnimateSharedLayout,
  LayoutGroup,
} from "framer-motion";
import { MoreHorizontal } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { NAV_CONFIG, BREADCRUMB_LABELS, ROLE_LABELS, Role } from "./nav-config";

interface SidebarProps {
  profile: { full_name?: string | null; email?: string | null; role?: string | null } | null;
  onLogout: () => void;
  collapsed: boolean;
  setCollapsed: (v: boolean) => void;
}

const COLLAPSED_WIDTH = "rem(72px)"; // placeholder, diganti dengan class
const COLLAPSED_CLASS = "w-20";
const EXPANDED_CLASS = "w-72";

const navTransition = { type: "spring" as const, damping: 26, stiffness: 180 };

export function Sidebar({ profile, onLogout, collapsed, setCollapsed }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const role = (profile?.role as Role) || "santri";
  const navItems = NAV_CONFIG[role] || NAV_CONFIG.santri;
  const fullName = profile?.full_name || "-";
  const email = profile?.email || "-";

  // initial collapsed dari localStorage (hanya client)
  const [isCollapsed, setIsCollapsed] = React.useState<boolean>(collapsed);

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("akademik:sidebar:collapsed");
      const initial = saved === "1";
      setIsCollapsed(initial);
    }
  }, []);

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("akademik:sidebar:collapsed", isCollapsed ? "1" : "0");
    }
  }, [isCollapsed]);

  const activeItem = navItems.find((i) => i.href === pathname);

  const handleLogout = () => {
    onLogout();
  };

  return (
    <aside className={cn(
      collapsed ? COLLAPSED_CLASS : EXPANDED_CLASS,
      "bg-card border-r border-border transition-all duration-300 flex flex-col"
    )}
    style={{ width: collapsed ? 72 : 288 }}
  >
      <div className="flex-1 overflow-y-auto">
        <AnimateSharedLayout>
          <div className="flex flex-col gap-1">
            {/* Logo / Header */}
            <div
              className={cn(
                "flex items-center gap-3 px-4 py-5 transition-opacity duration-300",
                collapsed ? "opacity-0 justify-center pointer-events-none" : "opacity-100"
              )}
            >
              <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/30">
                <span className="text-white font-bold text-sm">PA</span>
              </div>
              <div className="min-w-0 flex flex-col">
                <h2 className="text-sm font-bold gradient-text leading-tight truncate">
                  Portal Akademik
                </h2>
                <p className="text-[10px] text-muted-foreground truncate">
                  Sistem Monitoring Santri
                </p>
              </div>
            </div>

            {/* Nav */}
            <nav className="mt-2 px-2">
              <AnimatePresence mode="wait">
                <LayoutGroup>
                  <div className="space-y-1">
                    {navItems.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                      <motion.div
                        key={item.href}
                        layout
                        layoutId="nav-bg"
                        className="relative"
                        initial={false}
                      >
                        <motion.button
                          layout
                          layoutId={`nav-item-${item.href}`}
                          whileHover={{ x: collapsed ? 0 : 4 }}
                          transition={navTransition}
                          onClick={() => router.push(item.href)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") router.push(item.href);
                          }}
                          role="menuitem"
                          className={cn(
                            "w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
                            isActive
                              ? "bg-gradient-to-r from-emerald-500/15 to-teal-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 shadow-sm shadow-emerald-500/10"
                              : "text-foreground hover:bg-accent hover:text-accent-foreground dark:hover:bg-secondary dark:hover:text-accent-foreground"
                          )}
                          aria-label={item.label}
                          title={collapsed ? item.label : undefined}
                        >
                          <motion.span
                            whileHover={{ rotate: collapsed ? 0 : 6 }}
                            transition={navTransition}
                            className="w-5 h-5 shrink-0"
                          >
                            {item.icon}
                          </motion.span>
                          <span className={cn("flex-1", collapsed ? "hidden" : "block")}>
                            {item.label}
                          </span>
                          {isActive && !collapsed && (
                            <span className="ml-auto w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
                          )}
                        </motion.button>
                        {/* Tooltip saat collapsed */}
                        {collapsed && (
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span className="pointer-events-none" />
                              </TooltipTrigger>
                              <TooltipContent>{item.label}</TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        )}
                      </motion.div>
                    );
                  })}
                  </div>
                </LayoutGroup>
              </AnimatePresence>
            </nav>

            {/* Tombol collapse */}
            <div className="px-2 py-3">
              <motion.button
                whileHover={{ rotate: 180 }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
                onClick={() => setIsCollapsed((v) => !v)}
                className="w-full flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground dark:hover:bg-secondary dark:hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={isCollapsed ? "Buka sidebar" : "Tutup sidebar"}
              >
                <MoreHorizontal className="h-4 w-4" />
                <span className={cn(collapsed ? "block" : "hidden")}>Buka</span>
                <span className={cn(!collapsed ? "block" : "hidden")}>Tutup</span>
              </motion.button>
            </div>
          </div>
        </AnimateSharedLayout>
      </div>

      {/* Footer profil */}
      <div className="border-t border-border p-3">
        <div className="flex items-center gap-3 px-2 py-2">
          <Avatar
            fallback={fullName.charAt(0).toUpperCase()}
            className="h-8 w-8"
            aria-label={`Avatar ${fullName}`}
          />
          <div className={cn("min-w-0", collapsed ? "hidden" : "block")}>
            <p className="text-sm font-semibold text-foreground truncate">{fullName}</p>
            <Badge variant="secondary" className="text-[10px]">
              {ROLE_LABELS[role] || role}
            </Badge>
            {collapsed ? null : (
              <p className="text-xs text-muted-foreground truncate">{email}</p>
            )}
          </div>
          {collapsed && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="pointer-events-none" />
                </TooltipTrigger>
                <TooltipContent>
                  {fullName} ({ROLE_LABELS[role] || role})
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        </div>
        <div className={cn("mt-2", collapsed ? "hidden" : "block")}>
          <Button
            variant="outline"
            size="sm"
            onClick={handleLogout}
            className="w-full"
            aria-label="Keluar dari sesi"
          >
            Keluar
          </Button>
        </div>
        {collapsed && (
          <div className="mt-2 px-2">
            <Button
              variant="ghost"
              size="icon"
              className="w-8 h-8"
              onClick={handleLogout}
              aria-label="Keluar"
            >
              <span className="sr-only">Keluar</span>
              <span className="h-4 w-4">⚡</span>
            </Button>
          </div>
        )}
      </div>
    </aside>
  );
}
