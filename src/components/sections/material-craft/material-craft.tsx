"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import {
  ARCH_EASE,
  HairlineRule,
  MaskLineReveal,
} from "@/components/motion/scroll-choreography";
import { cn } from "@/lib/utils";

const CHAPTERS = [
  {
    id: "site",
    title: "Site & Daylight Orientation",
    body: "Every home is evaluated against solar path, ridge contour, and prevailing weather so interiors remain composed across Canadian winter dusk and summer afternoon light.",
    image: "/images/estates/canyon-ridge-estate.jpg",
    alt: "Ridge-sited residence overlooking sunlit valley terrain with cantilevered roof and reflecting pool",
    caption: "Horizon framing, cantilevered eaves, and reflected water light.",
  },
  {
    id: "material",
    title: "Timber, Stone & Permanence",
    body: "Quarried limestone, blackened steel mullions, and kiln-dried cedar age with the landscape instead of fighting it, reducing visual noise in favor of tactile weight.",
    image: "/images/estates/alpine-timber-retreat.jpg",
    alt: "Alpine stone and timber residence glowing warmly against snow-covered mountain peaks at dusk",
    caption:
      "Stack-bonded stone walls meeting structural cedar soffits at dusk.",
  },
  {
    id: "advisory",
    title: "Direct Principal Representation",
    body: "Acquisitions, off-market viewings, and feasibility inquiries are handled directly by senior advisors who walk the land and understand how the structure is actually built.",
    image: "/images/estates/limestone-living-gallery.jpg",
    alt: "Sunlit limestone interior gallery opening through steel doors into a planted courtyard",
    caption: "Quiet transition between interior gallery and courtyard garden.",
  },
] as const;

export function MaterialCraft() {
  const [activeIndex, setActiveIndex] = useState(0);
  const reducedMotion = Boolean(useReducedMotion());
  const chapterRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number(
              (entry.target as HTMLElement).dataset.chapterIndex
            );
            if (Number.isFinite(idx)) {
              setActiveIndex(idx);
            }
          }
        });
      },
      {
        rootMargin: "-38% 0px -38% 0px",
        threshold: 0,
      }
    );

    chapterRefs.current.forEach((node) => {
      if (node) observer.observe(node);
    });

    return () => observer.disconnect();
  }, []);

  const current = CHAPTERS[activeIndex] ?? CHAPTERS[0];

  return (
    <section
      aria-labelledby="material-craft-heading"
      className="relative w-full bg-background px-5 py-16 sm:px-8 sm:py-24 lg:px-14 lg:py-28"
    >
      <div className="mb-12 space-y-6 lg:mb-16">
        <MaskLineReveal>
          <h2
            id="material-craft-heading"
            className="font-heading text-[clamp(2.75rem,5.2vw,5rem)] leading-[0.9] font-light tracking-[-0.025em] text-foreground"
          >
            Material &amp; Method
          </h2>
        </MaskLineReveal>
        <HairlineRule orientation="horizontal" origin="left" duration={0.95} />
      </div>

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-12">
        {/* Sticky Photographic Stage (Desktop) */}
        <div className="hidden lg:col-span-6 lg:block">
          <div className="sticky top-28">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xs bg-muted">
              {CHAPTERS.map((chapter, index) => {
                const isCurrent = index === activeIndex;
                const isRevealed = index <= activeIndex;
                return (
                  <motion.div
                    key={chapter.id}
                    aria-hidden={!isCurrent}
                    initial={false}
                    animate={
                      reducedMotion
                        ? { opacity: isCurrent ? 1 : 0 }
                        : {
                            clipPath: isRevealed
                              ? "inset(0% 0% 0% 0%)"
                              : "inset(100% 0% 0% 0%)",
                            scale: isCurrent ? 1 : 1.04,
                            opacity: isRevealed ? 1 : 0.9,
                          }
                    }
                    transition={{ duration: 0.72, ease: ARCH_EASE }}
                    style={{ zIndex: index + 1 }}
                    className="absolute inset-0 h-full w-full will-change-[clip-path,transform,opacity]"
                  >
                    <Image
                      src={chapter.image}
                      alt={chapter.alt}
                      fill
                      loading="eager"
                      sizes="(max-width: 1024px) 100vw, 48vw"
                      className="object-cover object-center"
                    />
                  </motion.div>
                );
              })}
            </div>

            <div className="mt-4 flex items-center justify-between gap-4 border-t border-border/70 pt-3">
              <p className="text-xs text-muted-foreground">{current.caption}</p>
              <span className="shrink-0 text-xs font-medium text-foreground tabular-nums">
                {activeIndex + 1} / {CHAPTERS.length}
              </span>
            </div>
          </div>
        </div>

        {/* Scrolling Editorial Chapters */}
        <div className="flex flex-col lg:col-span-5 lg:col-start-8">
          {CHAPTERS.map((chapter, index) => {
            const isActive = activeIndex === index;
            return (
              <div
                key={chapter.id}
                ref={(el) => {
                  chapterRefs.current[index] = el;
                }}
                data-chapter-index={index}
                className={cn(
                  "flex flex-col justify-center py-10 transition-opacity duration-300 lg:min-h-[54vh] lg:py-16",
                  isActive ? "lg:opacity-100" : "lg:opacity-45"
                )}
              >
                {/* Mobile / Tablet Inline Plate */}
                <div className="relative mb-6 aspect-[16/10] w-full overflow-hidden rounded-xs bg-muted lg:hidden">
                  <Image
                    src={chapter.image}
                    alt={chapter.alt}
                    fill
                    sizes="100vw"
                    className="object-cover object-center"
                  />
                </div>

                <h3 className="font-heading text-3xl leading-[1.06] font-normal tracking-[-0.02em] text-foreground sm:text-4xl">
                  {chapter.title}
                </h3>

                <p className="mt-5 max-w-[44ch] text-base leading-relaxed text-muted-foreground">
                  {chapter.body}
                </p>

                <div className="mt-8 h-px w-full bg-border/60">
                  <div
                    aria-hidden="true"
                    className={cn(
                      "h-full origin-left bg-accent transition-transform duration-500",
                      isActive ? "scale-x-100" : "scale-x-0"
                    )}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default MaterialCraft;
