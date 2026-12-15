"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { Sparkles, Menu, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";

const LINKS = [
  { label: "Fitur", href: "#fitur" },
  { label: "Peran", href: "#peran" },
  { label: "Cara Kerja", href: "#cara-kerja" },
];

export function LandingNavbar() {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <nav
      className={cn(
        "fixed top-0 left-0 right-0 z-40 border-b border-border bg-background/60 backdrop-blur-md supports-[backdrop-filter]:bg-background/40 transition-colors duration-300",
        "select-none"
      )}
    >
      <div className="flex h-16 items-center justify-between px-4 lg:px-6 gap-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/30">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <span className="font-bold gradient-text text-lg tracking-tight">
            Portal Akademik
          </span>
        </div>

        <div className="hidden lg:flex items-center gap-8 text-sm">
          {LINKS.map((link) => (
            <a
              key={link.label}
              href={link.href}
              onClick={(e) => {
                e.preventDefault();
                router.push(link.href);
              }}
              className={cn(
                "transition-colors",
                pathname === link.href ? "text-emerald-600 dark:text-emerald-400 font-medium" : "text-muted-foreground hover:text-foreground"
              )}
              aria-current={pathname === link.href ? "page" : undefined}
            >
              {link.label}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <ThemeToggle className="hidden sm:block" />
          <Button variant="gradient" size="sm" onClick={() => router.push("/login")}>
            Masuk
          </Button>
          <button
            className="lg:hidden p-2 text-foreground hover:bg-accent rounded-lg"
            aria-label="Buka menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>
    </nav>
  );
}
