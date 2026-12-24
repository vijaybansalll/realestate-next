"use client";

import { type ReactNode, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  type Transition,
} from "motion/react";
import { cn } from "@/lib/utils";

export const MOTION_EASE = [0.22, 1, 0.36, 1] as const;

export const MOTION_SPRING: Transition = {
  type: "spring",
  stiffness: 420,
  damping: 34,
  mass: 0.9,
};

/**
 * Global MotionConfig wrapper honoring user reduced-motion preferences across
 * public marketing, auth, and admin routes.
 */
export function MotionRoot({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

export interface MotionRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  y?: number;
  trigger?: "view" | "mount";
  layout?: boolean | "position";
}

export function MotionReveal({
  children,
  className,
  delay = 0,
  duration = 0.55,
  y = 18,
  trigger = "view",
  layout = false,
}: MotionRevealProps) {
  const target = { opacity: 1, y: 0 };
  return (
    <motion.div
      layout={layout}
      initial={{ opacity: 0, y }}
      {...(trigger === "view"
        ? {
            whileInView: target,
            viewport: { once: true, amount: "some" },
          }
        : {
            animate: target,
          })}
      transition={{ duration, delay, ease: MOTION_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export interface MotionStaggerProps {
  children: ReactNode;
  className?: string;
  stagger?: number;
  delayChildren?: number;
  trigger?: "view" | "mount";
  layout?: boolean | "position";
}

export function MotionStagger({
  children,
  className,
  stagger = 0.06,
  delayChildren = 0.04,
  trigger = "view",
  layout = false,
}: MotionStaggerProps) {
  return (
    <motion.div
      layout={layout}
      initial="hidden"
      {...(trigger === "view"
        ? {
            whileInView: "visible",
            viewport: { once: true, amount: "some" },
          }
        : {
            animate: "visible",
          })}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: stagger,
            delayChildren,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export interface MotionStaggerItemProps {
  children: ReactNode;
  className?: string;
  y?: number;
  scale?: number;
  layout?: boolean | "position";
  hoverLift?: boolean;
}

export function MotionStaggerItem({
  children,
  className,
  y = 16,
  scale = 0.985,
  layout = false,
  hoverLift = false,
}: MotionStaggerItemProps) {
  return (
    <motion.div
      layout={layout}
      variants={{
        hidden: { opacity: 0, y, scale },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: {
            duration: 0.48,
            ease: MOTION_EASE,
          },
        },
      }}
      whileHover={hoverLift ? { y: -3 } : undefined}
      transition={hoverLift ? MOTION_SPRING : undefined}
      className={cn("min-w-0", className)}
    >
      {children}
    </motion.div>
  );
}

export interface MotionLayoutPillProps {
  layoutId: string;
  className?: string;
}

/**
 * Shared-element pill indicator using motion.dev layoutId transitions.
 */
export function MotionLayoutPill({
  layoutId,
  className,
}: MotionLayoutPillProps) {
  return (
    <motion.span
      layoutId={layoutId}
      transition={MOTION_SPRING}
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 rounded-md",
        className
      )}
    />
  );
}

export interface MotionAccordionProps {
  title: ReactNode;
  meta?: ReactNode;
  defaultOpen?: boolean;
  className?: string;
  triggerClassName?: string;
  bodyClassName?: string;
  children: ReactNode;
}

/**
 * Animated accordion panel powered by motion.dev layout height and opacity transitions.
 */
export function MotionAccordion({
  title,
  meta,
  defaultOpen = true,
  className,
  triggerClassName,
  bodyClassName,
  children,
}: MotionAccordionProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className={className}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "flex w-full cursor-pointer items-center justify-between text-left",
          triggerClassName
        )}
      >
        {title}
        <span className="flex items-center gap-2">
          {meta}
          <motion.span
            aria-hidden="true"
            animate={{ rotate: open ? 180 : 0 }}
            transition={MOTION_SPRING}
            className="inline-flex shrink-0 text-muted-foreground"
          >
            <ChevronDown className="size-4" />
          </motion.span>
        </span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="accordion-panel"
            layout
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{
              height: { duration: 0.28, ease: MOTION_EASE },
              opacity: { duration: 0.2, ease: MOTION_EASE },
              layout: MOTION_SPRING,
            }}
            className="overflow-hidden"
          >
            <div className={bodyClassName}>{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export interface MotionParallaxProps {
  children: ReactNode;
  className?: string;
  innerClassName?: string;
  yRange?: [number, number];
  scaleRange?: [number, number];
  offset?: NonNullable<Parameters<typeof useScroll>[0]>["offset"];
  clip?: boolean;
}

/** Scroll-linked GPU parallax container respecting user reduced-motion preferences. */
export function MotionParallax({
  children,
  className,
  innerClassName,
  yRange = [-24, 24],
  scaleRange,
  offset = ["start end", "end start"],
  clip = false,
}: MotionParallaxProps) {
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
        className={cn(
          "h-full w-full transform-gpu will-change-transform",
          innerClassName
        )}
      >
        {children}
      </motion.div>
    </div>
  );
}

export interface MotionHeroParallaxProps {
  background: ReactNode;
  overlays?: ReactNode;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  "data-page-hero"?: string;
}

/** Full-bleed hero wrapper applying smooth opposing parallax depth between backdrop media and foreground copy. */
export function MotionHeroParallax({
  background,
  overlays,
  children,
  className,
  contentClassName,
  "data-page-hero": dataPageHero,
}: MotionHeroParallaxProps) {
  const heroRef = useRef<HTMLElement>(null);
  const reducedMotion = Boolean(useReducedMotion());
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const bgY = useTransform(scrollYProgress, [0, 1], [0, 72]);
  const bgScale = useTransform(scrollYProgress, [0, 1], [1.1, 1.03]);
  const contentY = useTransform(scrollYProgress, [0, 1], [0, -24]);
  const contentOpacity = useTransform(
    scrollYProgress,
    [0, 0.85, 1],
    [1, 0.85, 0.68]
  );

  return (
    <section ref={heroRef} data-page-hero={dataPageHero} className={className}>
      <motion.div
        style={reducedMotion ? undefined : { y: bgY, scale: bgScale }}
        className="pointer-events-none absolute inset-0 z-0 transform-gpu will-change-transform"
      >
        {background}
      </motion.div>
      {overlays && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10"
        >
          {overlays}
        </div>
      )}
      <motion.div
        style={
          reducedMotion ? undefined : { y: contentY, opacity: contentOpacity }
        }
        className={cn(
          "transform-gpu will-change-transform",
          contentClassName,
          "relative z-20"
        )}
      >
        {children}
      </motion.div>
    </section>
  );
}
