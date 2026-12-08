"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface AvatarProps
  extends React.ImgHTMLAttributes<HTMLImageElement> {
  src?: string;
  alt?: string;
  fallback?: string;
  className?: string;
}

export function Avatar({
  src,
  alt,
  fallback,
  className,
  ...props
}: AvatarProps) {
  return (
    <span
      className={cn(
        "relative flex shrink-0 items-center justify-center rounded-full overflow-hidden",
        className
      )}
    >
      {src ? (
        <img
          src={src}
          alt={alt ?? ""}
          className="aspect-square h-full w-full object-cover"
          {...props}
        />
      ) : (
        <div className="aspect-square h-full w-full bg-muted flex items-center justify-center text-muted-foreground font-medium">
          {fallback ?? "?"}
        </div>
      )}
    </span>
  );
}
