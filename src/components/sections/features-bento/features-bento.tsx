"use client";

import { useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { useProperties } from "@/hooks";
import {
  MotionParallax,
  MotionReveal,
  MotionStagger,
  MotionStaggerItem,
} from "@/components/motion/reveal";
import { getRecentProperties } from "@/lib/recommendations";
import { cn } from "@/lib/utils";

const BENTO_SLOT_STYLES = [
  {
    spanClassName:
      "aspect-4/3 sm:col-span-2 sm:aspect-16/10 lg:col-span-2 lg:row-span-2 lg:aspect-auto",
    sizes: "(max-width: 1024px) 100vw, 50vw",
  },
  {
    spanClassName:
      "aspect-4/3 sm:aspect-4/3 lg:col-span-2 lg:row-span-1 lg:aspect-auto",
    sizes: "(max-width: 1024px) 50vw, 50vw",
  },
  {
    spanClassName:
      "aspect-4/3 sm:aspect-4/3 lg:col-span-1 lg:row-span-1 lg:aspect-auto",
    sizes: "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw",
  },
  {
    spanClassName:
      "aspect-4/3 sm:aspect-4/3 lg:col-span-1 lg:row-span-1 lg:aspect-auto",
    sizes: "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw",
  },
  {
    spanClassName:
      "aspect-4/3 sm:aspect-4/3 lg:col-span-2 lg:row-span-1 lg:aspect-auto",
    sizes: "(max-width: 1024px) 50vw, 50vw",
  },
  {
    spanClassName:
      "aspect-4/3 sm:col-span-2 sm:aspect-16/10 lg:col-span-2 lg:row-span-1 lg:aspect-auto",
    sizes: "(max-width: 1024px) 100vw, 50vw",
  },
] as const;

export function FeaturesBento() {
  const { properties } = useProperties({ refreshOnFocus: true });

  const bentoProperties = useMemo(() => {
    return getRecentProperties(properties, 6);
  }, [properties]);

  if (bentoProperties.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="bento-features-heading"
      className="cv-auto w-full px-5 py-16 sm:px-8 sm:py-24 lg:px-14"
    >
      <MotionReveal>
        <h2
          id="bento-features-heading"
          className="mb-8 font-heading text-3xl font-normal tracking-tight text-foreground sm:mb-10 sm:text-4xl"
        >
          Signature Spaces
        </h2>
      </MotionReveal>

      <MotionStagger
        stagger={0.07}
        layout
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:auto-rows-57.5 lg:grid-cols-4"
      >
        {bentoProperties.map((item, index) => {
          const slot = BENTO_SLOT_STYLES[index % BENTO_SLOT_STYLES.length];
          const coverImage =
            (Array.isArray(item.images) && item.images[0]) ||
            item.image ||
            "/images/canadian-wooden-house.jpg";

          return (
            <MotionStaggerItem
              key={item.id}
              layout
              hoverLift
              className={cn("h-full w-full", slot.spanClassName)}
            >
              <Link
                href={`/properties/${item.id}`}
                className="group relative block h-full w-full overflow-hidden rounded-xl border border-border/80 bg-black shadow-sm transition-all duration-300 hover:border-foreground/50 hover:shadow-md focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
              >
                <MotionParallax
                  yRange={[-22, 22]}
                  scaleRange={[1.12, 1.12]}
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
                    className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />
                </MotionParallax>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/80 via-black/15 to-transparent transition-opacity duration-300 group-hover:opacity-90"
                />
                <h3 className="absolute inset-x-0 bottom-0 p-5 font-heading text-xl font-normal tracking-tight text-white sm:p-6 sm:text-2xl">
                  {item.title}
                </h3>
              </Link>
            </MotionStaggerItem>
          );
        })}
      </MotionStagger>
    </section>
  );
}

export default FeaturesBento;
