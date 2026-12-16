import {
  Trees,
  Utensils,
  Train,
  GraduationCap,
  ShoppingBag,
  Stethoscope,
  Compass,
} from "lucide-react";
import type { NearbyPoi, NearbyPoiCategory, Property } from "@/types";
import { MotionStagger, MotionStaggerItem } from "@/components/motion/reveal";
import { getEffectiveNearbyPois } from "@/lib/freshness";

const CATEGORY_ICON: Record<NearbyPoiCategory, typeof Trees> = {
  Parks: Trees,
  Dining: Utensils,
  Transit: Train,
  Schools: GraduationCap,
  Shopping: ShoppingBag,
  Healthcare: Stethoscope,
};

export function PropertyNearbyPois({ property }: { property: Property }) {
  const pois: NearbyPoi[] = getEffectiveNearbyPois(property);

  return (
    <div className="space-y-5">
      <div>
        <span className="text-[11px] font-medium tracking-[0.18em] text-muted-foreground uppercase">
          Surrounding Setting
        </span>
        <h3 className="mt-0.5 font-heading text-xl font-normal tracking-tight text-foreground sm:text-2xl">
          Nearby Points of Interest
        </h3>
      </div>

      <MotionStagger
        stagger={0.045}
        className="grid grid-cols-1 gap-x-10 divide-y divide-border sm:grid-cols-2"
      >
        {pois.map((poi, idx) => {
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
    </div>
  );
}
