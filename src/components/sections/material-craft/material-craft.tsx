"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useReducedMotion } from "motion/react";
import { SectionMasthead } from "@/components/common/section-masthead";
import { StaggerTitle } from "@/components/motion/stagger-title";
import { cn } from "@/lib/utils";
import { type CraftChapter, CraftStickyStage } from "./craft-sticky-stage";

const CHAPTERS: readonly CraftChapter[] = [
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
];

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

  return (
    <section
      aria-labelledby="material-craft-heading"
      className="relative w-full bg-background px-5 py-16 sm:px-8 sm:py-24 lg:px-14 lg:py-28"
    >
      <SectionMasthead id="material-craft-heading" title="Material & Method" />

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-12">
        <div className="hidden lg:col-span-6 lg:block">
          <CraftStickyStage
            chapters={CHAPTERS}
            activeIndex={activeIndex}
            reducedMotion={reducedMotion}
          />
        </div>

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
                <div className="relative mb-6 aspect-[16/10] w-full overflow-hidden rounded-xs bg-muted lg:hidden">
                  <Image
                    src={chapter.image}
                    alt={chapter.alt}
                    fill
                    sizes="100vw"
                    className="object-cover object-center"
                  />
                </div>

                <StaggerTitle
                  as="h3"
                  text={chapter.title}
                  stagger={0.045}
                  duration={0.76}
                  className="font-heading text-3xl leading-[1.06] font-normal tracking-[-0.02em] text-foreground sm:text-4xl"
                />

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
