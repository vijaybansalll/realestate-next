"use client";

import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { ARCH_WIPE_EASE } from "./motion-constants";

export interface HairlineRuleProps {
  orientation?: "horizontal" | "vertical";
  origin?: "left" | "center" | "right" | "top" | "bottom";
  delay?: number;
  duration?: number;
  className?: string;
  active?: boolean;
}

/**
 * Scroll-triggered architectural hairline rule that observes an unscaled wrapper
 * so even 1px vertical or horizontal dividers reliably trigger on scroll.
 */
export function HairlineRule({
  orientation = "horizontal",
  origin = "left",
  delay = 0,
  duration = 0.85,
  className,
  active,
}: HairlineRuleProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: "some" });
  const reducedMotion = Boolean(useReducedMotion());
  const isHorizontal = orientation === "horizontal";
  const isVisible = active ?? inView;
  const transformOrigin = isHorizontal
    ? origin === "center"
      ? "center"
      : origin === "right"
        ? "right"
        : "left"
    : origin === "bottom"
      ? "bottom"
      : origin === "center"
        ? "center"
        : "top";

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cn(
        isHorizontal ? "h-px w-full" : "h-full w-px",
        "pointer-events-none",
        className
      )}
    >
      {reducedMotion ? (
        <div className="h-full w-full bg-border/80" />
      ) : (
        <motion.div
          initial={isHorizontal ? { scaleX: 0 } : { scaleY: 0 }}
          animate={
            isHorizontal
              ? { scaleX: isVisible ? 1 : 0 }
              : { scaleY: isVisible ? 1 : 0 }
          }
          transition={{ duration, delay, ease: ARCH_WIPE_EASE }}
          style={{ transformOrigin }}
          className="h-full w-full bg-border/80"
        />
      )}
    </div>
  );
}
