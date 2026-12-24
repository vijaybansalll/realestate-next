"use client";

import { useMemo, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useProperties } from "@/hooks";
import { extractRegionLabel } from "@/lib/geo";
import { MotionParallax } from "@/components/motion/reveal";
import {
  ClipWipeFrame,
  MaskLineReveal,
  SectionScrollRail,
} from "@/components/motion/scroll-choreography";
import { getRecentProperties } from "@/lib/recommendations";
import { cn } from "@/lib/utils";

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
      <div className="mb-10 space-y-5 sm:mb-12 lg:mb-14">
        <div className="grid grid-cols-1 items-end gap-4 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <MaskLineReveal>
              <h2
                id="bento-features-heading"
                className="font-heading text-[clamp(2.5rem,5vw,4.85rem)] leading-[0.9] font-light tracking-[-0.025em] text-foreground"
              >
                Signature Spaces
              </h2>
            </MaskLineReveal>
          </div>
          <p className="max-w-[38ch] text-sm leading-relaxed text-muted-foreground sm:text-[15px] lg:col-span-4 lg:col-start-9">
            Six recent architectural studies presented at varied scales and
            proportions.
          </p>
        </div>
        <SectionScrollRail targetRef={sectionRef} />
      </div>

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
                      yRange={[slot.yRange[0], slot.yRange[1]]}
                      scaleRange={[1.14, 1.14]}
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
                        className="arch-media-zoom object-cover object-center"
                      />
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
                  <Link
                    href={`/properties/${item.id}`}
                    aria-label={`Open ${item.title}`}
                    className="arch-arrow-trigger inline-flex shrink-0 items-center gap-1 text-xs font-medium text-foreground transition-colors hover:text-accent"
                  >
                    <span className="tabular-nums">{item.formattedPrice}</span>
                    <ArrowUpRight className="arch-arrow-icon size-3.5" />
                  </Link>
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
