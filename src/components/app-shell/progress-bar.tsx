"use client";

import * as React from "react";

export function ProgressBar() {
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    setVisible(true);
    const timer = setTimeout(() => setVisible(false), 600);
    return () => clearTimeout(timer);
  }, []);

  if (!visible) return null;

  return (
    <div
      id="akademik-progress-bar"
      className="fixed top-0 left-0 right-0 h-1 z-[60] overflow-hidden animate-in fade-in slide-in-from-top-2"
    >
      <div
        className="h-full bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 shadow-[0_0_10px_rgba(16,185,129,0.6)] transition-all duration-500"
        style={{ width: "100%" }}
      />
    </div>
  );
}
