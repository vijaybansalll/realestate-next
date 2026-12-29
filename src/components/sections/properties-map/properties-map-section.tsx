"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowUpRight, MapPin } from "lucide-react";
import { EditorialLink } from "@/components/common/editorial-links";
import { MotionPing, MotionPulse } from "@/components/motion/primitives";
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

const MAP_EASE = [0.22, 1, 0.36, 1] as const;

const REGION_SHORTCUTS = [
  { label: "Ontario", href: "/properties?location=ontario" },
  { label: "British Columbia", href: "/properties?location=british-columbia" },
  { label: "Quebec", href: "/properties?location=quebec" },
  { label: "Alberta", href: "/properties?location=alberta" },
] as const;

function MapSectionSkeleton({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={cn(
        "w-full overflow-hidden bg-card",
        compact ? "border-t border-border" : "border-y border-border"
      )}
    >
      {!compact && (
        <div className="w-full border-b border-border px-5 py-4 sm:px-8">
          <MotionPulse className="h-8 w-56 rounded-[4px] bg-secondary" />
        </div>
      )}
      <MotionPulse className="flex h-[clamp(24rem,56vh,34rem)] w-full items-center justify-center bg-secondary">
        <span className="text-xs text-muted-foreground">
          Loading interactive map…
        </span>
      </MotionPulse>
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
  const reducedMotion = Boolean(useReducedMotion());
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
        "relative isolate z-0 w-full scroll-mt-20 border-t border-border bg-background py-14 sm:py-16 lg:py-20",
        className
      )}
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
        {/* Clean Architectural Header */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: "some" }}
          transition={{ duration: 0.6, ease: MAP_EASE }}
          className="flex flex-col justify-between gap-5 pb-6 lg:flex-row lg:items-end lg:pb-8"
        >
          <div>
            <div className="flex items-center gap-2 text-[11px] font-medium tracking-[0.12em] text-accent uppercase">
              <MapPin className="size-3.5" />
              <span>Locations Atlas</span>
            </div>
            <h2 className="mt-2.5 font-heading text-3xl leading-[0.98] font-light tracking-[-0.025em] text-foreground sm:text-4xl lg:text-[3rem]">
              Explore by setting &amp; site
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {compact && (
              <div className="hidden flex-wrap items-center gap-1.5 sm:flex">
                {REGION_SHORTCUTS.map((region) => (
                  <Link
                    key={region.label}
                    href={region.href}
                    className="inline-flex h-8 items-center gap-1 rounded-[4px] border border-border bg-card px-3 text-xs font-medium text-muted-foreground transition-colors hover:border-accent hover:text-foreground"
                  >
                    <span>{region.label}</span>
                    <ArrowUpRight className="size-3 opacity-60" />
                  </Link>
                ))}
              </div>
            )}
            {showViewAllButton && (
              <EditorialLink href="/properties">Explore all</EditorialLink>
            )}
          </div>
        </motion.div>

        {/* Framed Interactive Map Plate */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 18, scale: 0.99 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, amount: "some" }}
          transition={{ duration: 0.72, delay: 0.08, ease: MAP_EASE }}
          className="overflow-hidden rounded-[8px] border border-border bg-card shadow-[0_18px_48px_-24px_rgba(11,11,10,0.16)] dark:shadow-[0_22px_56px_-22px_rgba(0,0,0,0.65)]"
        >
          {/* Minimal status header strip */}
          <div className="flex items-center justify-between border-b border-border/80 bg-secondary/35 px-4 py-2.5 text-[11px] text-muted-foreground sm:px-5">
            <span className="inline-flex items-center gap-2 font-medium text-foreground">
              <span className="relative flex size-2">
                {!reducedMotion && (
                  <MotionPing className="absolute inline-flex h-full w-full rounded-full bg-accent/60" />
                )}
                <span className="relative inline-flex size-2 rounded-full bg-accent" />
              </span>
              Interactive Site Map
            </span>
            <span>Select any pin to open its dossier</span>
          </div>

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
        </motion.div>
      </div>
    </section>
  );
}

export default PropertiesMapSection;
