"use client";

import Link from "next/link";
import { MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionHeader } from "@/components/common";
import { PropertiesExplorerMap } from "@/components/maps";
import type { Property } from "@/types";
import { cn } from "@/lib/utils";

export interface PropertiesMapSectionProps {
  id?: string;
  properties?: Property[];
  onInquire?: (property: Property) => void;
  onResetFilters?: () => void;
  showSearchAndPurpose?: boolean;
  showViewAllButton?: boolean;
  className?: string;
}

export function PropertiesMapSection({
  id = "locations-map",
  properties,
  onInquire,
  onResetFilters,
  showSearchAndPurpose = true,
  showViewAllButton = true,
  className,
}: PropertiesMapSectionProps) {
  return (
    <section
      id={id}
      className={cn(
        "mx-auto max-w-7xl scroll-mt-24 px-4 py-12 sm:px-6 sm:py-20 lg:px-8",
        className
      )}
    >
      <SectionHeader
        align="between"
        badge="Interactive Location Map"
        badgeIcon={<MapPin className="size-3.5" />}
        title="Explore Estates by Location"
        description="Browse every listed property on the map. Jump to any city or neighborhood and click a marker to inspect the residence."
        action={
          showViewAllButton ? (
            <Button
              className="max-sm:hidden"
              size="sm"
              variant="secondary"
              render={<Link href="/properties" />}
            >
              Browse Full Catalog
            </Button>
          ) : undefined
        }
        className="mb-8"
      />

      <PropertiesExplorerMap
        properties={properties}
        onInquire={onInquire}
        onResetFilters={onResetFilters}
        showSearchAndPurpose={showSearchAndPurpose}
      />
    </section>
  );
}

export default PropertiesMapSection;
