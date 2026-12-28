"use client";

import { useRef } from "react";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";

/**
 * Light- and dark-mode compatible 3-act scroll-choreographed brass light-flood
 * transition handing off seamlessly into the footer in both themes.
 */
export function CTA() {
  const sectionRef = useRef<HTMLElement>(null);
  const reducedMotion = Boolean(useReducedMotion());

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });

  // Act 1 -> 2: Feathered radial brass sun rising cleanly from the bottom edge
  const sunScale = useTransform(
    scrollYProgress,
    [0, 0.32, 0.62, 0.9],
    [1.15, 2.6, 4.2, 4.6]
  );
  const sunY = useTransform(scrollYProgress, [0, 0.45], ["32%", "-6%"]);
  const sunOpacity = useTransform(
    scrollYProgress,
    [0, 0.12, 0.68, 0.92],
    [0.85, 1, 0.95, 0.18]
  );

  // Act 2: Solid warm brass flood across mid-scroll
  const floodOpacity = useTransform(
    scrollYProgress,
    [0.2, 0.42, 0.62, 0.86],
    [0, 0.96, 0.94, 0]
  );

  // Act 3: Theme-matching ground curtain rising smoothly into the footer
  const exitCurtainY = useTransform(scrollYProgress, [0.54, 0.92], ["115%", "0%"]);

  // Lead line: sharp on entry and flood, fades smoothly upward on exit
  const leadOpacity = useTransform(scrollYProgress, [0, 0.54, 0.72], [1, 1, 0]);
  const leadY = useTransform(scrollYProgress, [0.52, 0.76], [0, -28]);

  // Key headline: shifts upward gently and stays high-contrast throughout
  const keyY = useTransform(scrollYProgress, [0.54, 0.92], [0, -26]);
  const keyScale = useTransform(
    scrollYProgress,
    [0, 0.32, 0.65, 0.94],
    [0.95, 1, 1, 1.03]
  );

  // Key line white overlay visible specifically during the brass flood
  const keyFloodOverlay = useTransform(
    scrollYProgress,
    [0.22, 0.42, 0.64, 0.82],
    [0, 1, 1, 0]
  );

  // Subtle quiet action link appearing only once the final act settles
  const actionOpacity = useTransform(scrollYProgress, [0.76, 0.94], [0, 1]);
  const actionY = useTransform(scrollYProgress, [0.76, 0.94], [14, 0]);

  if (reducedMotion) {
    return (
      <section
        id="contact"
        aria-labelledby="private-advisory-heading"
        className="relative flex min-h-[56svh] w-full flex-col items-center justify-center bg-background px-5 py-20 text-center"
      >
        <p className="font-heading text-[clamp(2rem,5vw,4.5rem)] leading-none font-light tracking-[-0.03em] text-muted-foreground">
          Arrange a viewing
        </p>
        <h2
          id="private-advisory-heading"
          className="mt-2 font-heading text-[clamp(2.6rem,7.2vw,6.8rem)] leading-[0.95] font-light tracking-[-0.035em] text-foreground"
        >
          Find your residence.
        </h2>
        <Link
          href="/contact-us"
          className="mt-8 inline-flex h-11 items-center rounded-full border border-accent px-7 text-xs font-medium tracking-wide text-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
        >
          Schedule a private viewing
        </Link>
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      id="contact"
      aria-labelledby="private-advisory-heading"
      className="relative h-[220svh] w-full bg-background"
    >
      <div className="sticky top-0 isolate grid h-svh w-full place-items-center overflow-clip px-5 sm:px-8">
        {/* Act 1: Feathered Rising Brass Sun */}
        <motion.div
          aria-hidden="true"
          style={{
            scale: sunScale,
            y: sunY,
            opacity: sunOpacity,
            background:
              "radial-gradient(closest-side, #f0c446 0%, #d99f18 28%, rgba(201,151,26,0.48) 54%, rgba(201,151,26,0.12) 76%, transparent 100%)",
          }}
          className="pointer-events-none absolute -bottom-[28svh] h-[82svh] w-[120svh] rounded-full will-change-transform"
        />

        {/* Act 2: Solid Warm Brass Flood */}
        <motion.div
          aria-hidden="true"
          style={{ opacity: floodOpacity }}
          className="pointer-events-none absolute inset-0 bg-[#f59e0b] will-change-[opacity]"
        />

        {/* Act 3: Theme-Aware Ground Curtain (white in light mode, black in dark mode) */}
        <motion.div
          aria-hidden="true"
          style={{ y: exitCurtainY }}
          className="pointer-events-none absolute inset-x-0 -top-[22svh] bottom-0 flex flex-col will-change-transform"
        >
          <div className="h-[22svh] w-full shrink-0 bg-gradient-to-b from-transparent to-background" />
          <div className="flex-1 bg-background" />
        </motion.div>

        {/* Centered Monumental Two-Line Lockup */}
        <div className="relative z-10 flex flex-col items-center pt-[2svh] text-center">
          <motion.span
            style={{
              opacity: leadOpacity,
              y: leadY,
            }}
            className="block font-heading text-[clamp(2rem,5.2vw,4.5rem)] leading-none font-light tracking-[-0.035em] text-foreground whitespace-nowrap will-change-[transform,opacity]"
          >
            Arrange a viewing
          </motion.span>

          <motion.div
            style={{ y: keyY, scale: keyScale }}
            className="relative mt-[0.06em] will-change-transform"
          >
            {/* Base theme-adaptive headline (carbon on light, ivory on dark) */}
            <h2
              id="private-advisory-heading"
              className="block font-heading text-[clamp(2.5rem,7.8vw,7.25rem)] leading-[0.96] font-light tracking-[-0.04em] text-foreground whitespace-nowrap"
            >
              Find your residence.
            </h2>

            {/* Ivory crossfade overlay during peak brass flood */}
            <motion.span
              aria-hidden="true"
              style={{ opacity: keyFloodOverlay }}
              className="pointer-events-none absolute inset-0 block font-heading text-[clamp(2.5rem,7.8vw,7.25rem)] leading-[0.96] font-light tracking-[-0.04em] text-[#fffaf0] whitespace-nowrap will-change-[opacity]"
            >
              Find your residence.
            </motion.span>
          </motion.div>

          <motion.div
            style={{ opacity: actionOpacity, y: actionY }}
            className="mt-8 will-change-[transform,opacity]"
          >
            <Link
              href="/contact-us"
              className="inline-flex h-11 items-center rounded-full border border-accent bg-background/80 px-7 text-xs font-medium tracking-wide text-foreground backdrop-blur-sm transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              Schedule a private viewing
            </Link>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

export default CTA;
