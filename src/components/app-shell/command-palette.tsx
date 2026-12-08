"use client";

import * as React from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
} from "cmdk";
import {
  Moon,
  Sun,
  LogOut,
  LayoutDashboard,
  Building2,
  BookOpen,
  UserCheck,
  BarChart3,
  Users,
  FileText,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { NAV_CONFIG, Role } from "@/components/app-shell/nav-config";

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  profile: { full_name?: string | null; email?: string | null; role?: string | null } | null;
  onLogout: () => void;
  onThemeChange: (theme: string) => void;
}

export function CommandPalette({
  open,
  onClose,
  profile,
  onLogout,
  onThemeChange,
}: CommandPaletteProps) {
  const router = useRouter();
  const pathname = usePathname();
  const role = (profile?.role as Role) || "santri";
  const navItems = NAV_CONFIG[role] || NAV_CONFIG.santri;

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-label="Pencarian cepat"
    >
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-lg mx-4">
        <Command>
          <Command.Group heading="Navigasi">
            <CommandEmpty>
              <div className="px-4 py-6 text-center">
                <p className="text-sm font-medium text-foreground">Tidak ditemukan</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Coba kata kunci lain
                </p>
              </div>
            </CommandEmpty>
            {navItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <CommandItem
                  key={item.href}
                  onSelect={() => {
                    router.push(item.href);
                    onClose();
                  }}
                >
                  <div className="flex items-center gap-3 w-full">
                    <span className="w-7 h-7 flex items-center justify-center rounded bg-primary/10 text-primary">
                      {item.icon}
                    </span>
                    <div className="flex flex-col w-full">
                      <span className="font-medium">{item.label}</span>
                      <span className="text-xs text-muted-foreground">
                        {item.href}
                      </span>
                    </div>
                    {isActive && (
                      <span className="ml-auto text-xs text-muted-foreground">
                        Aktif
                      </span>
                    )}
                  </div>
                </CommandItem>
              );
            })}
          </Command.Group>

          <Command.Group heading="Tema & Sesi">
            <CommandItem
              onSelect={() => {
                onThemeChange("light");
                onClose();
              }}
            >
              <Sun className="mr-2 h-4 w-4" />
              Mode terang
            </CommandItem>
            <CommandItem
              onSelect={() => {
                onThemeChange("dark");
                onClose();
              }}
            >
              <Moon className="mr-2 h-4 w-4" />
              Mode gelap
            </CommandItem>
            <CommandItem
              onSelect={() => {
                onLogout();
                onClose();
              }}
            >
              <LogOut className="mr-2 h-4 w-4" />
              Keluar
            </CommandItem>
          </Command.Group>
        </Command>
      </div>
    </div>
  );
}
