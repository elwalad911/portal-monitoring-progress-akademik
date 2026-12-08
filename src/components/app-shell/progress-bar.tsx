"use client";

import * as React from "react";

/**
 * Progress bar tipis saat halaman pertama kali dimuat.
 * Animasi hanya memakai transform (GPU-friendly) dan otomatis
 * dinonaktifkan oleh prefers-reduced-motion.
 */
export function ProgressBar() {
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    setVisible(true);
    const timer = setTimeout(() => setVisible(false), 700);
    return () => clearTimeout(timer);
  }, []);

  if (!visible) return null;

  return (
    <div
      id="akademik-progress-bar"
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-0.5 overflow-hidden"
      aria-hidden="true"
    >
      <div className="h-full w-full origin-left animate-progress-in bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
    </div>
  );
}
