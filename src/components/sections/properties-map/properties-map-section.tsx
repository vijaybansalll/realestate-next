"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { SectionHeader } from "@/components/common";
import {
  HairlineRule,
  MaskLineReveal,
  ScrollApertureFrame,
  TextRollLabel,
} from "@/components/motion/scroll-choreography";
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
          <div className="mb-10 space-y-6">
            <div className="grid grid-cols-1 items-end gap-5 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <MaskLineReveal>
                  <h2 className="font-heading text-[clamp(2.75rem,5.2vw,5rem)] leading-[0.9] font-light tracking-[-0.025em] text-foreground">
                    Locations Atlas
                  </h2>
                </MaskLineReveal>
              </div>
              <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end lg:col-span-5 lg:col-start-8">
                <p className="max-w-[34ch] text-[15px] leading-relaxed text-muted-foreground">
                  Select any pinned residence to inspect its architectural
                  dossier, setting, and local context.
                </p>
                {showViewAllButton && (
                  <Link
                    href="/properties"
                    className="arch-link-draw--rest arch-arrow-trigger arch-roll-trigger inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-foreground hover:text-accent"
                  >
                    <TextRollLabel>Explore all</TextRollLabel>
                    <ArrowUpRight className="arch-arrow-icon size-3.5" />
                  </Link>
                )}
              </div>
            </div>
            <HairlineRule orientation="horizontal" origin="left" />
          </div>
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
                  <Link
                    href="/properties"
                    className="arch-link-draw--rest arch-arrow-trigger arch-roll-trigger hidden items-center gap-1.5 text-xs font-medium text-foreground hover:text-accent sm:inline-flex"
                  >
                    <TextRollLabel>View Full Catalog</TextRollLabel>
                    <ArrowUpRight className="arch-arrow-icon size-3.5" />
                  </Link>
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
