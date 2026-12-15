"use client";

import * as React from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "cmdk";
import {
  Moon,
  Sun,
  LogOut,
  Search,
  type LucideProps,
} from "lucide-react";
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
  const panelRef = React.useRef<HTMLDivElement>(null);
  const onCloseRef = React.useRef(onClose);
  const role = (profile?.role as Role) || "santri";
  const navItems = NAV_CONFIG[role] || NAV_CONFIG.santri;

  React.useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  React.useEffect(() => {
    if (!open) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const focusTimer = window.setTimeout(() => {
      panelRef.current
        ?.querySelector<HTMLInputElement>("[cmdk-input]")
        ?.focus({ preventScroll: true });
    }, 30);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      // cmdk dinavigasi dengan panah; Tab tidak boleh keluar dari dialog.
      if (event.key !== "Tab") return;
      const panel = panelRef.current;
      if (!panel) return;

      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>(
          "input, button, a[href], [tabindex]:not([tabindex='-1'])"
        )
      ).filter((el) => el.offsetParent !== null);

      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (event.shiftKey && (active === first || !panel.contains(active))) {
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
      previouslyFocused?.focus?.({ preventScroll: true });
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center p-4 pt-[12vh] sm:pt-[16vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Pencarian cepat"
    >
      <div
        className="absolute inset-0 animate-overlay-in bg-black/50 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        ref={panelRef}
        className="relative w-full max-w-lg animate-modal-in overflow-hidden rounded-2xl border border-border/70 bg-popover text-popover-foreground shadow-2xl"
      >
        <Command
          loop
          className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wide [&_[cmdk-group-heading]]:text-muted-foreground"
        >
          <div className="flex items-center gap-2 border-b border-border/70 px-3">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <CommandInput
              autoFocus
              placeholder="Cari halaman atau aksi…"
              className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
            <kbd className="hidden shrink-0 rounded-md border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:block">
              Esc
            </kbd>
          </div>

          <CommandList className="max-h-[min(60vh,420px)] overflow-y-auto p-2">
            <CommandEmpty>
              <div className="px-4 py-8 text-center">
                <p className="text-sm font-medium text-foreground">
                  Tidak ditemukan
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Coba kata kunci lain.
                </p>
              </div>
            </CommandEmpty>

            <CommandGroup heading="Navigasi">
              {navItems.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <CommandItem
                    key={item.href}
                    value={`${item.label} ${item.href}`}
                    onSelect={() => {
                      router.push(item.href);
                      onClose();
                    }}
                    className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-foreground aria-selected:bg-accent aria-selected:text-accent-foreground"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary [&>svg]:h-4 [&>svg]:w-4">
                      {React.isValidElement(item.icon)
                        ? React.cloneElement(
                            item.icon as React.ReactElement<LucideProps>,
                            { "aria-hidden": true }
                          )
                        : item.icon}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">
                        {item.label}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {item.href}
                      </span>
                    </span>
                    {isActive && (
                      <span className="ml-auto shrink-0 text-xs font-medium text-muted-foreground">
                        Aktif
                      </span>
                    )}
                  </CommandItem>
                );
              })}
            </CommandGroup>

            <CommandSeparator className="my-1 h-px bg-border/70" />

            <CommandGroup heading="Tema & Sesi">
              <CommandItem
                value="mode terang light"
                onSelect={() => {
                  onThemeChange("light");
                  onClose();
                }}
                className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-foreground aria-selected:bg-accent aria-selected:text-accent-foreground"
              >
                <Sun className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                Mode terang
              </CommandItem>
              <CommandItem
                value="mode gelap dark"
                onSelect={() => {
                  onThemeChange("dark");
                  onClose();
                }}
                className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-foreground aria-selected:bg-accent aria-selected:text-accent-foreground"
              >
                <Moon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                Mode gelap
              </CommandItem>
              <CommandItem
                value="keluar logout"
                onSelect={() => {
                  onLogout();
                  onClose();
                }}
                className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-destructive aria-selected:bg-destructive/10"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Keluar
              </CommandItem>
            </CommandGroup>
          </CommandList>
        </Command>
      </div>
    </div>
  );
}
