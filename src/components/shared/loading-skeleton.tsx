"use client";

export function LoadingSkeleton({
  className,
  height = "16px",
  width = "100%",
}: {
  className?: string;
  height?: string;
  width?: string;
}) {
  return (
    <div
      className={[
        "animate-pulse bg-slate-200 rounded",
        className,
      ].filter(Boolean).join(" ")}
      style={{ height, width }}
    />
  );
}