"use client";

import { type RefObject } from "react";
import { motion, useReducedMotion, useScroll } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * Full-page drafting hairline progress indicator docked under the fixed navbar.
 * Driven directly from scrollYProgress on the compositor to avoid double-spring
 * lag on top of Lenis smooth scrolling.
 */
export function ScrollProgressRule({
  className,
  visible = true,
}: {
  className?: string;
  visible?: boolean;
}) {
  const reducedMotion = Boolean(useReducedMotion());
  const { scrollYProgress } = useScroll();

  if (reducedMotion) {
    return null;
  }

  return (
    <motion.div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] origin-left bg-accent transition-opacity duration-300",
        visible ? "opacity-90" : "opacity-0",
        className
      )}
      style={{ scaleX: scrollYProgress }}
    />
  );
}

/**
 * Scroll-linked horizontal hairline progress bar scoped to a specific section ref.
 * Visually anchors the reader's position within multi-plate galleries.
 */
export function SectionScrollRail({
  targetRef,
  className,
}: {
  targetRef: RefObject<HTMLElement | null>;
  className?: string;
}) {
  const reducedMotion = Boolean(useReducedMotion());
  const { scrollYProgress } = useScroll({
    target: targetRef,
    offset: ["start end", "end start"],
  });

  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative h-px w-full overflow-hidden bg-border/60",
        className
      )}
    >
      {!reducedMotion && (
        <motion.div
          style={{ scaleX: scrollYProgress }}
          className="h-full w-full origin-left bg-accent"
        />
      )}
    </div>
  );
}
