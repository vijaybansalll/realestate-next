"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { fetchProperties, subscribeToProperties } from "@/lib/supabase";
import { ALL_PROPERTIES } from "@/data";
import type { Property } from "@/types";
import { PropertyCard, PropertyInquiryModal } from "@/components/properties";
import { SectionHeader } from "@/components/common";

interface FeaturedPropertiesProps {
  properties?: Property[];
}

export function FeaturedProperties({
  properties: propList,
}: FeaturedPropertiesProps) {
  const getFeaturedList = (list: Property[]) => {
    const featured = list.filter((p) => Boolean(p.featured));
    return featured.length > 0 ? featured : list;
  };

  const [properties, setProperties] = useState<Property[]>(() => {
    if (propList) return propList;
    // Keep server and first client render identical; browser cache updates in the effect.
    return getFeaturedList(ALL_PROPERTIES);
  });
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(
    null
  );

  useEffect(() => {
    if (!propList) {
      let isMounted = true;
      fetchProperties().then((res) => {
        if (isMounted && res.data) {
          setProperties(getFeaturedList(res.data));
        }
      });

      // Reactive update: update carousel cards when properties are added, edited, or deleted
      const unsubscribe = subscribeToProperties((updatedList) => {
        if (isMounted) {
          setProperties(getFeaturedList(updatedList));
        }
      });

      const handleFocus = () => {
        fetchProperties().then((res) => {
          if (isMounted && res.data) {
            setProperties(getFeaturedList(res.data));
          }
        });
      };
      window.addEventListener("focus", handleFocus);

      return () => {
        isMounted = false;
        unsubscribe();
        window.removeEventListener("focus", handleFocus);
      };
    }
  }, [propList]);

  return (
    <section
      id="residences"
      className="w-full px-5 py-16 sm:px-8 sm:py-24 lg:px-14"
    >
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

      {properties.length === 0 ? (
        <div className="mt-8 border-y border-border/70 py-12 text-center">
          <p className="text-sm text-muted-foreground">
            No residences are currently published.
          </p>
        </div>
      ) : (
        <Carousel
          className="mt-10 w-full"
          opts={{ loop: properties.length > 1, align: "start" }}
        >
          <CarouselContent>
            {properties.map((property) => (
              <CarouselItem
                className="basis-[90%] sm:basis-1/2"
                key={property.id}
              >
                <div className="h-full p-2">
                  <PropertyCard
                    property={property}
                    onInquire={(prop) => setSelectedProperty(prop)}
                    enableImageDrag={false}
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
      )}

      {/* Property Inquiry Sheet Modal */}
      <PropertyInquiryModal
        property={selectedProperty}
        onClose={() => setSelectedProperty(null)}
      />
    </section>
  );
}

export default FeaturedProperties;
