"use client";

import dynamic from "next/dynamic";
import type { Property } from "@/types";

const DynamicPropertyDetailMap = dynamic(
  () =>
    import("@/components/maps/property-detail-map").then(
      (mod) => mod.PropertyDetailMap
    ),
  {
    ssr: false,
    loading: () => (
      <div className="space-y-4">
        <div className="h-14 w-full animate-pulse rounded-[4px] bg-secondary/70" />
        <div className="h-[340px] w-full animate-pulse rounded-[2px] border border-border bg-secondary sm:h-[400px]" />
      </div>
    ),
  }
);

export function LazyPropertyDetailMap({ property }: { property: Property }) {
  return <DynamicPropertyDetailMap property={property} />;
}
