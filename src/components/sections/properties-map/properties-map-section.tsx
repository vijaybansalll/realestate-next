"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { MapPin } from "lucide-react";
import { SectionHeader } from "@/components/common";
import { MotionReveal } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";
import type { Property, PropertyFilters } from "@/types";

const LazyPropertiesExplorerMap = dynamic(
  () =>
    import("@/components/maps/properties-explorer-map").then(
      (mod) => mod.PropertiesExplorerMap
    ),
  {
    ssr: false,
    loading: () => <MapSectionSkeleton />,
  }
);

function MapSectionSkeleton({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={cn(
        "w-full overflow-hidden bg-card",
        compact
          ? "rounded-[4px] border border-border/80"
          : "border-y border-border"
      )}
    >
      {!compact && (
        <div className="w-full border-b border-border px-5 py-5 sm:px-8 lg:px-14">
          <div className="h-9 w-64 animate-pulse rounded-[4px] bg-secondary" />
        </div>
      )}
      <div className="flex h-[clamp(26rem,58vh,38rem)] w-full animate-pulse items-center justify-center bg-secondary">
        <span className="text-xs text-muted-foreground">
          Loading interactive map...
        </span>
      </div>
    </div>
  );
}

export interface PropertiesMapSectionProps {
  id?: string;
  properties?: Property[];
  catalogFilters?: PropertyFilters;
  onResetFilters?: () => void;
  onWidenBudget?: () => void;
  onExpandArea?: () => void;
  onRelaxFilters?: () => void;
  canWidenBudget?: boolean;
  canExpandArea?: boolean;
  showSearchAndPurpose?: boolean;
  showViewAllButton?: boolean;
  showPropertyList?: boolean;
  compact?: boolean;
  eager?: boolean;
  className?: string;
}

export function PropertiesMapSection({
  id = "locations-map",
  properties,
  catalogFilters,
  onResetFilters,
  onWidenBudget,
  onExpandArea,
  onRelaxFilters,
  canWidenBudget = false,
  canExpandArea = false,
  showSearchAndPurpose = true,
  showViewAllButton = true,
  showPropertyList = true,
  compact = false,
  eager = false,
  className,
}: PropertiesMapSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [shouldLoadMap, setShouldLoadMap] = useState(eager);

  useEffect(() => {
    if (eager || shouldLoadMap) return;

    if (
      typeof window !== "undefined" &&
      (window.location.hash === `#${id}` ||
        typeof IntersectionObserver === "undefined")
    ) {
      const idRaf = window.requestAnimationFrame(() => setShouldLoadMap(true));
      return () => window.cancelAnimationFrame(idRaf);
    }

    const node = sectionRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoadMap(true);
          observer.disconnect();
        }
      },
      { rootMargin: "500px 0px" }
    );
    observer.observe(node);

    return () => observer.disconnect();
  }, [eager, id, shouldLoadMap]);

  return (
    <section
      ref={sectionRef}
      id={id}
      className={cn(
        "relative isolate z-0 w-full scroll-mt-24 py-20 sm:py-28",
        className
      )}
    >
      <MotionReveal className="w-full px-5 sm:px-8 lg:px-14">
        {compact ? (
          <div className="mb-8 flex items-baseline justify-between gap-4">
            <h2 className="font-heading text-3xl font-normal tracking-tight text-foreground sm:text-4xl">
              Locations
            </h2>
            {showViewAllButton && (
              <Link
                href="/properties"
                className="text-xs font-medium text-foreground underline underline-offset-4 hover:text-accent"
              >
                Explore all
              </Link>
            )}
          </div>
        ) : (
          <SectionHeader
            align="between"
            badge="Locations"
            badgeIcon={<MapPin className="size-3.5" />}
            title="Explore by Setting &amp; Site"
            description="Select a pinned site on the map to open the residence dossier."
            action={
              showViewAllButton ? (
                <Link
                  href="/properties"
                  className="hidden text-xs font-medium text-foreground underline underline-offset-4 hover:text-accent sm:inline-block"
                >
                  View Full Catalog
                </Link>
              ) : undefined
            }
            className="mb-10"
          />
        )}
      </MotionReveal>

      <MotionReveal
        delay={0.08}
        className={compact ? "w-full px-5 sm:px-8 lg:px-14" : "w-full"}
      >
        {eager || shouldLoadMap ? (
          <LazyPropertiesExplorerMap
            properties={properties}
            catalogFilters={catalogFilters}
            onResetFilters={onResetFilters}
            onWidenBudget={onWidenBudget}
            onExpandArea={onExpandArea}
            onRelaxFilters={onRelaxFilters}
            canWidenBudget={canWidenBudget}
            canExpandArea={canExpandArea}
            showSearchAndPurpose={showSearchAndPurpose}
            showPropertyList={showPropertyList}
            compact={compact}
          />
        ) : (
          <MapSectionSkeleton compact={compact} />
        )}
      </MotionReveal>
    </section>
  );
}

export default PropertiesMapSection;
