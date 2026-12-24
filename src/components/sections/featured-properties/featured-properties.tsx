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
import { SectionScrollRail } from "@/components/motion/scroll-progress";
import { StaggerTitle } from "@/components/motion/stagger-title";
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
  const sectionRef = useRef<HTMLElement>(null);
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
      ref={sectionRef}
      id="residences"
      aria-labelledby="featured-residences-heading"
      className="monograph-dark relative w-full overflow-x-clip px-5 py-16 sm:px-8 sm:py-24 lg:px-14 lg:py-28"
    >
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-10">
        {/* Sticky Left Monograph Column */}
        <div className="flex flex-col justify-between gap-10 lg:col-span-4 lg:pr-4">
          <div className="space-y-6 lg:sticky lg:top-32">
            <StaggerTitle
              as="h2"
              id="featured-residences-heading"
              mode="chars"
              stagger={0.032}
              lines={[{ text: "Featured" }, { text: "Residences" }]}
              className="font-heading text-[clamp(2.75rem,5vw,4.85rem)] leading-[0.9] font-light tracking-[-0.025em] text-[#f5f4f0]"
            />

            <p className="max-w-[32ch] text-[15px] leading-relaxed text-[#a8a69e]">
              Private homes open for acquisition and seasonal lease across
              Canada, selected for proportion, timber craft, and light.
            </p>

            <div className="flex flex-wrap items-center gap-6 pt-2">
              <EditorialLink href="/properties" tone="light">
                View all residences
              </EditorialLink>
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
                {properties.map((property, index) => (
                  <CarouselItem
                    key={property.id}
                    className="basis-full pl-4 sm:basis-1/2 sm:pl-6"
                  >
                    <FeaturedPropertySlide
                      property={property}
                      isSaved={savedIds.includes(property.id)}
                      isVisible={isTrackInView}
                      delay={index < 2 ? index * 0.09 : 0}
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
