"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface SpotlightProps {
  children: React.ReactElement;
  className?: string;
}

/**
 * Spotlight/hover-glow card: cahaya halus yang mengikuti kursor.
 * Posisi kursor ditulis ke CSS custom property --mouse-x / --mouse-y
 * lewat ref (tanpa re-render). Nonaktif saat prefers-reduced-motion.
 */
export function Spotlight({ children, className }: SpotlightProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);

  const handleMouseMove = React.useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      el.style.setProperty("--mouse-x", `${event.clientX - rect.left}px`);
      el.style.setProperty("--mouse-y", `${event.clientY - rect.top}px`);
    },
    []
  );

  const child = children as React.ReactElement & {
    props: Record<string, unknown> & { className?: string };
  };
  const childClassName = child.props.className ?? "";

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      className={cn("group/spotlight relative overflow-hidden rounded-2xl", className)}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover/spotlight:opacity-100 motion-reduce:transition-none"
        style={{
          background:
            "radial-gradient(480px circle at var(--mouse-x, 50%) var(--mouse-y, 50%), hsl(var(--primary) / 0.12), transparent 65%)",
        }}
      />
      <div className="relative z-10">
        {React.cloneElement(child, {
          className: cn("relative z-10", childClassName),
        })}
      </div>
    </div>
  );
}
