"use client";

import { Suspense, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { motion, MotionConfig, useReducedMotion } from "motion/react";
import { EASE_OUT } from "@/lib/ease";

interface PageTransitionProps {
  children: ReactNode;
}

function PageTransitionInner({ children }: PageTransitionProps) {
  const pathname = usePathname();
  const reducedMotion = useReducedMotion();

  if (reducedMotion) {
    return <div key={pathname}>{children}</div>;
  }

  const isHome = pathname === "/";

  return (
    <motion.div
      key={pathname}
      initial={isHome ? { opacity: 0.4 } : { opacity: 0.35, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: EASE_OUT }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Animates client-side route transitions with motion/react across layouts
 * while preserving persistent navigation shells and sticky positioning.
 */
export function PageTransition({ children }: PageTransitionProps) {
  return (
    <MotionConfig reducedMotion="user">
      <Suspense fallback={<>{children}</>}>
        <PageTransitionInner>{children}</PageTransitionInner>
      </Suspense>
    </MotionConfig>
  );
}

export default PageTransition;
