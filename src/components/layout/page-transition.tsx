"use client";

import { Suspense, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { MotionConfig } from "motion/react";

interface PageTransitionProps {
  children: ReactNode;
}

function PageTransitionInner({ children }: PageTransitionProps) {
  const pathname = usePathname();
  return <div key={pathname}>{children}</div>;
}

/**
 * Wraps route content cleanly while PageLadderTransition owns route-change
 * choreography, avoiding competing double opacity/translate animations.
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
