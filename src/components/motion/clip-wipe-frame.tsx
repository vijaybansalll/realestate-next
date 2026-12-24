"use client";

import { type ReactNode, useRef } from "react";
import {
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { cn } from "@/lib/utils";
import { ARCH_EASE } from "./motion-constants";

const WIPE_FROM = {
  bottom: "inset(100% 0% 0% 0%)",
  top: "inset(0% 0% 100% 0%)",
  left: "inset(0% 100% 0% 0%)",
  right: "inset(0% 0% 0% 100%)",
  center: "inset(8% 8% 8% 8%)",
} as const;

export type WipeDirection = keyof typeof WIPE_FROM;

/**
 * Directional clip-path architectural shutter wipe. Observes an UNCLIPPED outer
 * container ref so elements never stay trapped invisible by IntersectionObserver
 * clipping, and accepts an optional `active` override for horizontal carousels.
 */
export function ClipWipeFrame({
  children,
  direction = "bottom",
  delay = 0,
  duration = 0.85,
  scaleFrom = 1.06,
  className,
  innerClassName,
  active,
}: {
  children: ReactNode;
  direction?: WipeDirection;
  delay?: number;
  duration?: number;
  scaleFrom?: number;
  className?: string;
  innerClassName?: string;
  active?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: "some" });
  const reducedMotion = Boolean(useReducedMotion());
  const isVisible = active ?? inView;

  if (reducedMotion) {
    return (
      <div className={className}>
        <div className={cn("h-full w-full", innerClassName)}>{children}</div>
      </div>
    );
  }

  return (
    <div ref={ref} className={className}>
      <motion.div
        initial={{ clipPath: WIPE_FROM[direction], opacity: 0.92 }}
        animate={
          isVisible
            ? { clipPath: "inset(0% 0% 0% 0%)", opacity: 1 }
            : { clipPath: WIPE_FROM[direction], opacity: 0.92 }
        }
        transition={{
          duration,
          delay,
          ease: ARCH_EASE,
        }}
        className="h-full w-full overflow-hidden rounded-[inherit]"
      >
        <motion.div
          initial={{ scale: scaleFrom }}
          animate={{ scale: isVisible ? 1 : scaleFrom }}
          transition={{
            duration: duration * 1.1,
            delay,
            ease: ARCH_EASE,
          }}
          className={cn("h-full w-full", innerClassName)}
        >
          {children}
        </motion.div>
      </motion.div>
    </div>
  );
}

/**
 * Smooth compositor-only aperture settle for heavy framed surfaces (such as
 * interactive maps). Avoids per-frame clip-path repaints over map tiles.
 */
export function ScrollApertureFrame({
  children,
  className,
  innerClassName,
}: {
  children: ReactNode;
  className?: string;
  innerClassName?: string;
  radiusPx?: number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const reducedMotion = Boolean(useReducedMotion());
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "start 55%"],
  });

  const scale = useTransform(scrollYProgress, [0, 1], [0.985, 1]);
  const opacity = useTransform(scrollYProgress, [0, 0.7, 1], [0.88, 1, 1]);

  return (
    <div ref={containerRef} className={className}>
      <motion.div
        style={reducedMotion ? undefined : { scale, opacity }}
        className={cn("h-full w-full", innerClassName)}
      >
        {children}
      </motion.div>
    </div>
  );
}

/**
 * Single-layer scroll-scrubbed depth container using pure GPU transforms.
 */
export function ScrollDepthLayer({
  children,
  className,
  yRange = [-20, 20],
  scaleRange,
  offset = ["start end", "end start"],
  clip = false,
}: {
  children: ReactNode;
  className?: string;
  yRange?: [number, number];
  scaleRange?: [number, number];
  offset?: NonNullable<Parameters<typeof useScroll>[0]>["offset"];
  clip?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const reducedMotion = Boolean(useReducedMotion());
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset,
  });
  const y = useTransform(scrollYProgress, [0, 1], yRange);
  const scale = useTransform(scrollYProgress, [0, 1], scaleRange ?? [1, 1]);

  return (
    <div
      ref={containerRef}
      className={cn(clip && "overflow-hidden", className)}
    >
      <motion.div
        style={reducedMotion ? undefined : scaleRange ? { y, scale } : { y }}
        className="h-full w-full"
      >
        {children}
      </motion.div>
    </div>
  );
}
