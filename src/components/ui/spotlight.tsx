"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface SpotlightProps {
  children: React.ReactElement;
  className?: string;
}

/**
 * Spotlight/hover-glow card: efek cahaya halus yang mengikuti kursor di dalam kartu.
 * Pakai CSS custom property --mouse-x / --mouse-y.
 */
export function Spotlight({
  children,
  className,
}: SpotlightProps) {
  const [pos, setPos] = React.useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  const style: Record<string, string> = {
    "--mouse-x": `${pos.x}px`,
    "--mouse-y": `${pos.y}px`,
  };

  const child = children as React.ReactElement & {
    props: Record<string, unknown> & { className?: string };
  };
  const childClassName = child.props.className ?? "";

  return (
    <div
      onMouseMove={handleMouseMove}
      className={cn("relative overflow-hidden rounded-2xl group", className)}
      style={style}
    >
      <span
        className={cn(
          "absolute -top-1/2 -left-1/2 w-[600px] h-[600px] bg-gradient-to-tr from-emerald-500/20 via-teal-500/20 to-transparent rounded-full blur-3xl transition-opacity duration-300 group-hover:opacity-100 opacity-0 pointer-events-none",
          "top-[calc(50%-300px)] left-[calc(50%-300px)]"
        )}
      />
      <div className="relative z-10">
        {React.cloneElement(child, {
          className: cn("relative z-10", childClassName),
        })}
      </div>
    </div>
  );
}
