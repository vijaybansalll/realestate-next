"use client";

import { type ReactNode, useState } from "react";
import { ChevronDown } from "lucide-react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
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
            viewport: { once: true, amount: 0.12 },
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
            viewport: { once: true, amount: 0.1 },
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
