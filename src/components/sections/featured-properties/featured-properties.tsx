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
import { MotionReveal } from "@/components/motion/reveal";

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
    return [...sourceProperties]
      .sort((a, b) => {
        const ta = new Date(a.createdAt || a.updatedAt || 0).getTime() || 0;
        const tb = new Date(b.createdAt || b.updatedAt || 0).getTime() || 0;
        return tb - ta;
      })
      .slice(0, 6);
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
              {properties.map((property) => (
                <CarouselItem
                  className="basis-[90%] sm:basis-1/2 lg:basis-1/3"
                  key={property.id}
                >
                  <div className="h-full p-2">
                    <PropertyCard
                      property={property}
                      onInquire={(prop) => setSelectedProperty(prop)}
                      enableImageDrag={false}
                      priority={false}
                      className="h-full"
                    />
                  </div>
                </CarouselItem>
              ))}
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
