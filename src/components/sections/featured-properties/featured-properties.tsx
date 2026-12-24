"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, Bookmark } from "lucide-react";
import { useInView } from "motion/react";
import {
  Carousel,
  type CarouselApi,
  CarouselContent,
  CarouselItem,
} from "@/components/ui/carousel";
import { toast } from "@/components/ui/sonner";
import { useProperties } from "@/hooks";
import { useVisitorPreferences } from "@/lib/visitor-preferences";
import { getRecentProperties } from "@/lib/recommendations";
import {
  ClipWipeFrame,
  MaskLineReveal,
  SectionScrollRail,
  TextRollLabel,
} from "@/components/motion/scroll-choreography";
import { cn } from "@/lib/utils";
import type { Property } from "@/types";

const LazyPropertyInquiryModal = dynamic(
  () =>
    import("@/components/properties/property-inquiry-modal").then(
      (mod) => mod.PropertyInquiryModal
    ),
  { ssr: false }
);

interface FeaturedPropertiesProps {
  properties?: Property[];
}

export function FeaturedProperties({
  properties: propList,
}: FeaturedPropertiesProps) {
  const { properties: sourceProperties } = useProperties({
    externalProperties: propList,
    refreshOnFocus: true,
  });

  const properties = useMemo(() => {
    return getRecentProperties(sourceProperties, 6);
  }, [sourceProperties]);

  const { savedIds, toggleSaved } = useVisitorPreferences();
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const isTrackInView = useInView(trackRef, { once: true, amount: "some" });
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(
    null
  );
  const [api, setApi] = useState<CarouselApi>();
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!api) return;
    const sync = () => setActiveIndex(api.selectedScrollSnap());
    sync();
    api.on("select", sync);
    api.on("reInit", sync);
    return () => {
      api.off("select", sync);
      api.off("reInit", sync);
    };
  }, [api]);

  const handleToggleSave = (property: Property) => {
    const res = toggleSaved(property.id);
    toast(res.saved ? "Saved to shortlist" : "Removed from saved homes", {
      description: property.title,
    });
  };

  return (
    <section
      ref={sectionRef}
      id="residences"
      aria-labelledby="featured-residences-heading"
      className="monograph-dark relative w-full overflow-x-clip px-5 py-16 sm:px-8 sm:py-24 lg:px-14 lg:py-28"
    >
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-10">
        {/* Sticky Left Monograph Column */}
        <div className="flex flex-col justify-between gap-10 lg:col-span-4 lg:pr-4">
          <div className="space-y-6 lg:sticky lg:top-32">
            <MaskLineReveal>
              <h2
                id="featured-residences-heading"
                className="font-heading text-[clamp(2.75rem,5vw,4.85rem)] leading-[0.9] font-light tracking-[-0.025em] text-[#f5f4f0]"
              >
                Featured
                <br />
                Residences
              </h2>
            </MaskLineReveal>

            <p className="max-w-[32ch] text-[15px] leading-relaxed text-[#a8a69e]">
              Private homes open for acquisition and seasonal lease across
              Canada, selected for proportion, timber craft, and light.
            </p>

            <div className="flex flex-wrap items-center gap-6 pt-2">
              <Link
                href="/properties"
                className="arch-link-draw--rest arch-arrow-trigger arch-roll-trigger inline-flex items-center gap-2 text-xs font-medium tracking-wide text-[#f5f4f0] hover:text-[#f0c446]"
              >
                <TextRollLabel>View all residences</TextRollLabel>
                <ArrowUpRight className="arch-arrow-icon size-3.5" />
              </Link>
            </div>

            {properties.length > 0 && (
              <div className="space-y-4 pt-6">
                <SectionScrollRail
                  targetRef={sectionRef}
                  className="bg-white/15"
                />
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => api?.scrollPrev()}
                      aria-label="Previous residence"
                      className="flex size-10 cursor-pointer items-center justify-center rounded-xs border border-white/20 text-[#f5f4f0] transition-colors hover:border-[#f0c446] hover:text-[#f0c446] focus-visible:ring-2 focus-visible:ring-[#f0c446] focus-visible:outline-none active:scale-95"
                    >
                      <ArrowLeft className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => api?.scrollNext()}
                      aria-label="Next residence"
                      className="flex size-10 cursor-pointer items-center justify-center rounded-xs border border-white/20 text-[#f5f4f0] transition-colors hover:border-[#f0c446] hover:text-[#f0c446] focus-visible:ring-2 focus-visible:ring-[#f0c446] focus-visible:outline-none active:scale-95"
                    >
                      <ArrowRight className="size-4" />
                    </button>
                  </div>

                  <span className="text-sm font-medium text-[#f5f4f0] tabular-nums">
                    {activeIndex + 1}
                    <span className="text-[#a8a69e]">
                      {" "}
                      / {properties.length}
                    </span>
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Oversized Filmstrip Showcase */}
        <div ref={trackRef} className="min-w-0 lg:col-span-8">
          {properties.length === 0 ? (
            <div className="border-y border-white/15 py-16 text-center">
              <p className="text-sm text-[#a8a69e]">
                No residences are currently published.
              </p>
            </div>
          ) : (
            <Carousel
              setApi={setApi}
              opts={{ loop: properties.length > 1, align: "start" }}
              className="w-full"
            >
              <CarouselContent className="-ml-4 sm:-ml-6">
                {properties.map((property, index) => {
                  const coverImage =
                    (Array.isArray(property.images) && property.images[0]) ||
                    property.image ||
                    "/images/canadian-wooden-house.jpg";
                  const isSaved = savedIds.includes(property.id);

                  return (
                    <CarouselItem
                      key={property.id}
                      className="basis-full pl-4 sm:basis-1/2 sm:pl-6"
                    >
                      <ClipWipeFrame
                        direction="bottom"
                        active={isTrackInView}
                        delay={index < 2 ? index * 0.09 : 0}
                        duration={0.85}
                        scaleFrom={1.04}
                        className="h-full"
                        innerClassName="flex h-full flex-col"
                      >
                        <article className="group flex h-full flex-col">
                          <div className="relative overflow-hidden rounded-xs bg-white/5">
                            <Link
                              href={`/properties/${property.id}`}
                              className="relative block aspect-[4/5] w-full overflow-hidden focus-visible:ring-2 focus-visible:ring-[#f0c446] focus-visible:outline-none"
                            >
                              <Image
                                src={coverImage}
                                alt={property.title}
                                fill
                                sizes="(max-width: 640px) 88vw, (max-width: 1024px) 56vw, 38vw"
                                unoptimized={
                                  coverImage.startsWith("data:") ||
                                  coverImage.startsWith("blob:")
                                }
                                className="arch-media-zoom object-cover object-center"
                              />
                              <div
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/45 via-transparent to-transparent"
                              />
                            </Link>

                            <button
                              type="button"
                              onClick={() => handleToggleSave(property)}
                              aria-label={
                                isSaved
                                  ? `Remove ${property.title} from saved homes`
                                  : `Save ${property.title}`
                              }
                              className={cn(
                                "absolute top-3.5 right-3.5 z-10 flex size-9 cursor-pointer items-center justify-center rounded-xs border border-white/25 bg-black/55 text-white backdrop-blur-md transition-colors hover:border-[#f0c446] hover:text-[#f0c446] active:scale-90",
                                isSaved && "border-[#f0c446] text-[#f0c446]"
                              )}
                            >
                              <Bookmark
                                className={cn(
                                  "size-4",
                                  isSaved && "fill-current"
                                )}
                              />
                            </button>
                          </div>

                          <div className="flex flex-1 flex-col justify-between border-b border-white/15 pt-5 pb-6">
                            <div className="space-y-2">
                              <div className="flex items-baseline justify-between gap-4">
                                <h3 className="truncate font-heading text-2xl font-normal tracking-[-0.015em] text-[#f5f4f0] transition-colors group-hover:text-[#f0c446] sm:text-3xl">
                                  <Link href={`/properties/${property.id}`}>
                                    {property.title}
                                  </Link>
                                </h3>
                                <span className="shrink-0 text-sm font-medium text-[#f0c446] tabular-nums sm:text-base">
                                  {property.formattedPrice}
                                </span>
                              </div>
                              <p className="truncate text-sm text-[#a8a69e]">
                                {property.location}
                              </p>
                            </div>

                            <div className="mt-5 flex items-center justify-between gap-4 text-xs text-[#a8a69e]">
                              <span className="tabular-nums">
                                {property.bhk} BHK · {property.homeAreaSqM} m²
                              </span>
                              <Link
                                href={`/properties/${property.id}`}
                                className="arch-arrow-trigger inline-flex items-center gap-1.5 font-medium text-[#f5f4f0] transition-colors hover:text-[#f0c446]"
                              >
                                <span>Inspect plate</span>
                                <ArrowUpRight className="arch-arrow-icon size-3.5" />
                              </Link>
                            </div>
                          </div>
                        </article>
                      </ClipWipeFrame>
                    </CarouselItem>
                  );
                })}
              </CarouselContent>
            </Carousel>
          )}
        </div>
      </div>

      {selectedProperty && (
        <LazyPropertyInquiryModal
          property={selectedProperty}
          onClose={() => setSelectedProperty(null)}
        />
      )}
    </section>
  );
}

export default FeaturedProperties;
