"use client";

import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { siteConfig } from "@/config/site";
import { ARCH_EASE } from "@/components/motion/scroll-choreography";

const WORDMARK_CHARS = `${siteConfig.brandPrefix} ${siteConfig.brandSuffix}`.split("");

/**
 * Light & dark mode compatible sunrise horizon wordmark:
 * - Light mode: gallery plaster (#f6f4ef) with soft warm brass glow and carbon-to-brass type.
 * - Dark mode: deep carbon (#0b0b0a) with rich brass glow and ivory-to-brass type.
 */
export function FooterWordmark() {
  const containerRef = useRef<HTMLDivElement>(null);
  const inView = useInView(containerRef, { once: true, amount: "some" });
  const reducedMotion = Boolean(useReducedMotion());

  const handleScrollTop = () => {
    window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
  };

  return (
    <div
      ref={containerRef}
      className="relative isolate -mx-5 mt-4 overflow-clip bg-background pt-10 sm:-mx-8 sm:pt-14 lg:-mx-14 lg:pt-16"
    >
      {/* Light-mode ambient brass sunrise glow */}
      <motion.div
        aria-hidden="true"
        animate={
          reducedMotion
            ? undefined
            : {
                scale: [0.92, 1.08, 0.92],
                opacity: [0.75, 1, 0.75],
              }
        }
        transition={{
          duration: 9,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="pointer-events-none absolute -inset-x-[22%] -bottom-[110px] z-0 h-[260px] will-change-transform sm:-bottom-[160px] sm:h-[360px] lg:-bottom-[210px] lg:h-[460px] dark:hidden"
        style={{
          background:
            "radial-gradient(closest-side, rgb(240 196 70 / 0.36) 0%, rgb(201 151 26 / 0.18) 32%, rgb(201 151 26 / 0.06) 62%, transparent 100%)",
        }}
      />

      {/* Dark-mode ambient brass sunrise glow */}
      <motion.div
        aria-hidden="true"
        animate={
          reducedMotion
            ? undefined
            : {
                scale: [0.92, 1.08, 0.92],
                opacity: [0.76, 1, 0.76],
              }
        }
        transition={{
          duration: 9,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="pointer-events-none absolute -inset-x-[22%] -bottom-[110px] z-0 hidden h-[260px] will-change-transform sm:-bottom-[160px] sm:h-[360px] lg:-bottom-[210px] lg:h-[460px] dark:block"
        style={{
          background:
            "radial-gradient(closest-side, rgb(240 196 70 / 0.5) 0%, rgb(201 151 26 / 0.3) 26%, rgb(148 110 18 / 0.15) 50%, rgb(56 42 10 / 0.08) 74%, transparent 100%)",
        }}
      />

      {/* Soft top edge fade into the footer ground */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-20 bg-gradient-to-b from-background to-transparent"
      />

      {/* Quiet copyright & regions row */}
      <div className="relative z-10 mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-2 px-5 pb-10 text-center text-xs text-muted-foreground sm:flex-row sm:px-8 sm:pb-12 sm:text-left lg:px-14 lg:pb-14 dark:text-[#f5f4f0]/65">
        <p>
          © {siteConfig.copyrightYear} {siteConfig.name}. All Rights Reserved.
        </p>
        <p className="text-muted-foreground/80 dark:text-[#f5f4f0]/55">
          Ontario · British Columbia · Quebec · Alberta
        </p>
      </div>

      {/* Bottom-cropped oversized gradient wordmark */}
      <div
        className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10"
        style={{ containerType: "inline-size" }}
      >
        <button
          type="button"
          onClick={handleScrollTop}
          aria-label={`${siteConfig.name}, back to top`}
          className="group block w-full cursor-pointer overflow-clip text-center focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
        >
          <span className="sr-only">{siteConfig.name}</span>

          <span
            aria-hidden="true"
            className="flex h-[0.72em] w-full items-start justify-center font-heading text-[calc(100cqw/5.4)] leading-[0.88] font-medium tracking-[-0.035em] whitespace-nowrap select-none"
          >
            {WORDMARK_CHARS.map((char, idx) => {
              if (char === " ") {
                return (
                  <span
                    key={`sp-${idx}`}
                    className="inline-block w-[0.2em] shrink-0"
                  />
                );
              }

              return (
                <motion.span
                  key={`${char}-${idx}`}
                  initial={reducedMotion ? false : { y: "38%", opacity: 0 }}
                  animate={
                    reducedMotion
                      ? undefined
                      : inView
                        ? { y: "0%", opacity: 1 }
                        : { y: "38%", opacity: 0 }
                  }
                  transition={{
                    duration: 0.32,
                    delay: idx * 0.018,
                    ease: ARCH_EASE,
                  }}
                  className="inline-block bg-gradient-to-b from-[#0b0b0a] via-[#4a3912] to-[#f59e0b] bg-clip-text text-transparent transition-opacity duration-300 group-hover:opacity-90 dark:from-[#f5f4f0] dark:via-[#efe3be] dark:to-[#f59e0b]"
                >
                  {char}
                </motion.span>
              );
            })}
          </span>
        </button>
      </div>
    </div>
  );
}

export default FooterWordmark;
