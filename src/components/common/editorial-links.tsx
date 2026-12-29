"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowUpRight, Bookmark } from "lucide-react";
import { TextRollLabel } from "@/components/motion/scroll-word-reveal";
import {
  ARCH_ARROW_VARIANTS,
  ARCH_LINE_REST_VARIANTS,
  ARCH_WIPE_BG_VARIANTS,
} from "@/components/motion/arch-interactions";
import { cn } from "@/lib/utils";

const MotionLink = motion.create(Link);

/**
 * Reusable underlined editorial link with Motion-driven vertical text-roll,
 * underline tint shift, and diagonal arrow glide.
 */
export function EditorialLink({
  href,
  children,
  tone = "default",
  className,
}: {
  href: string;
  children: string;
  tone?: "default" | "light";
  className?: string;
}) {
  const reducedMotion = Boolean(useReducedMotion());

  return (
    <MotionLink
      href={href}
      initial="rest"
      whileHover={reducedMotion ? undefined : "hover"}
      whileFocus={reducedMotion ? undefined : "hover"}
      className={cn(
        "relative inline-flex shrink-0 items-center gap-1.5 pb-1 text-xs font-medium tracking-wide",
        tone === "light"
          ? "text-[#f5f4f0] hover:text-[#f0c446]"
          : "text-foreground hover:text-accent",
        className
      )}
    >
      <TextRollLabel>{children}</TextRollLabel>
      <motion.span
        variants={reducedMotion ? undefined : ARCH_ARROW_VARIANTS}
        className="inline-flex"
      >
        <ArrowUpRight className="size-3.5" />
      </motion.span>
      <motion.span
        aria-hidden="true"
        variants={reducedMotion ? undefined : ARCH_LINE_REST_VARIANTS}
        className="pointer-events-none absolute right-0 bottom-0 left-0 h-px bg-accent"
      />
    </MotionLink>
  );
}

/**
 * Reusable primary CTA button/link featuring a Motion-driven brass sweep wipe,
 * rolled text label, and directional arrow nudge.
 */
export function EditorialButton({
  href,
  children,
  tone = "primary",
  className,
}: {
  href: string;
  children: string;
  tone?: "primary" | "light";
  className?: string;
}) {
  const reducedMotion = Boolean(useReducedMotion());

  return (
    <MotionLink
      href={href}
      initial="rest"
      whileHover={reducedMotion ? undefined : "hover"}
      whileFocus={reducedMotion ? undefined : "hover"}
      whileTap={reducedMotion ? undefined : { scale: 0.975 }}
      className={cn(
        "relative isolate inline-flex min-h-11 items-center gap-2 overflow-hidden rounded-xs px-6 py-2.5 text-xs font-medium tracking-wide hover:text-accent-foreground focus-visible:text-accent-foreground",
        tone === "light"
          ? "bg-[#f5f4f0] text-[#0b0b0a]"
          : "bg-primary text-primary-foreground",
        className
      )}
    >
      {!reducedMotion && (
        <motion.span
          aria-hidden="true"
          variants={ARCH_WIPE_BG_VARIANTS}
          className="pointer-events-none absolute inset-0 -z-10 bg-accent"
        />
      )}
      <TextRollLabel>{children}</TextRollLabel>
      <motion.span
        variants={reducedMotion ? undefined : ARCH_ARROW_VARIANTS}
        className="inline-flex"
      >
        <ArrowUpRight className="size-4" />
      </motion.span>
    </MotionLink>
  );
}

/**
 * Reusable bookmark/save toggle button styled for architectural photography plates.
 */
export function SaveResidenceButton({
  title,
  isSaved,
  onToggle,
  className,
}: {
  title: string;
  isSaved: boolean;
  onToggle: () => void;
  className?: string;
}) {
  const reducedMotion = Boolean(useReducedMotion());

  return (
    <motion.button
      type="button"
      onClick={onToggle}
      whileTap={reducedMotion ? undefined : { scale: 0.9 }}
      aria-label={
        isSaved ? `Remove ${title} from saved homes` : `Save ${title}`
      }
      className={cn(
        "flex size-9 cursor-pointer items-center justify-center rounded-xs border border-white/25 bg-black/55 text-white backdrop-blur-md hover:border-[#f0c446] hover:text-[#f0c446]",
        isSaved && "border-[#f0c446] text-[#f0c446]",
        className
      )}
    >
      <Bookmark className={cn("size-4", isSaved && "fill-current")} />
    </motion.button>
  );
}
