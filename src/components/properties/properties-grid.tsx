"use client";

import type { Property } from "@/types";
import { PropertyCard } from "./property-card";

export interface PropertiesGridProps {
  properties: Property[];
  onInquire: (property: Property) => void;
  onQuickView?: (property: Property) => void;
}

export function PropertiesGrid({
  properties,
  onInquire,
  onQuickView,
}: PropertiesGridProps) {
  return (
    <div
      id="properties-grid"
      role="region"
      aria-label="Available architectural residences"
      className="grid scroll-mt-24 grid-cols-1 gap-x-8 gap-y-14 md:grid-cols-2 lg:gap-x-12 lg:gap-y-16"
    >
      {properties.map((property) => (
        <PropertyCard
          key={property.id}
          property={property}
          onInquire={onInquire}
          onQuickView={onQuickView}
        />
      ))}
    </div>
  );
}

export default PropertiesGrid;
