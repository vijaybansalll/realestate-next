"use client";

import { useRef } from "react";
import Link from "next/link";
import {
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { siteConfig } from "@/config/site";
import {
  ARCH_EASE,
  HairlineRule,
} from "@/components/motion/scroll-choreography";

interface GlyphSpec {
  char: string;
  accent: boolean;
  index: number;
}

function buildGlyphs(prefix: string, suffix: string): GlyphSpec[] {
  const result: GlyphSpec[] = [];
  let idx = 0;

  for (const char of prefix) {
    result.push({ char, accent: false, index: idx++ });
  }
  result.push({ char: " ", accent: false, index: idx++ });
  for (const char of suffix) {
    result.push({ char, accent: true, index: idx++ });
  }

  return result;
}

const GLYPHS = buildGlyphs(siteConfig.brandPrefix, siteConfig.brandSuffix);

/**
 * Monumental container-sized footer wordmark with per-character masked stagger
 * reveal, gentle scroll-settled parallax, and fine-pointer hover wave.
 * Keeps accessible single-string naming via sr-only + aria-hidden glyph spans.
 */
export function FooterWordmark() {
  const containerRef = useRef<HTMLDivElement>(null);
  const inView = useInView(containerRef, { once: true, amount: "some" });
  const reducedMotion = Boolean(useReducedMotion());

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end end"],
  });
  const settleY = useTransform(scrollYProgress, [0, 1], [22, 0]);

  return (
    <div
      ref={containerRef}
      className="relative pt-10 pb-8 sm:pt-14 sm:pb-10"
      style={{ containerType: "inline-size" }}
    >
      <HairlineRule
        orientation="horizontal"
        origin="left"
        duration={1.0}
        className="absolute inset-x-0 top-0"
      />

      <motion.div
        style={reducedMotion ? undefined : { y: settleY }}
        className="will-change-transform"
      >
        <Link
          href="/"
          aria-label={siteConfig.name}
          className="footer-wordmark-link group relative block w-full py-2 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
        >
          <span className="sr-only">{siteConfig.name}</span>

          <span
            aria-hidden="true"
            className="flex w-full items-baseline justify-start font-heading text-[clamp(3.35rem,17.2cqi,16rem)] leading-[0.86] font-light tracking-[-0.03em] whitespace-nowrap select-none"
          >
            {GLYPHS.map((glyph) => {
              if (glyph.char === " ") {
                return (
                  <span
                    key={`space-${glyph.index}`}
                    className="inline-block w-[0.22em] shrink-0"
                  />
                );
              }

              return (
                <span
                  key={`${glyph.char}-${glyph.index}`}
                  className="-mb-[0.08em] inline-flex overflow-clip pb-[0.08em]"
                >
                  <span
                    className="footer-wordmark-hover inline-block"
                    style={
                      {
                        "--glyph-i": glyph.index,
                      } as React.CSSProperties
                    }
                  >
                    {reducedMotion ? (
                      <span
                        className={
                          glyph.accent ? "text-accent" : "text-foreground"
                        }
                      >
                        {glyph.char}
                      </span>
                    ) : (
                      <motion.span
                        initial={{ y: "112%", rotate: 3, opacity: 0.001 }}
                        animate={
                          inView
                            ? { y: "0%", rotate: 0, opacity: 1 }
                            : { y: "112%", rotate: 3, opacity: 0.001 }
                        }
                        transition={{
                          duration: 0.92,
                          delay: glyph.index * 0.048,
                          ease: ARCH_EASE,
                        }}
                        className={`inline-block will-change-transform ${
                          glyph.accent ? "text-accent" : "text-foreground"
                        }`}
                      >
                        {glyph.char}
                      </motion.span>
                    )}
                  </span>
                </span>
              );
            })}
          </span>

          {/* Subtle brass datum rule that expands beneath the wordmark on hover/focus */}
          <span
            aria-hidden="true"
            className="footer-wordmark-rule mt-4 block h-px w-full origin-left bg-accent/70"
          />
        </Link>
      </motion.div>
    </div>
  );
}

export default FooterWordmark;
