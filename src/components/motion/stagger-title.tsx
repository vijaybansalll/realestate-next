"use client";

import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { ARCH_EASE } from "./motion-constants";

export interface StaggerTitleLine {
  text: string;
  className?: string;
}

export interface StaggerTitleProps {
  as?: "h1" | "h2" | "h3" | "p";
  id?: string;
  text?: string;
  lines?: StaggerTitleLine[];
  mode?: "words" | "chars";
  active?: boolean;
  delay?: number;
  stagger?: number;
  duration?: number;
  className?: string;
}

function MaskedToken({
  token,
  isVisible,
  delay,
  duration,
  initialY,
  className,
}: {
  token: string;
  isVisible: boolean;
  delay: number;
  duration: number;
  initialY: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "-mb-[0.12em] inline-flex overflow-clip pb-[0.12em]",
        className
      )}
    >
      <motion.span
        initial={{ y: initialY, opacity: 0.001 }}
        animate={
          isVisible ? { y: "0%", opacity: 1 } : { y: initialY, opacity: 0.001 }
        }
        transition={{
          duration,
          delay,
          ease: ARCH_EASE,
        }}
        className="inline-block"
      >
        {token}
      </motion.span>
    </span>
  );
}

/**
 * Masked architectural stagger reveal for display titles (per-word or per-char).
 * Observes the unclipped outer container with `amount: "some"` so titles never
 * stay hidden, preserves clean screen-reader text via sr-only, and renders
 * statically under reduced motion.
 */
export function StaggerTitle({
  as: Tag = "h2",
  id,
  text,
  lines,
  mode = "words",
  active,
  delay = 0,
  stagger,
  duration = 0.84,
  className,
}: StaggerTitleProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: "some" });
  const reducedMotion = Boolean(useReducedMotion());
  const isVisible = active ?? inView;

  const resolvedLines: StaggerTitleLine[] =
    lines && lines.length > 0 ? lines : text ? [{ text }] : [];
  const plainText = resolvedLines.map((line) => line.text).join(" ");
  const step = stagger ?? (mode === "chars" ? 0.036 : 0.058);

  if (resolvedLines.length === 0) {
    return null;
  }

  if (reducedMotion) {
    return (
      <Tag id={id} className={className}>
        {resolvedLines.map((line, i) => (
          <span
            key={`${line.text}-${i}`}
            className={cn("block", line.className)}
          >
            {line.text}
          </span>
        ))}
      </Tag>
    );
  }

  let tokenCounter = 0;

  return (
    <div ref={ref} className="min-w-0">
      <Tag id={id} className={className}>
        <span className="sr-only">{plainText}</span>
        <span aria-hidden="true" className="block">
          {resolvedLines.map((line, lineIdx) => {
            if (mode === "chars") {
              const chars = Array.from(line.text);
              return (
                <span
                  key={`${line.text}-${lineIdx}`}
                  className={cn("block", line.className)}
                >
                  {chars.map((char, charIdx) =>
                    char === " " ? (
                      <span
                        key={`sp-${lineIdx}-${charIdx}`}
                        className="inline-block w-[0.26em]"
                      />
                    ) : (
                      <MaskedToken
                        key={`${char}-${lineIdx}-${charIdx}`}
                        token={char}
                        isVisible={isVisible}
                        delay={delay + tokenCounter++ * step}
                        duration={duration}
                        initialY="112%"
                      />
                    )
                  )}
                </span>
              );
            }

            const words = line.text.trim().split(/\s+/).filter(Boolean);
            return (
              <span
                key={`${line.text}-${lineIdx}`}
                className={cn("block", line.className)}
              >
                {words.map((word, wordIdx) => (
                  <MaskedToken
                    key={`${word}-${lineIdx}-${wordIdx}`}
                    token={word}
                    isVisible={isVisible}
                    delay={delay + tokenCounter++ * step}
                    duration={duration}
                    initialY="110%"
                    className={
                      wordIdx < words.length - 1 ? "mr-[0.26em]" : undefined
                    }
                  />
                ))}
              </span>
            );
          })}
        </span>
      </Tag>
    </div>
  );
}
