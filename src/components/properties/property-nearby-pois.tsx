"use client";

import { useMemo, useState } from "react";
import {
  Trees,
  Utensils,
  Train,
  GraduationCap,
  ShoppingBag,
  Stethoscope,
  Compass,
  Info,
} from "lucide-react";
import type { NearbyPoi, NearbyPoiCategory, Property } from "@/types";
import { MotionStagger, MotionStaggerItem } from "@/components/motion/reveal";
import { getEffectiveNearbyPois } from "@/lib/freshness";
import { cn } from "@/lib/utils";

const CATEGORY_ICON: Record<NearbyPoiCategory, typeof Trees> = {
  Parks: Trees,
  Dining: Utensils,
  Transit: Train,
  Schools: GraduationCap,
  Shopping: ShoppingBag,
  Healthcare: Stethoscope,
};

export function PropertyNearbyPois({ property }: { property: Property }) {
  const pois: NearbyPoi[] = useMemo(
    () => getEffectiveNearbyPois(property),
    [property]
  );
  const [categoryFilter, setCategoryFilter] = useState<
    "all" | NearbyPoiCategory
  >("all");

  const categories = useMemo(() => {
    const present = Array.from(new Set(pois.map((p) => p.category)));
    return present;
  }, [pois]);

  const filteredPois = useMemo(() => {
    if (categoryFilter === "all") return pois;
    return pois.filter((p) => p.category === categoryFilter);
  }, [categoryFilter, pois]);

  const hasCustomPois = Boolean(
    property.nearbyPointsOfInterest && property.nearbyPointsOfInterest.length > 0
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="text-[11px] font-medium tracking-[0.18em] text-muted-foreground uppercase">
            Surrounding Setting
          </span>
          <h3 className="mt-0.5 font-heading text-xl font-normal tracking-tight text-foreground sm:text-2xl">
            Nearby Schools, Transit &amp; Essentials
          </h3>
        </div>

        <span className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-[10px] font-medium text-muted-foreground">
          <Info className="size-3 text-accent" />
          Source: {hasCustomPois ? "OpenStreetMap / Admin Curated" : "Regional Benchmark Data"}
        </span>
      </div>

      {/* Category Quick Filter Pills */}
      {categories.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter("all")}
            className={cn(
              "cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
              categoryFilter === "all"
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:text-foreground"
            )}
          >
            All ({pois.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={cn(
                "cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                categoryFilter === cat
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      <MotionStagger
        stagger={0.045}
        className="grid grid-cols-1 gap-x-10 divide-y divide-border sm:grid-cols-2"
      >
        {filteredPois.map((poi, idx) => {
          const Icon = CATEGORY_ICON[poi.category] || Compass;
          return (
            <MotionStaggerItem
              key={`${poi.name}-${idx}`}
              y={10}
              scale={1}
              className="flex items-start justify-between gap-3 py-3.5"
            >
              <div className="flex items-start gap-3">
                <Icon className="mt-2 size-4 shrink-0 text-muted-foreground" />
                <div>
                  <span className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                    {poi.category}
                  </span>
                  <p className="text-xs font-medium text-foreground">
                    {poi.name}
                  </p>
                  {poi.travelTime && (
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {poi.travelTime}
                    </p>
                  )}
                </div>
              </div>
              <span className="shrink-0 text-xs font-medium text-muted-foreground tabular-nums">
                {poi.distance}
              </span>
            </MotionStaggerItem>
          );
        })}
      </MotionStagger>

      <p className="text-[11px] text-muted-foreground">
        Distances and travel times are approximate off-peak estimates from the
        property coordinates and may vary by traffic conditions.
      </p>
    </div>
  );
}
