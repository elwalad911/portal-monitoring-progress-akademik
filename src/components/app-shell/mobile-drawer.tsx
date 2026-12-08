"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { X, LogOut } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { NAV_CONFIG, ROLE_LABELS, Role } from "@/components/app-shell/nav-config";

interface MobileDrawerProps {
  open: boolean;
  setOpen: (v: boolean) => void;
  profile: { full_name?: string | null; email?: string | null; role?: string | null } | null;
  onLogout: () => void;
}

const drawerVariants = {
  hidden: { x: "-100%" },
  visible: { x: 0 },
  exit: { x: "-100%" },
};

export function MobileDrawer({
  open,
  setOpen,
  profile,
  onLogout,
}: MobileDrawerProps) {
  const pathname = usePathname();
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const panelRef = React.useRef<HTMLDivElement>(null);
  const previouslyFocused = React.useRef<HTMLElement | null>(null);

  const role = (profile?.role as Role) || "santri";
  const navItems = NAV_CONFIG[role] || NAV_CONFIG.santri;
  const fullName = profile?.full_name || "-";
  const email = profile?.email || "-";

  React.useEffect(() => {
    if (!open) return;

    previouslyFocused.current = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      panelRef.current
        ?.querySelector<HTMLElement>("button, a[href]")
        ?.focus({ preventScroll: true });
    }, 60);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        return;
      }

      if (event.key !== "Tab") return;
      const panel = panelRef.current;
      if (!panel) return;

      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>(
          "a[href], button:not([disabled]), [tabindex]:not([tabindex='-1'])"
        )
      ).filter((el) => el.offsetParent !== null);

      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (event.shiftKey && (active === first || active === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = overflow;
      previouslyFocused.current?.focus?.({ preventScroll: true });
    };
  }, [open, setOpen]);

  const transition = reduceMotion
    ? { duration: 0 }
    : { type: "spring" as const, stiffness: 300, damping: 30 };

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.18 }}
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          {/* Drawer */}
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label="Menu navigasi"
            initial="hidden"
            animate="visible"
            exit="exit"
            variants={drawerVariants}
            transition={transition}
            className="fixed left-0 top-0 z-50 flex h-full w-80 max-w-[86vw] flex-col border-r border-border bg-card shadow-2xl"
          >
            {/* Header drawer */}
            <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500">
                  <span className="text-xs font-bold text-white">PA</span>
                </div>
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-bold gradient-text">
                    Portal Akademik
                  </h2>
                  <p className="truncate text-[10px] text-muted-foreground">
                    Sistem Monitoring Santri
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                aria-label="Tutup menu"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Menu */}
            <nav className="flex-1 overflow-y-auto px-3 py-3" aria-label="Menu peran">
              <ul className="space-y-1">
                {navItems.map((item) => {
                  const isActive = pathname === item.href;
                  return (
                    <li key={item.href}>
                      <button
                        type="button"
                        onClick={() => {
                          router.push(item.href);
                          setOpen(false);
                        }}
                        aria-current={isActive ? "page" : undefined}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-card",
                          isActive
                            ? "border border-emerald-500/20 bg-gradient-to-r from-emerald-500/15 to-teal-500/15 text-emerald-700 dark:text-emerald-300"
                            : "text-foreground hover:bg-accent"
                        )}
                      >
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center" aria-hidden="true">
                          {item.icon}
                        </span>
                        <span className="flex-1 text-left">{item.label}</span>
                        {isActive && (
                          <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                            Aktif
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </nav>

            {/* Footer profil */}
            <div className="border-t border-border p-4">
              <div className="mb-4 flex items-center gap-3">
                <Avatar
                  fallback={fullName.charAt(0).toUpperCase()}
                  className="h-10 w-10 border border-emerald-500/20 bg-gradient-to-br from-emerald-500/15 to-teal-500/15 text-sm font-semibold text-emerald-700 dark:text-emerald-300"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {fullName}
                  </p>
                  <Badge variant="secondary" className="mt-0.5 text-[10px]">
                    {ROLE_LABELS[role] || role}
                  </Badge>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {email}
                  </p>
                </div>
              </div>
              <Button variant="destructive" onClick={onLogout} className="w-full">
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Keluar
              </Button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
