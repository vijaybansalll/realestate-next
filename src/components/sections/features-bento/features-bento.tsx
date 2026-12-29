"use client";

import { useMemo, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { useProperties } from "@/hooks";
import { extractRegionLabel } from "@/lib/geo";
import { MotionParallax } from "@/components/motion/reveal";
import {
  ArchArrow,
  ARCH_MEDIA_ZOOM_VARIANTS,
} from "@/components/motion/arch-interactions";
import { SectionMasthead } from "@/components/common/section-masthead";
import { ClipWipeFrame } from "@/components/motion/clip-wipe-frame";
import { getRecentProperties } from "@/lib/recommendations";
import { cn } from "@/lib/utils";

const MotionLink = motion.create(Link);

/**
 * Balanced alternating 12-column architectural gallery wall (7/5, 5/7, 6/6)
 * with consistent gutters, zero negative overlaps, and clean tablet/mobile rhythm.
 */
const GALLERY_WALL_SLOTS = [
  {
    colClass: "lg:col-span-7",
    aspectClass: "aspect-[16/10]",
    sizes: "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 58vw",
    wipe: "bottom",
    yRange: [-20, 20],
    delay: 0,
  },
  {
    colClass: "lg:col-span-5 lg:self-end",
    aspectClass: "aspect-[4/3]",
    sizes: "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 42vw",
    wipe: "right",
    yRange: [18, -18],
    delay: 0.08,
  },
  {
    colClass: "lg:col-span-5 lg:self-end",
    aspectClass: "aspect-[4/3]",
    sizes: "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 42vw",
    wipe: "left",
    yRange: [-18, 18],
    delay: 0.06,
  },
  {
    colClass: "lg:col-span-7",
    aspectClass: "aspect-[16/10]",
    sizes: "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 58vw",
    wipe: "bottom",
    yRange: [20, -20],
    delay: 0.1,
  },
  {
    colClass: "lg:col-span-6",
    aspectClass: "aspect-[16/11]",
    sizes: "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 50vw",
    wipe: "right",
    yRange: [-18, 18],
    delay: 0.08,
  },
  {
    colClass: "lg:col-span-6",
    aspectClass: "aspect-[16/11]",
    sizes: "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 50vw",
    wipe: "left",
    yRange: [18, -18],
    delay: 0.12,
  },
] as const;

export function FeaturesBento() {
  const { properties } = useProperties({ refreshOnFocus: true });
  const sectionRef = useRef<HTMLElement>(null);

  const galleryProperties = useMemo(() => {
    return getRecentProperties(properties, 6);
  }, [properties]);

  if (galleryProperties.length === 0) {
    return null;
  }

  return (
    <section
      ref={sectionRef}
      aria-labelledby="bento-features-heading"
      className="relative w-full bg-background px-5 py-16 sm:px-8 sm:py-24 lg:px-14 lg:py-28"
    >
      <SectionMasthead
        id="bento-features-heading"
        title="Signature Spaces"
        description="Six recent architectural studies presented at varied scales and proportions."
        railRef={sectionRef}
      />

      <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 sm:gap-x-7 sm:gap-y-12 lg:grid-cols-12 lg:gap-x-8 lg:gap-y-14">
        {galleryProperties.map((item, index) => {
          const slot = GALLERY_WALL_SLOTS[index % GALLERY_WALL_SLOTS.length];
          const coverImage =
            (Array.isArray(item.images) && item.images[0]) ||
            item.image ||
            "/images/canadian-wooden-house.jpg";
          const region = extractRegionLabel(item.location) || "Canada";

          return (
            <div key={item.id} className={cn("min-w-0", slot.colClass)}>
              <article className="group flex flex-col">
                <ClipWipeFrame
                  direction={slot.wipe}
                  delay={slot.delay}
                  duration={0.9}
                  scaleFrom={1.06}
                  className={cn(
                    "relative w-full overflow-hidden rounded-xs bg-muted",
                    slot.aspectClass
                  )}
                  innerClassName="h-full w-full"
                >
                  <Link
                    href={`/properties/${item.id}`}
                    className="relative block h-full w-full focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
                  >
                    <MotionParallax
                      yRange={[slot.yRange[0] * 0.65, slot.yRange[1] * 0.65]}
                      className="relative h-full w-full scale-[1.08]"
                    >
                      <motion.div
                        initial="rest"
                        whileHover="hover"
                        className="relative h-full w-full overflow-hidden"
                      >
                        <motion.div
                          variants={ARCH_MEDIA_ZOOM_VARIANTS}
                          className="relative h-full w-full"
                        >
                          <Image
                            src={coverImage}
                            alt={item.title}
                            fill
                            sizes={slot.sizes}
                            unoptimized={
                              coverImage.startsWith("data:") ||
                              coverImage.startsWith("blob:")
                            }
                            className="object-cover object-center"
                          />
                        </motion.div>
                      </motion.div>
                    </MotionParallax>
                  </Link>
                </ClipWipeFrame>

                <div className="mt-4 flex items-baseline justify-between gap-4 border-t border-border/70 pt-3">
                  <div className="min-w-0">
                    <h3 className="truncate font-heading text-xl font-normal tracking-[-0.015em] text-foreground transition-colors group-hover:text-accent sm:text-2xl">
                      <Link href={`/properties/${item.id}`}>{item.title}</Link>
                    </h3>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {region}
                    </p>
                  </div>
                  <MotionLink
                    href={`/properties/${item.id}`}
                    aria-label={`Open ${item.title}`}
                    initial="rest"
                    whileHover="hover"
                    whileFocus="hover"
                    className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-foreground hover:text-accent"
                  >
                    <span className="tabular-nums">{item.formattedPrice}</span>
                    <ArchArrow>
                      <ArrowUpRight className="size-3.5" />
                    </ArchArrow>
                  </MotionLink>
                </div>
              </article>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default FeaturesBento;
