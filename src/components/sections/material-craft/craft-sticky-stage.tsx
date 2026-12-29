"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { ARCH_EASE } from "@/components/motion/motion-constants";
import { MorphBlur, MorphNumber } from "@/components/motion/morph-text";

export interface CraftChapter {
  id: string;
  title: string;
  body: string;
  image: string;
  alt: string;
  caption: string;
}

/**
 * Pre-mounted stacked photographic stage that shutter-wipes cleanly between
 * chapters with zero swap flicker or placeholder flash.
 */
export function CraftStickyStage({
  chapters,
  activeIndex,
  reducedMotion,
}: {
  chapters: readonly CraftChapter[];
  activeIndex: number;
  reducedMotion: boolean;
}) {
  const current = chapters[activeIndex] ?? chapters[0];

  return (
    <div className="sticky top-28">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xs bg-muted">
        {chapters.map((chapter, index) => {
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
              className="absolute inset-0 h-full w-full"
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
        <p className="text-xs text-muted-foreground">
          <MorphBlur>{current.caption}</MorphBlur>
        </p>
        <span className="shrink-0 text-xs font-medium text-foreground tabular-nums">
          <MorphNumber>{activeIndex + 1}</MorphNumber> / {chapters.length}
        </span>
      </div>
    </div>
  );
}
