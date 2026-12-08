"use client";

import { Toaster as SonnerToaster, toast } from "sonner";
import "sonner/dist/styles.css";

/**
 * Toaster wrapper dengan sonner. Posisi kanan bawah, gaya halus sesuai brand.
 */
export function Toaster() {
  return (
    <SonnerToaster
      position="bottom-right"
      richColors
      closeButton
      className="z-[100]"
      toastOptions={{
        classNames: {
          toast:
            "group rounded-xl border border-border bg-background text-foreground shadow-lg",
          description: "text-muted-foreground",
          actionButton:
            "bg-primary text-primary-foreground hover:bg-primary/90 rounded-md px-3 py-1 text-sm",
          cancelButton:
            "bg-muted text-muted-foreground hover:bg-muted/80 rounded-md px-3 py-1 text-sm",
        },
      }}
    />
  );
}

type ToastVariant = "default" | "success" | "error" | "warning" | "info";

/**
 * Helper toast dengan preset bahasa Indonesia.
 */
export function notify({
  title,
  description,
  variant = "default",
}: {
  title: string;
  description?: string;
  variant?: ToastVariant;
}) {
  const preset: Record<ToastVariant, Record<string, any>> = {
    default: {},
    success: { className: "border-emerald-500/30 bg-emerald-500/10" },
    error: { className: "border-rose-500/30 bg-rose-500/10" },
    warning: { className: "border-amber-500/30 bg-amber-500/10" },
    info: { className: "border-sky-500/30 bg-sky-500/10" },
  };
  const method = variant === "default" ? "message" : variant;
  return (toast as any)[method](title, {
    description,
    ...preset[variant],
  });
}
