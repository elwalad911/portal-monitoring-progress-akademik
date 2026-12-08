"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { X, LogOut, type LucideProps } from "lucide-react";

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

  const role = (profile?.role as Role) || "santri";
  const navItems = NAV_CONFIG[role] || NAV_CONFIG.santri;
  const fullName = profile?.full_name || "-";
  const email = profile?.email || "-";

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Overlay */}
          <motion.div
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
            onClick={() => setOpen(false)}
            transition={{ duration: 0.2 }}
          />
          {/* Drawer */}
          <motion.div
            initial="hidden"
            animate="visible"
            exit="exit"
            variants={drawerVariants}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="fixed left-0 top-0 h-full z-50 w-80 max-w-[86vw] bg-card border-r border-border shadow-2xl flex flex-col"
          >
            {/* Header drawer */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center">
                  <span className="text-white font-bold text-xs">PA</span>
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold gradient-text">Portal Akademik</h3>
                  <p className="text-[10px] text-muted-foreground">Sistem Monitoring Santri</p>
                </div>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="p-1 text-muted-foreground hover:text-foreground rounded-lg"
                aria-label="Tutup menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Menu */}
            <nav className="flex-1 px-3 py-3 overflow-y-auto">
              <div className="space-y-1">
                {navItems.map((item) => {
                  const isActive = pathname === item.href;
                  return (
                    <button
                      key={item.href}
                      onClick={() => {
                        router.push(item.href);
                        setOpen(false);
                      }}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                        isActive
                          ? "bg-gradient-to-r from-emerald-500/15 to-teal-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20"
                          : "text-foreground hover:bg-accent"
                      )}
                      role="menuitem"
                    >
                      <span className="w-7 h-7 flex items-center justify-center">{item.icon}</span>
                      <span>{item.label}</span>
                      {isActive && <span className="ml-auto text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">Aktif</span>}
                    </button>
                  );
                })}
              </div>
            </nav>

            {/* Footer profil */}
            <div className="border-t border-border p-4">
              <div className="flex items-center gap-3 mb-4">
                <Avatar
                  fallback={fullName.charAt(0).toUpperCase()}
                  className="h-10 w-10"
                  aria-label={`Avatar ${fullName}`}
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">{fullName}</p>
                  <Badge variant="secondary" className="text-[10px]">
                    {ROLE_LABELS[role] || role}
                  </Badge>
                  <p className="text-xs text-muted-foreground truncate">{email}</p>
                </div>
              </div>
              <Button variant="destructive" onClick={onLogout} className="w-full">
                <LogOut className="h-4 w-4 mr-2" />
                Keluar
              </Button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
