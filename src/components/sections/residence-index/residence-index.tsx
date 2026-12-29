"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowUpRight, BedDouble, MapPin, Maximize2 } from "lucide-react";
import { useProperties } from "@/hooks";
import { extractRegionLabel } from "@/lib/geo";
import { EditorialLink } from "@/components/common/editorial-links";
import { SectionMasthead } from "@/components/common/section-masthead";
import { MorphBlur, MorphNumber } from "@/components/motion/morph-text";
import { cn } from "@/lib/utils";
import type { Property } from "@/types";

type LedgerFilter = "all" | "buy" | "rent";

const LEDGER_EASE = [0.22, 1, 0.36, 1] as const;

export function ResidenceIndex({
  properties: propList,
}: {
  properties?: Property[];
}) {
  const { properties: sourceProperties } = useProperties({
    externalProperties: propList,
    refreshOnFocus: true,
  });

  const [filter, setFilter] = useState<LedgerFilter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const reducedMotion = Boolean(useReducedMotion());

  const hasRent = useMemo(
    () => sourceProperties.some((p) => p.purpose === "rent"),
    [sourceProperties]
  );

  const filteredRows = useMemo(() => {
    const pool =
      filter === "all"
        ? sourceProperties
        : sourceProperties.filter((p) => (p.purpose ?? "buy") === filter);
    return pool.slice(0, 7);
  }, [sourceProperties, filter]);

  const activeProperty = useMemo(() => {
    if (filteredRows.length === 0) return null;
    return filteredRows.find((p) => p.id === selectedId) ?? filteredRows[0];
  }, [filteredRows, selectedId]);

  if (sourceProperties.length === 0) {
    return null;
  }

  const activeImage =
    activeProperty &&
    ((Array.isArray(activeProperty.images) && activeProperty.images[0]) ||
      activeProperty.image ||
      "/images/canadian-wooden-house.jpg");

  const activeRegion = activeProperty
    ? extractRegionLabel(activeProperty.location) || "Canada"
    : "Canada";

  return (
    <section
      aria-labelledby="residence-index-heading"
      className="relative w-full border-t border-border bg-background px-5 py-16 sm:px-8 sm:py-24 lg:px-14"
    >
      <div className="mx-auto max-w-[1440px]">
        <SectionMasthead
          id="residence-index-heading"
          title="Residence Ledger"
          description="Browse active mandates directly by region, scale, and offering."
          action={
            <EditorialLink href="/properties">Full catalog</EditorialLink>
          }
          className="mb-8 sm:mb-10"
        />

        {/* Purpose filter pills */}
        {hasRent && (
          <div className="mb-6 flex flex-wrap items-center gap-2">
            {(
              [
                { value: "all", label: "All listings" },
                { value: "buy", label: "For sale" },
                { value: "rent", label: "For lease" },
              ] as const
            ).map((option) => {
              const active = filter === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    setFilter(option.value);
                    setSelectedId(null);
                  }}
                  className={cn(
                    "relative h-8 cursor-pointer rounded-full px-3.5 text-xs font-medium transition-colors",
                    active
                      ? "text-accent-foreground"
                      : "border border-border text-muted-foreground hover:text-foreground"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="residence-ledger-filter"
                      transition={{ duration: 0.28, ease: LEDGER_EASE }}
                      className="absolute inset-0 -z-10 rounded-full bg-accent"
                    />
                  )}
                  {option.label}
                </button>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left: Clean interactive editorial rows */}
          <div className="lg:col-span-8">
            <div className="hidden grid-cols-12 gap-4 border-b border-border pb-3 text-[11px] font-medium tracking-[0.06em] text-muted-foreground uppercase sm:grid">
              <span className="col-span-6">Residence</span>
              <span className="col-span-3">Region</span>
              <span className="col-span-3 text-right">Offering</span>
            </div>

            <ul className="divide-y divide-border border-b border-border" role="list">
              <AnimatePresence initial={false}>
                {filteredRows.map((property, idx) => {
                  const isActive = activeProperty?.id === property.id;
                  const region =
                    extractRegionLabel(property.location) || "Canada";
                  const thumb =
                    (Array.isArray(property.images) && property.images[0]) ||
                    property.image ||
                    "/images/canadian-wooden-house.jpg";

                  return (
                    <motion.li
                      layout
                      key={property.id}
                      initial={reducedMotion ? false : { opacity: 0, x: -12 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      exit={reducedMotion ? undefined : { opacity: 0, x: 8 }}
                      viewport={{ once: true, amount: "some" }}
                      transition={{
                        duration: 0.42,
                        delay: Math.min(idx, 5) * 0.045,
                        ease: LEDGER_EASE,
                      }}
                      className="relative"
                    >
                    {isActive && (
                      <motion.span
                        layoutId={
                          reducedMotion ? undefined : "residence-ledger-rail"
                        }
                        transition={{ duration: 0.3, ease: LEDGER_EASE }}
                        aria-hidden="true"
                        className="absolute inset-y-0 left-0 hidden w-[2px] bg-accent lg:block"
                      />
                    )}
                    <Link
                      href={`/properties/${property.id}`}
                      onPointerEnter={() => setSelectedId(property.id)}
                      onFocus={() => setSelectedId(property.id)}
                      className={cn(
                        "group grid grid-cols-12 items-center gap-4 py-4 transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none sm:py-5 lg:pl-4",
                        isActive ? "bg-secondary/35" : "hover:bg-secondary/20"
                      )}
                    >
                      {/* Mobile thumbnail */}
                      <div className="relative col-span-3 aspect-[4/3] overflow-hidden rounded-[4px] bg-muted sm:hidden">
                        <Image
                          src={thumb}
                          alt={property.title}
                          fill
                          sizes="96px"
                          unoptimized={
                            thumb.startsWith("data:") ||
                            thumb.startsWith("blob:")
                          }
                          className="object-cover"
                        />
                      </div>

                      <div className="col-span-9 min-w-0 sm:col-span-6">
                        <div className="flex items-center gap-2">
                          <span
                            className={cn(
                              "truncate font-heading text-xl leading-tight font-normal tracking-[-0.015em] transition-colors sm:text-2xl",
                              isActive
                                ? "text-accent"
                                : "text-foreground group-hover:text-accent"
                            )}
                          >
                            {property.title}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground tabular-nums sm:hidden">
                          {region} · {property.bhk} BHK ·{" "}
                          {property.formattedPrice}
                        </p>
                        <p className="mt-1 hidden text-xs text-muted-foreground tabular-nums sm:block">
                          {property.bhk} BHK · {property.homeAreaSqM} m²
                        </p>
                      </div>

                      <div className="hidden truncate text-sm text-muted-foreground sm:col-span-3 sm:block">
                        {region}
                      </div>

                      <div className="hidden items-center justify-end gap-3 sm:col-span-3 sm:flex">
                        <span className="text-sm font-medium text-foreground tabular-nums">
                          {property.formattedPrice}
                        </span>
                        <ArrowUpRight
                          aria-hidden="true"
                          className={cn(
                            "size-4 shrink-0 transition-transform duration-300",
                            isActive
                              ? "translate-x-0.5 -translate-y-0.5 text-accent"
                              : "text-muted-foreground group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
                          )}
                        />
                      </div>
                    </Link>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          </div>

          {/* Right: Pinned live preview plate (desktop) */}
          <div className="hidden lg:col-span-4 lg:block">
            {activeProperty && activeImage && (
              <div className="sticky top-28 overflow-hidden rounded-[6px] border border-border bg-card">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={activeProperty.id}
                    initial={reducedMotion ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reducedMotion ? undefined : { opacity: 0, y: -8 }}
                    transition={{ duration: 0.3, ease: LEDGER_EASE }}
                  >
                    <Link
                      href={`/properties/${activeProperty.id}`}
                      className="group relative block aspect-[4/3] w-full overflow-hidden bg-muted"
                    >
                      <motion.div
                        initial={reducedMotion ? false : { scale: 1.07 }}
                        animate={{ scale: 1 }}
                        transition={{ duration: 0.65, ease: LEDGER_EASE }}
                        className="relative h-full w-full"
                      >
                        <Image
                          src={activeImage}
                          alt={activeProperty.title}
                          fill
                          sizes="(max-width: 1280px) 33vw, 420px"
                          unoptimized={
                            activeImage.startsWith("data:") ||
                            activeImage.startsWith("blob:")
                          }
                          className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                        />
                      </motion.div>
                    </Link>

                    <div className="p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="truncate font-heading text-2xl leading-tight font-normal tracking-[-0.015em] text-foreground">
                            <MorphBlur>{activeProperty.title}</MorphBlur>
                          </h3>
                          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                            <MapPin className="size-3.5 shrink-0 text-accent" />
                            <span className="truncate">
                              <MorphBlur>{activeRegion}</MorphBlur>
                            </span>
                          </p>
                        </div>
                        <span className="shrink-0 text-sm font-medium text-foreground tabular-nums">
                          <MorphNumber>
                            {activeProperty.formattedPrice}
                          </MorphNumber>
                        </span>
                      </div>

                      <div className="mt-4 flex items-center gap-5 border-t border-border pt-4 text-xs text-muted-foreground tabular-nums">
                        <span className="inline-flex items-center gap-1.5">
                          <BedDouble className="size-3.5 text-foreground/60" />
                          <MorphNumber>{activeProperty.bhk}</MorphNumber> BHK
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Maximize2 className="size-3.5 text-foreground/60" />
                          <MorphNumber>
                            {activeProperty.homeAreaSqM}
                          </MorphNumber>{" "}
                          m²
                        </span>
                      </div>

                      <Link
                        href={`/properties/${activeProperty.id}`}
                        className="mt-5 inline-flex w-full items-center justify-between rounded-[4px] bg-foreground px-4 py-2.5 text-xs font-medium text-background transition-colors hover:bg-accent hover:text-accent-foreground"
                      >
                        <span>View residence</span>
                        <ArrowUpRight className="size-3.5" />
                      </Link>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default ResidenceIndex;
