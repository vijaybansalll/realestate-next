"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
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
import { EditorialLink } from "@/components/common/editorial-links";
import { StaggerTitle } from "@/components/motion/stagger-title";
import { MorphNumber } from "@/components/motion/morph-text";
import { FeaturedPropertySlide } from "./featured-property-slide";
import type { Property } from "@/types";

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

  const properties = useMemo(
    () => getRecentProperties(sourceProperties, 6),
    [sourceProperties]
  );

  const { savedIds, toggleSaved } = useVisitorPreferences();
  const trackRef = useRef<HTMLDivElement>(null);
  const isTrackInView = useInView(trackRef, { once: true, amount: "some" });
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
      id="residences"
      aria-labelledby="featured-residences-heading"
      className="monograph-dark relative w-full scroll-mt-20 overflow-x-clip px-5 py-10 sm:px-8 sm:py-12 lg:px-14 lg:py-12"
    >
      <div className="mx-auto max-w-[1440px]">
        {/* Clean Full-Width Architectural Header Bar */}
        <div className="flex flex-col justify-between gap-4 border-b border-white/15 pb-4 lg:flex-row lg:items-end">
          <div>
            <StaggerTitle
              as="h2"
              id="featured-residences-heading"
              mode="chars"
              stagger={0.028}
              lines={[{ text: "Featured Residences" }]}
              className="font-heading text-[clamp(2rem,3.6vw,3rem)] leading-[0.96] font-light tracking-[-0.025em] text-[#f5f4f0]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <EditorialLink href="/properties" tone="light">
              View all residences
            </EditorialLink>

            {properties.length > 0 && (
              <div className="flex items-center gap-3">
                <span className="text-xs font-medium text-[#f5f4f0] tabular-nums">
                  <MorphNumber>
                    {String(activeIndex + 1).padStart(2, "0")}
                  </MorphNumber>
                  <span className="text-[#a8a69e]">
                    {" "}
                    / {String(properties.length).padStart(2, "0")}
                  </span>
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => api?.scrollPrev()}
                    aria-label="Previous residence"
                    className="flex size-9 cursor-pointer items-center justify-center rounded-full border border-white/20 text-[#f5f4f0] transition-colors hover:border-[#f0c446] hover:bg-[#f0c446] hover:text-[#0b0b0a] focus-visible:ring-2 focus-visible:ring-[#f0c446] focus-visible:outline-none active:scale-95"
                  >
                    <ArrowLeft className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => api?.scrollNext()}
                    aria-label="Next residence"
                    className="flex size-9 cursor-pointer items-center justify-center rounded-full border border-white/20 text-[#f5f4f0] transition-colors hover:border-[#f0c446] hover:bg-[#f0c446] hover:text-[#0b0b0a] focus-visible:ring-2 focus-visible:ring-[#f0c446] focus-visible:outline-none active:scale-95"
                  >
                    <ArrowRight className="size-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Full-Width Brass Progress Indicator */}
        {properties.length > 0 && (
          <div className="mb-5 h-px w-full overflow-hidden bg-white/10">
            <div
              className="h-full bg-[#f0c446] transition-transform duration-500 ease-out"
              style={{
                transformOrigin: "left center",
                transform: `scaleX(${(activeIndex + 1) / properties.length})`,
              }}
            />
          </div>
        )}

        {/* Spacious 3-Column Gallery Track */}
        <div ref={trackRef} className="w-full">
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
              <CarouselContent className="-ml-5">
                {properties.map((property, index) => (
                  <CarouselItem
                    key={property.id}
                    className="basis-full pl-5 sm:basis-1/2 lg:basis-1/3"
                  >
                    <FeaturedPropertySlide
                      property={property}
                      isSaved={savedIds.includes(property.id)}
                      isVisible={isTrackInView}
                      delay={index < 3 ? index * 0.08 : 0}
                      onToggleSave={handleToggleSave}
                    />
                  </CarouselItem>
                ))}
              </CarouselContent>
            </Carousel>
          )}
        </div>
      </div>
    </section>
  );
}

export default FeaturedProperties;
