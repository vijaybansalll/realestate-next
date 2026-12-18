"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { useProperties } from "@/hooks";
import type { Property } from "@/types";
import { PropertyCard } from "@/components/properties";
import { SectionHeader } from "@/components/common";
import { MotionParallax, MotionReveal } from "@/components/motion/reveal";
import { getRecentProperties } from "@/lib/recommendations";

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

  const [selectedProperty, setSelectedProperty] = useState<Property | null>(
    null
  );

  return (
    <section
      id="residences"
      className="w-full px-5 py-16 sm:px-8 sm:py-24 lg:px-14"
    >
      <MotionReveal>
        <SectionHeader
          align="between"
          badge="Selected Works"
          title="Featured Residences"
          description="Private homes available for acquisition and seasonal lease, selected for material honesty and natural light."
          action={
            <Link
              href="/properties"
              className="hidden text-xs font-medium text-foreground underline underline-offset-4 hover:text-accent sm:inline-block"
            >
              View all residences
            </Link>
          }
        />
      </MotionReveal>

      {properties.length === 0 ? (
        <MotionReveal delay={0.08}>
          <div className="mt-8 border-y border-border/70 py-12 text-center">
            <p className="text-sm text-muted-foreground">
              No residences are currently published.
            </p>
          </div>
        </MotionReveal>
      ) : (
        <MotionReveal delay={0.08}>
          <Carousel
            className="mt-10 w-full"
            opts={{ loop: properties.length > 1, align: "start" }}
          >
            <CarouselContent>
              {properties.map((property, index) => {
                const columnRange: [number, number] =
                  index % 3 === 1
                    ? [28, -24]
                    : index % 3 === 2
                      ? [12, -10]
                      : [18, -14];

                return (
                  <CarouselItem
                    className="basis-[88%] sm:basis-1/2 lg:basis-1/3"
                    key={property.id}
                  >
                    <MotionParallax
                      yRange={columnRange}
                      className="h-full p-1 sm:p-2"
                    >
                      <MotionReveal
                        delay={Math.min(index, 5) * 0.06}
                        y={20}
                        className="h-full"
                      >
                        <PropertyCard
                          property={property}
                          onInquire={(prop) => setSelectedProperty(prop)}
                          enableImageDrag={false}
                          priority={false}
                          parallax
                          className="h-full"
                        />
                      </MotionReveal>
                    </MotionParallax>
                  </CarouselItem>
                );
              })}
            </CarouselContent>
            <div className="mt-6 flex items-center justify-between sm:justify-end">
              <div className="flex items-center justify-end gap-2">
                <CarouselPrevious className="static translate-y-0" />
                <CarouselNext className="static translate-y-0" />
              </div>

              <Link
                href="/properties"
                className="text-xs font-medium text-foreground underline underline-offset-4 hover:text-accent sm:hidden"
              >
                View all residences
              </Link>
            </div>
          </Carousel>
        </MotionReveal>
      )}

      {/* Property Inquiry Sheet Modal */}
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
