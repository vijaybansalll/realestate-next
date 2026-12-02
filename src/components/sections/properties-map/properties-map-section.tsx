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
  onResetFilters?: () => void;
  showSearchAndPurpose?: boolean;
  showViewAllButton?: boolean;
  className?: string;
}

export function PropertiesMapSection({
  id = "locations-map",
  properties,
  onResetFilters,
  showSearchAndPurpose = true,
  showViewAllButton = true,
  className,
}: PropertiesMapSectionProps) {
  return (
    <section
      id={id}
      className={cn("w-full scroll-mt-24 py-12 sm:py-20", className)}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          align="between"
          badge="Interactive Location Map"
          badgeIcon={<MapPin className="size-3.5" />}
          title="Explore Estates by Location"
          description="Browse every listed property on the full-width map. Filter by region and click any pinned property to open its details page."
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
      </div>

      <PropertiesExplorerMap
        properties={properties}
        onResetFilters={onResetFilters}
        showSearchAndPurpose={showSearchAndPurpose}
      />
    </section>
  );
}

export default PropertiesMapSection;
