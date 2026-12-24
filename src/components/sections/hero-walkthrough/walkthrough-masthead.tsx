"use client";

import { motion, type MotionValue, useTransform } from "motion/react";
import { StaggerTitle } from "@/components/motion/stagger-title";
import { PRELOADER_RUNG_DELAY } from "./walkthrough-preloader";

const HERO_OPEN_EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Hero editorial masthead rendered at z-20 above all gradient scrims (z-10)
 * while driven by the parent walkthrough's scroll progress.
 */
export function WalkthroughMasthead({
  walkthroughProgress,
  isHeroReady,
  prefersReducedMotion,
}: {
  walkthroughProgress: MotionValue<number>;
  isHeroReady: boolean;
  prefersReducedMotion: boolean;
}) {
  const headlineParallaxY = useTransform(walkthroughProgress, [0, 1], [0, -48]);
  const headlineParallaxOpacity = useTransform(
    walkthroughProgress,
    [0, 0.72, 1],
    [1, 0.92, 0.2]
  );
  const frameExitDim = useTransform(walkthroughProgress, [0.78, 1], [0, 0.35]);
  const scrollCueOpacity = useTransform(walkthroughProgress, [0, 0.09], [1, 0]);
  const scrollCueY = useTransform(walkthroughProgress, [0, 0.09], [0, 10]);

  return (
    <>
      {/* Top Black Overlay Gradient Behind Transparent Header */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-32 bg-linear-to-b from-black/70 via-black/35 to-transparent sm:h-40"
      />

      {/* Subtle Bottom Contrast Scrim Behind Editorial Masthead */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[54%] bg-linear-to-t from-black/84 via-black/34 to-transparent"
      />

      {/* Scroll-linked aperture fade easing hero into the monograph (always below z-20 content) */}
      {!prefersReducedMotion && (
        <motion.div
          aria-hidden="true"
          style={{ opacity: frameExitDim }}
          className="will-change-opacity pointer-events-none absolute inset-0 z-10 bg-black"
        />
      )}

      <motion.div
        style={
          prefersReducedMotion
            ? undefined
            : {
                y: headlineParallaxY,
                opacity: headlineParallaxOpacity,
              }
        }
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 grid grid-cols-1 items-end gap-4 px-5 pb-8 sm:gap-6 sm:px-8 sm:pb-14 md:grid-cols-12 md:gap-8 lg:px-14 lg:pb-16"
      >
        <motion.div
          initial={false}
          animate={
            prefersReducedMotion
              ? { opacity: 1 }
              : {
                  opacity: isHeroReady ? 1 : 0,
                  y: isHeroReady ? 0 : 28,
                }
          }
          transition={{
            duration: 0.9,
            delay: PRELOADER_RUNG_DELAY + 0.16,
            ease: HERO_OPEN_EASE,
          }}
          className="md:col-span-8"
        >
          <div
            aria-hidden="true"
            className="mb-5 h-px w-12 bg-[#F0C446]/80 sm:mb-6 sm:w-16"
          />
          <StaggerTitle
            as="h1"
            mode="chars"
            active={prefersReducedMotion ? true : isHeroReady}
            delay={PRELOADER_RUNG_DELAY + 0.14}
            stagger={0.032}
            duration={0.82}
            lines={[
              { text: "Custom Home" },
              { text: "Builders", className: "text-[#F0C446]" },
            ]}
            className="text-left font-heading text-[clamp(3.15rem,7.6vw,7.4rem)] leading-[0.88] font-light tracking-[-0.025em] text-[#FAF8F3]"
          />
        </motion.div>

        <motion.div
          initial={false}
          animate={
            prefersReducedMotion
              ? { opacity: 1 }
              : {
                  opacity: isHeroReady ? 1 : 0,
                  y: isHeroReady ? 0 : 18,
                }
          }
          transition={{
            duration: 0.78,
            delay: PRELOADER_RUNG_DELAY + 0.3,
            ease: HERO_OPEN_EASE,
          }}
          className="flex flex-col items-start gap-5 md:col-span-4 md:border-l md:border-white/20 md:pb-1 md:pl-8"
        >
          <p className="max-w-[29ch] text-[13.5px] leading-[1.68] font-light tracking-[0.015em] text-white/82 sm:text-[15px]">
            Canadian architectural residences crafted for natural light, honest
            timber, and enduring setting.
          </p>

          {!prefersReducedMotion && (
            <motion.div
              aria-hidden="true"
              style={{ opacity: scrollCueOpacity, y: scrollCueY }}
              className="hidden items-center gap-3 text-[11px] font-light tracking-[0.22em] text-white/75 uppercase sm:flex"
            >
              <span>Scroll to explore</span>
              <span className="relative block h-px w-12 overflow-hidden bg-white/25">
                <motion.span
                  animate={{ x: ["-100%", "100%"] }}
                  transition={{
                    duration: 1.9,
                    repeat: Infinity,
                    ease: "linear",
                  }}
                  className="block h-full w-1/2 bg-[#F0C446]"
                />
              </span>
            </motion.div>
          )}
        </motion.div>
      </motion.div>

      {/* Walkthrough scroll progress hairline */}
      {!prefersReducedMotion && (
        <motion.div
          aria-hidden="true"
          style={{ scaleX: walkthroughProgress }}
          className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-[2px] origin-left bg-[#F0C446]/85 will-change-transform"
        />
      )}
    </>
  );
}
