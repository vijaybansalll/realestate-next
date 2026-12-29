"use client";

import * as React from "react";
import { motion, useReducedMotion, type HTMLMotionProps } from "motion/react";
import { cn } from "@/lib/utils";
import { ARCH_EASE } from "./motion-constants";

/**
 * Motion-driven circular spinner replacing CSS `animate-spin`.
 */
export function MotionSpinner({
  className,
  ...props
}: HTMLMotionProps<"span">) {
  const reducedMotion = Boolean(useReducedMotion());
  return (
    <motion.span
      aria-hidden="true"
      className={cn("inline-block shrink-0", className)}
      animate={reducedMotion ? undefined : { rotate: 360 }}
      transition={{
        duration: 0.75,
        repeat: Infinity,
        ease: "linear",
      }}
      {...props}
    />
  );
}

/**
 * Wraps any icon/element (e.g. `<Loader2 />`) in a Motion rotation loop.
 */
export function MotionSpin({
  children,
  active = true,
  className,
}: {
  children: React.ReactNode;
  active?: boolean;
  className?: string;
}) {
  const reducedMotion = Boolean(useReducedMotion());
  return (
    <motion.span
      className={cn("inline-flex shrink-0 items-center justify-center", className)}
      animate={
        active && !reducedMotion ? { rotate: 360 } : { rotate: 0 }
      }
      transition={
        active && !reducedMotion
          ? { duration: 0.8, repeat: Infinity, ease: "linear" }
          : { duration: 0 }
      }
    >
      {children}
    </motion.span>
  );
}

/**
 * Motion-driven pulsing block replacing CSS `animate-pulse` for skeletons.
 */
export function MotionPulse({
  className,
  ...props
}: HTMLMotionProps<"div">) {
  const reducedMotion = Boolean(useReducedMotion());
  return (
    <motion.div
      className={className}
      animate={reducedMotion ? undefined : { opacity: [1, 0.45, 1] }}
      transition={{
        duration: 1.8,
        repeat: Infinity,
        ease: "easeInOut",
      }}
      {...props}
    />
  );
}

/**
 * Motion-driven inline pulsing dot replacing CSS `animate-pulse`.
 */
export function MotionPulseDot({
  className,
  ...props
}: HTMLMotionProps<"span">) {
  const reducedMotion = Boolean(useReducedMotion());
  return (
    <motion.span
      className={className}
      animate={reducedMotion ? undefined : { opacity: [1, 0.4, 1] }}
      transition={{
        duration: 1.8,
        repeat: Infinity,
        ease: "easeInOut",
      }}
      {...props}
    />
  );
}

/**
 * Motion-driven radiating ping ring replacing CSS `animate-ping`.
 */
export function MotionPing({
  className,
  duration = 1.6,
  ...props
}: HTMLMotionProps<"span"> & { duration?: number }) {
  const reducedMotion = Boolean(useReducedMotion());
  return (
    <motion.span
      aria-hidden="true"
      className={className}
      animate={
        reducedMotion
          ? undefined
          : { scale: [1, 2], opacity: [0.75, 0] }
      }
      transition={{
        duration,
        repeat: Infinity,
        ease: [0, 0, 0.2, 1],
      }}
      {...props}
    />
  );
}

/**
 * Subtle Motion press/hover wrapper for interactive buttons or links.
 */
export function MotionTap({
  children,
  className,
  ...props
}: HTMLMotionProps<"span">) {
  const reducedMotion = Boolean(useReducedMotion());
  return (
    <motion.span
      className={cn("inline-flex", className)}
      whileTap={reducedMotion ? undefined : { scale: 0.975 }}
      transition={{ duration: 0.12, ease: ARCH_EASE }}
      {...props}
    >
      {children}
    </motion.span>
  );
}
