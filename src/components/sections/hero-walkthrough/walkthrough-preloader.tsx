"use client";

import { motion } from "motion/react";
import { Logo } from "@/components/layout/logo";
import { EASE_OUT } from "@/lib/ease";
import { cn } from "@/lib/utils";

const PRELOADER_RUNGS = 5;
export const PRELOADER_RUNG_DELAY = 0.1;
const PRELOADER_RUNG_STAGGER = 0.055;
const PRELOADER_RUNG_DURATION = 0.64;
const PRELOADER_LADDER_EASE = [0.76, 0, 0.24, 1] as const;

/**
 * 5-column architectural ladder preloader with centered brand mark and progress bar.
 * Opens upward sequentially once the hero walkthrough reports ready.
 */
export function WalkthroughPreloader({
  isHeroReady,
  loadProgress,
  prefersReducedMotion,
  onComplete,
}: {
  isHeroReady: boolean;
  loadProgress: number;
  prefersReducedMotion: boolean;
  onComplete: () => void;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading"
      className={cn(
        "fixed inset-0 z-210 touch-none overscroll-none",
        isHeroReady ? "pointer-events-none" : "pointer-events-auto"
      )}
    >
      <div className="grid h-full w-full grid-cols-5 overflow-hidden">
        {Array.from({ length: PRELOADER_RUNGS }, (_, index) => {
          const isLastRung = index === PRELOADER_RUNGS - 1;
          return (
            <motion.div
              key={index}
              initial={{ y: "0%" }}
              animate={{ y: isHeroReady ? "-100%" : "0%" }}
              transition={{
                duration: prefersReducedMotion ? 0.14 : PRELOADER_RUNG_DURATION,
                delay:
                  isHeroReady && !prefersReducedMotion
                    ? PRELOADER_RUNG_DELAY + index * PRELOADER_RUNG_STAGGER
                    : 0,
                ease: PRELOADER_LADDER_EASE,
              }}
              onAnimationComplete={() => {
                if (isHeroReady && isLastRung) {
                  onComplete();
                }
              }}
              className="relative h-full w-full transform-gpu bg-card will-change-transform"
            >
              {isHeroReady && (
                <>
                  {index > 0 && (
                    <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-px bg-border" />
                  )}
                  {index < PRELOADER_RUNGS - 1 && (
                    <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-px bg-border" />
                  )}
                  <div className="absolute inset-x-0 top-0 h-0.5 bg-accent/70" />
                  <div className="absolute inset-x-0 bottom-0 h-0.5 bg-accent/40" />
                </>
              )}
            </motion.div>
          );
        })}
      </div>

      <motion.div
        aria-hidden={isHeroReady}
        initial={false}
        animate={{ opacity: isHeroReady ? 0 : 1 }}
        transition={{ duration: 0.14, ease: EASE_OUT }}
        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6"
      >
        <Logo className="h-auto text-[2rem] text-foreground sm:text-[2.5rem]" />

        <div className="mt-8 h-0.5 w-44 overflow-hidden bg-border sm:w-56">
          <div
            className="h-full w-full origin-left bg-accent transition-transform duration-200 ease-out"
            style={{
              transform: `scaleX(${Math.max(0.08, loadProgress / 100)})`,
            }}
          />
        </div>
      </motion.div>
    </div>
  );
}
