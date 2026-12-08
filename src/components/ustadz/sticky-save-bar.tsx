"use client";

import { createPortal } from "react-dom";
import { useEffect, useState } from "react";
import { Save } from "lucide-react";

import { Button } from "@/components/ui/button";

export interface StickySaveBarProps {
  open: boolean;
  saving: boolean;
  disabled: boolean;
  count: number;
  hint: string;
  onSave: () => void;
}

/**
 * Bar simpan yang menempel di atas bottom-nav pada layar kecil.
 * Dirender lewat portal agar tidak terpengaruh transform animasi halaman.
 */
export function StickySaveBar({
  open,
  saving,
  disabled,
  count,
  hint,
  onSave,
}: StickySaveBarProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || !open) return null;

  return createPortal(
    <div className="fixed inset-x-0 bottom-[84px] z-20 border-t border-border/70 bg-background/90 px-4 py-3 shadow-[0_-8px_24px_-12px_rgba(0,0,0,0.25)] backdrop-blur-md lg:hidden">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-foreground">
            {count > 0
              ? `${count} perubahan belum disimpan`
              : "Tidak ada perubahan"}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
            {hint}
          </p>
        </div>
        <Button
          onClick={onSave}
          loading={saving}
          disabled={disabled}
          className="h-11 shrink-0 gap-2 px-4"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          Simpan
        </Button>
      </div>
    </div>,
    document.body
  );
}
