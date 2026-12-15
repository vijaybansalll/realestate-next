"use client";

import { Suspense, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { motion, MotionConfig, useReducedMotion } from "motion/react";
import { useLadderPhase } from "@/lib/transition-chrome";

const PAGE_OPEN_EASE = [0.22, 1, 0.36, 1] as const;

interface PageTransitionProps {
  children: ReactNode;
}

function PageTransitionInner({ children }: PageTransitionProps) {
  const pathname = usePathname();
  const reducedMotion = useReducedMotion();
  const ladderPhase = useLadderPhase();

  if (reducedMotion || pathname === "/") {
    return <div key={pathname}>{children}</div>;
  }

  return (
    <motion.div
      key={pathname}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.55,
        delay: ladderPhase === "revealing" ? 0.14 : 0,
        ease: PAGE_OPEN_EASE,
      }}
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
