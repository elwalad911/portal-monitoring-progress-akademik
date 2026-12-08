"use client";

import * as React from "react";

/** Hormati preferensi pengguna untuk mengurangi animasi. */
export function usePrefersReducedMotion() {
  const [reduced, setReduced] = React.useState(false);

  React.useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return reduced;
}

/** Baru anggap grafik siap setelah elemen benar-benar terlihat. */
export function useInView<T extends HTMLElement>(threshold = 0.15) {
  const ref = React.useRef<T>(null);
  const [inView, setInView] = React.useState(false);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold]);

  return { ref, inView };
}

export function useIsDesktop(query = "(min-width: 640px)") {
  const [isDesktop, setIsDesktop] = React.useState(false);

  React.useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setIsDesktop(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [query]);

  return isDesktop;
}

/**
 * Kesiapan grafik Recharts:
 * - `shouldRender`: tunda render sampai container punya ukuran nyata.
 * - `animate`: matikan animasi bila pengguna meminta reduced motion.
 */
export function useChartReady<T extends HTMLElement>() {
  const isDesktop = useIsDesktop();
  const reducedMotion = usePrefersReducedMotion();
  const { ref, inView } = useInView<T>();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  return {
    ref,
    isDesktop,
    reducedMotion,
    shouldRender: mounted && (inView || reducedMotion),
    animate: mounted && !reducedMotion,
  };
}
