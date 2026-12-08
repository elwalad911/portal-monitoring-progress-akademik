"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

export function ThemeToggle({
  className,
  iconSize = "h-5 w-5",
}: {
  className?: string;
  iconSize?: string;
}) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  // Tema hanya diketahui di klien; jaga markup server & klien tetap sama.
  React.useEffect(() => setMounted(true), []);

  if (!mounted) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border/60 bg-card/60",
          className
        )}
      />
    );
  }

  const isDark = resolvedTheme === "dark";
  const toggleTheme = () => {
    setTheme(isDark ? "light" : "dark");
  };
  const Icon = isDark ? Sun : Moon;

  return (
    <Button
      onClick={toggleTheme}
      variant="glass"
      size="icon"
      className={cn("gap-1.5", className)}
      aria-label={isDark ? "Ubah ke mode terang" : "Ubah ke mode gelap"}
    >
      <Icon className={cn(iconSize, "fill-current")} aria-hidden="true" />
      <span className="sr-only">{isDark ? "Mode terang" : "Mode gelap"}</span>
    </Button>
  );
}
