"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import {
  Moon,
  Sun,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

export function ThemeToggle({
  className,
  iconSize = "h-5 w-5",
}: {
  className?: string;
  iconSize?: string;
}) {
  const { theme, setTheme } = useTheme();

  if (theme === undefined) {
    return null;
  }

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  const isDark = theme === "dark";
  const Icon = isDark ? Sun : Moon;

  return (
    <Button
      onClick={toggleTheme}
      variant="glass"
      size="icon"
      className={cn("gap-1.5", className)}
      aria-label={isDark ? "Ubah ke mode terang" : "Ubah ke mode gelap"}
    >
      <Icon className={cn(iconSize, "fill-current")} />
      <span className="sr-only">
        {isDark ? "Mode terang" : "Mode gelap"}
      </span>
    </Button>
  );
}
