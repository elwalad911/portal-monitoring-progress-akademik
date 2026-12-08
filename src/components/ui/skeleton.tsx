"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
  height?: string | number;
  width?: string | number;
}

/**
 * Skeleton dengan shimmer dua tema. Ukuran diatur lewat className
 * (mis. `h-4 w-24`); props height/width hanya dipakai bila diberikan.
 */
export function Skeleton({
  className,
  height,
  width,
  style,
  ...props
}: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "block animate-shimmer rounded-xl bg-muted motion-reduce:animate-none",
        className
      )}
      style={{ height, width, ...style }}
      {...props}
    />
  );
}
