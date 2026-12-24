"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { MapPin } from "lucide-react";
import { SectionHeader } from "@/components/common";
import { EditorialLink } from "@/components/common/editorial-links";
import { SectionMasthead } from "@/components/common/section-masthead";
import { HairlineRule } from "@/components/motion/hairline-rule";
import { ScrollApertureFrame } from "@/components/motion/clip-wipe-frame";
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
          ? "rounded-lg border border-border/80"
          : "border-y border-border"
      )}
    >
      {!compact && (
        <div className="w-full border-b border-border px-5 py-5 sm:px-8 lg:px-14">
          <div className="h-9 w-64 animate-pulse rounded-lg bg-secondary" />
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
      <div className="w-full px-5 sm:px-8 lg:px-14">
        {compact ? (
          <SectionMasthead
            title="Locations Atlas"
            description="Select any pinned residence to inspect its architectural dossier, setting, and local context."
            action={
              showViewAllButton ? (
                <EditorialLink href="/properties">Explore all</EditorialLink>
              ) : undefined
            }
            className="mb-10 sm:mb-10 lg:mb-10"
          />
        ) : (
          <div className="mb-10 space-y-6">
            <SectionHeader
              align="between"
              badge="Locations"
              badgeIcon={<MapPin className="size-3.5" />}
              title="Explore by Setting &amp; Site"
              description="Select a pinned site on the map to open the residence dossier."
              action={
                showViewAllButton ? (
                  <EditorialLink
                    href="/properties"
                    className="hidden sm:inline-flex"
                  >
                    View Full Catalog
                  </EditorialLink>
                ) : undefined
              }
            />
            <HairlineRule orientation="horizontal" origin="left" />
          </div>
        )}
      </div>

      <ScrollApertureFrame
        radiusPx={compact ? 4 : 0}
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
      </ScrollApertureFrame>
    </section>
  );
}

export default PropertiesMapSection;
