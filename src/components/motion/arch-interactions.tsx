"use client";

import * as React from "react";
import Link, { type LinkProps } from "next/link";
import { motion, useReducedMotion, type Variants } from "motion/react";
import { cn } from "@/lib/utils";
import { ARCH_EASE, ARCH_WIPE_EASE } from "./motion-constants";

export const ARCH_ARROW_VARIANTS: Variants = {
  rest: { x: 0, y: 0 },
  hover: { x: 3, y: -3, transition: { duration: 0.18, ease: ARCH_EASE } },
};

export const ARCH_WIPE_BG_VARIANTS: Variants = {
  rest: { y: "102%" },
  hover: { y: "0%", transition: { duration: 0.22, ease: ARCH_WIPE_EASE } },
};

export const ARCH_LINE_DRAW_VARIANTS: Variants = {
  rest: { scaleX: 0, transformOrigin: "left center" },
  hover: {
    scaleX: 1,
    transformOrigin: "left center",
    transition: { duration: 0.2, ease: ARCH_EASE },
  },
};

export const ARCH_LINE_REST_VARIANTS: Variants = {
  rest: { scaleX: 1, opacity: 1, backgroundColor: "var(--accent)" },
  hover: {
    scaleX: 1,
    opacity: 1,
    backgroundColor: "currentColor",
    transition: { duration: 0.18, ease: ARCH_EASE },
  },
};

export const ARCH_MEDIA_ZOOM_VARIANTS: Variants = {
  rest: { scale: 1 },
  hover: { scale: 1.045, transition: { duration: 0.34, ease: ARCH_EASE } },
};

const MotionNextLink = motion.create(Link);

/**
 * Architectural link with Motion-driven underline draw (replaces `.arch-link-draw`).
 */
export function ArchLink({
  href,
  children,
  variant = "draw",
  className,
  ...props
}: LinkProps &
  Omit<React.ComponentPropsWithoutRef<typeof motion.a>, keyof LinkProps> & {
    variant?: "draw" | "rest";
    children: React.ReactNode;
  }) {
  const reducedMotion = Boolean(useReducedMotion());
  const lineVariants =
    variant === "rest" ? ARCH_LINE_REST_VARIANTS : ARCH_LINE_DRAW_VARIANTS;

  return (
    <MotionNextLink
      href={href}
      initial="rest"
      whileHover={reducedMotion ? undefined : "hover"}
      whileFocus={reducedMotion ? undefined : "hover"}
      className={cn(
        "relative inline-flex items-center text-decoration-none",
        variant === "rest" && "pb-1",
        className
      )}
      {...props}
    >
      {children}
      <motion.span
        aria-hidden="true"
        variants={reducedMotion ? undefined : lineVariants}
        className={cn(
          "pointer-events-none absolute right-0 bottom-0 left-0 h-px",
          variant === "rest" ? "bg-accent" : "bg-current"
        )}
      />
    </MotionNextLink>
  );
}

/**
 * Architectural button wipe wrapper powered by Motion (replaces `.arch-btn-wipe`).
 */
export function ArchWipeSurface({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const reducedMotion = Boolean(useReducedMotion());
  return (
    <motion.span
      initial="rest"
      whileHover={reducedMotion ? undefined : "hover"}
      whileFocus={reducedMotion ? undefined : "hover"}
      whileTap={reducedMotion ? undefined : { scale: 0.975 }}
      className={cn("relative isolate inline-flex overflow-hidden", className)}
    >
      {!reducedMotion && (
        <motion.span
          aria-hidden="true"
          variants={ARCH_WIPE_BG_VARIANTS}
          className="pointer-events-none absolute inset-0 -z-10 bg-accent"
        />
      )}
      {children}
    </motion.span>
  );
}

/**
 * Architectural anchor (`<a>`) with Motion-driven underline draw (for mailto:/tel:/external links).
 */
export function ArchAnchor({
  children,
  variant = "draw",
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof motion.a> & {
  variant?: "draw" | "rest";
  children: React.ReactNode;
}) {
  const reducedMotion = Boolean(useReducedMotion());
  const lineVariants =
    variant === "rest" ? ARCH_LINE_REST_VARIANTS : ARCH_LINE_DRAW_VARIANTS;

  return (
    <motion.a
      initial="rest"
      whileHover={reducedMotion ? undefined : "hover"}
      whileFocus={reducedMotion ? undefined : "hover"}
      className={cn(
        "relative inline-flex items-center text-decoration-none",
        variant === "rest" && "pb-1",
        className
      )}
      {...props}
    >
      {children}
      <motion.span
        aria-hidden="true"
        variants={reducedMotion ? undefined : lineVariants}
        className={cn(
          "pointer-events-none absolute right-0 bottom-0 left-0 h-px",
          variant === "rest" ? "bg-accent" : "bg-current"
        )}
      />
    </motion.a>
  );
}

/**
 * Diagonal arrow hover wrapper using Motion variants.
 */
export function ArchArrow({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const reducedMotion = Boolean(useReducedMotion());
  return (
    <motion.span
      variants={reducedMotion ? undefined : ARCH_ARROW_VARIANTS}
      className={cn("inline-flex shrink-0", className)}
    >
      {children}
    </motion.span>
  );
}
