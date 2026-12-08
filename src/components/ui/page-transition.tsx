"use client";

import * as React from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Variants,
} from "framer-motion";
import { cn } from "@/lib/utils";

export const pageVariants: Variants = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -10 },
};

const reducedVariants: Variants = {
  initial: { opacity: 1 },
  animate: { opacity: 1 },
  exit: { opacity: 1 },
};

interface PageTransitionProps {
  children: React.ReactNode;
  className?: string;
  variant?: "fade" | "slide";
}

/**
 * PageTransition: fade + slide antar halaman pakai framer-motion.
 * Respect prefers-reduced-motion lewat useReducedMotion (aman saat hydration).
 */
export function PageTransition({
  children,
  className,
}: PageTransitionProps) {
  const reduceMotion = useReducedMotion();
  const variants = reduceMotion ? reducedVariants : pageVariants;

  return (
    <AnimatePresence mode="wait">
      <motion.div
        initial="initial"
        animate="animate"
        exit="exit"
        variants={variants}
        transition={{ duration: reduceMotion ? 0 : 0.25, ease: "easeOut" }}
        className={cn(className)}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
