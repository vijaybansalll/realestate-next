"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { MapPin } from "lucide-react";
import { SectionHeader } from "@/components/common";
import type { Property } from "@/types";
import { cn } from "@/lib/utils";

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

function MapSectionSkeleton() {
  return (
    <div className="w-full overflow-hidden border-y border-border bg-card">
      <div className="w-full border-b border-border px-5 py-5 sm:px-8 lg:px-14">
        <div className="h-9 w-64 animate-pulse rounded-[4px] bg-secondary" />
      </div>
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
  onResetFilters?: () => void;
  showSearchAndPurpose?: boolean;
  showViewAllButton?: boolean;
  showPropertyList?: boolean;
  eager?: boolean;
  className?: string;
}

export function PropertiesMapSection({
  id = "locations-map",
  properties,
  onResetFilters,
  showSearchAndPurpose = true,
  showViewAllButton = true,
  showPropertyList = true,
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
      </div>

      {eager || shouldLoadMap ? (
        <LazyPropertiesExplorerMap
          properties={properties}
          onResetFilters={onResetFilters}
          showSearchAndPurpose={showSearchAndPurpose}
          showPropertyList={showPropertyList}
        />
      ) : (
        <MapSectionSkeleton />
      )}
    </section>
  );
}

export default PropertiesMapSection;
