"use client";

import { type ReactNode, type RefObject, useRef } from "react";
import {
  motion,
  type MotionValue,
  useInView,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { cn } from "@/lib/utils";

/** Shared architectural easing curves aligned with existing hero and ladder transitions. */
export const ARCH_EASE = [0.22, 1, 0.36, 1] as const;
const ARCH_WIPE_EASE = [0.76, 0, 0.24, 1] as const;

const ARCH_SPRING_PROGRESS = {
  stiffness: 240,
  damping: 36,
  mass: 0.35,
  restDelta: 0.0005,
} as const;

/**
 * Full-page drafting hairline progress indicator docked under the fixed navbar.
 * Scales on the GPU compositor with spring smoothing and respects reduced motion.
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
  const smoothProgress = useSpring(scrollYProgress, ARCH_SPRING_PROGRESS);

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
      style={{ scaleX: smoothProgress }}
    />
  );
}

/**
 * Masked typographic reveal that observes the OUTER unclipped wrapper so
 * translated inner text always triggers reliably when entering the viewport.
 */
export function MaskLineReveal({
  children,
  className,
  innerClassName,
  delay = 0,
  duration = 0.72,
  yOffset = "100%",
  active,
}: {
  children: ReactNode;
  className?: string;
  innerClassName?: string;
  delay?: number;
  duration?: number;
  yOffset?: string;
  active?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: "some" });
  const reducedMotion = Boolean(useReducedMotion());
  const isVisible = active ?? inView;

  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div
      ref={ref}
      className={cn("-mb-[0.1em] overflow-clip pb-[0.1em]", className)}
    >
      <motion.div
        initial={{ y: yOffset, opacity: 0.001 }}
        animate={
          isVisible ? { y: "0%", opacity: 1 } : { y: yOffset, opacity: 0.001 }
        }
        transition={{
          duration,
          delay,
          ease: ARCH_EASE,
        }}
        className={cn("will-change-transform", innerClassName)}
      >
        {children}
      </motion.div>
    </div>
  );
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
}: {
  orientation?: "horizontal" | "vertical";
  origin?: "left" | "center" | "right" | "top" | "bottom";
  delay?: number;
  duration?: number;
  className?: string;
  active?: boolean;
}) {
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
          className="h-full w-full bg-border/80 will-change-transform"
        />
      )}
    </div>
  );
}

const WIPE_FROM = {
  bottom: "inset(100% 0% 0% 0%)",
  top: "inset(0% 0% 100% 0%)",
  left: "inset(0% 100% 0% 0%)",
  right: "inset(0% 0% 0% 100%)",
  center: "inset(8% 8% 8% 8%)",
} as const;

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
  direction?: keyof typeof WIPE_FROM;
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
        className="h-full w-full overflow-hidden rounded-[inherit] will-change-[clip-path,opacity]"
      >
        <motion.div
          initial={{ scale: scaleFrom }}
          animate={{ scale: isVisible ? 1 : scaleFrom }}
          transition={{
            duration: duration * 1.12,
            delay,
            ease: ARCH_EASE,
          }}
          className={cn("h-full w-full will-change-transform", innerClassName)}
        >
          {children}
        </motion.div>
      </motion.div>
    </div>
  );
}

/**
 * Scroll-linked aperture reveal that smoothly expands a framed surface (such as
 * an interactive map or wide editorial plate) as it enters the viewport, then holds
 * cleanly at full scale so interactive controls stay rock-solid.
 */
export function ScrollApertureFrame({
  children,
  className,
  innerClassName,
  radiusPx = 12,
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
    offset: ["start end", "center center"],
  });

  const clipPath = useTransform(
    scrollYProgress,
    [0, 0.72, 1],
    [
      `inset(4% 2.5% 4% 2.5% round ${radiusPx}px)`,
      `inset(0% 0% 0% 0% round ${radiusPx}px)`,
      `inset(0% 0% 0% 0% round ${radiusPx}px)`,
    ]
  );
  const scale = useTransform(scrollYProgress, [0, 0.8, 1], [0.975, 1, 1]);

  return (
    <div ref={containerRef} className={className}>
      <motion.div
        style={reducedMotion ? undefined : { clipPath, scale }}
        className={cn(
          "h-full w-full transform-gpu will-change-[clip-path,transform]",
          innerClassName
        )}
      >
        {children}
      </motion.div>
    </div>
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
  const smoothProgress = useSpring(scrollYProgress, ARCH_SPRING_PROGRESS);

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
          style={{ scaleX: smoothProgress }}
          className="h-full w-full origin-left bg-accent will-change-transform"
        />
      )}
    </div>
  );
}

/**
 * Single-layer scroll-scrubbed depth container. Avoid nesting multiple
 * ScrollDepthLayer instances on the same element tree so motion stays calibrated.
 */
export function ScrollDepthLayer({
  children,
  className,
  yRange = [-24, 24],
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
        className="h-full w-full transform-gpu will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
}

function ScrubWord({
  word,
  progress,
  range,
}: {
  word: string;
  progress: MotionValue<number>;
  range: [number, number];
}) {
  const opacity = useTransform(progress, range, [0.2, 1]);
  return (
    <span className="mr-[0.26em] inline-block">
      <motion.span
        style={{ opacity }}
        className="inline-block will-change-[opacity]"
      >
        {word}
      </motion.span>
    </span>
  );
}

/**
 * Scroll-scrubbed statement typography where each word illuminates sequentially
 * as the reader scrolls across the section. Renders crisp full opacity under
 * reduced motion.
 */
export function ScrollWordReveal({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const containerRef = useRef<HTMLParagraphElement>(null);
  const reducedMotion = Boolean(useReducedMotion());
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 88%", "end 52%"],
  });
  const words = text.split(" ");

  if (reducedMotion) {
    return <p className={className}>{text}</p>;
  }

  return (
    <p ref={containerRef} className={className}>
      {words.map((word, index) => {
        const start = index / words.length;
        const end = Math.min(1, start + 1.4 / words.length);
        return (
          <ScrubWord
            key={`${word}-${index}`}
            word={word}
            progress={scrollYProgress}
            range={[start, end]}
          />
        );
      })}
    </p>
  );
}

/**
 * Clipped vertical text-roll label for Awwwards-grade micro-interactions on
 * primary links and CTAs. Duplicate label stays hidden from assistive tech.
 */
export function TextRollLabel({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span className={cn("arch-roll", className)}>
      <span>{children}</span>
      <span aria-hidden="true">{children}</span>
    </span>
  );
}
