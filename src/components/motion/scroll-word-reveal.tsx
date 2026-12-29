"use client";

import { type ReactNode, useRef } from "react";
import {
  motion,
  type MotionValue,
  type Variants,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { cn } from "@/lib/utils";
import { ARCH_EASE } from "./motion-constants";

const ROLL_PRIMARY_VARIANTS: Variants = {
  rest: { y: "0%" },
  hover: { y: "-108%", transition: { duration: 0.44, ease: ARCH_EASE } },
};

const ROLL_SECONDARY_VARIANTS: Variants = {
  rest: { y: "108%" },
  hover: { y: "0%", transition: { duration: 0.44, ease: ARCH_EASE } },
};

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
      <motion.span style={{ opacity }} className="inline-block">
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
 * Clipped vertical text-roll label for micro-interactions on primary links
 * and CTAs. Duplicate label stays hidden from assistive technology.
 */
export function TextRollLabel({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const reducedMotion = Boolean(useReducedMotion());

  if (reducedMotion) {
    return <span className={cn("inline-block leading-[1.2]", className)}>{children}</span>;
  }

  return (
    <motion.span
      className={cn("inline-grid overflow-clip leading-[1.2]", className)}
    >
      <motion.span
        variants={ROLL_PRIMARY_VARIANTS}
        className="[grid-area:1/1]"
      >
        {children}
      </motion.span>
      <motion.span
        aria-hidden="true"
        variants={ROLL_SECONDARY_VARIANTS}
        className="[grid-area:1/1]"
      >
        {children}
      </motion.span>
    </motion.span>
  );
}
