"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Bookmark, MapPin, ShieldCheck } from "lucide-react";
import { MOTION_EASE, MOTION_SPRING } from "@/components/motion/reveal";
import type { Property } from "@/types";
import { toast } from "@/components/ui/sonner";
import { useVisitorPreferences } from "@/lib/visitor-preferences";
import { cn } from "@/lib/utils";
import { PropertyCard } from "./property-card";

export interface PropertiesGridProps {
  properties: Property[];
  onInquire: (property: Property) => void;
  onQuickView?: (property: Property) => void;
  layout?: "card" | "list";
}

function PropertiesTable({
  properties,
  onInquire,
}: {
  properties: Property[];
  onInquire: (property: Property) => void;
}) {
  const { savedIds, toggleSaved } = useVisitorPreferences();

  return (
    <div
      id="properties-grid"
      role="region"
      aria-label="Available architectural residences"
      className="scroll-mt-24"
    >
      {/* Mobile Stacked List View */}
      <div className="space-y-3 md:hidden">
        {properties.map((property) => {
          const isSaved = savedIds.includes(property.id);
          const coverImage =
            property.images && property.images.length > 0
              ? property.images[0]
              : property.image;

          return (
            <div
              key={`${property.id}-mobile`}
              className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3.5"
            >
              <div className="flex items-start gap-3">
                <Link
                  href={`/properties/${property.id}`}
                  className="relative size-20 shrink-0 overflow-hidden rounded-xl border border-border bg-secondary"
                >
                  {coverImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={coverImage}
                      alt={property.title}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : null}
                </Link>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-medium tracking-[0.12em] text-muted-foreground uppercase">
                      {property.purpose === "buy" ? "For Sale" : "For Lease"} -{" "}
                      <span className="capitalize">{property.type}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const res = toggleSaved(property.id);
                        toast(
                          res.saved
                            ? "Added to Saved List"
                            : "Removed from Saved List",
                          { description: property.title }
                        );
                      }}
                      aria-label={
                        isSaved ? "Remove bookmark" : "Bookmark property"
                      }
                      className={cn(
                        "flex size-8 items-center justify-center rounded-lg border border-border transition-colors",
                        isSaved ? "text-accent" : "text-muted-foreground"
                      )}
                    >
                      <Bookmark
                        className={cn("size-3.5", isSaved && "fill-current")}
                      />
                    </button>
                  </div>

                  <Link
                    href={`/properties/${property.id}`}
                    className="mt-0.5 block truncate font-heading text-lg leading-snug font-normal text-foreground"
                  >
                    {property.title}
                  </Link>
                  <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted-foreground">
                    <MapPin className="size-3 shrink-0" />
                    <span className="truncate">{property.location}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-2.5 text-xs">
                <div>
                  <span className="block font-semibold text-accent">
                    {property.formattedPrice}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {property.bhk} BHK - {property.homeAreaSqM} m²
                  </span>
                </div>

                <Link
                  href={`/properties/${property.id}`}
                  className="inline-flex h-9 items-center gap-1 rounded-lg bg-primary px-3.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
                >
                  <span>View</span>
                  <ArrowUpRight className="size-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Structured Table */}
      <div className="hidden overflow-x-auto rounded-xl border border-border bg-card md:block">
        <table className="w-full min-w-205 border-collapse text-left text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/40 text-[11px] font-medium tracking-[0.12em] text-muted-foreground uppercase">
              <th className="px-4 py-3.5">Property</th>
              <th className="px-4 py-3.5">Location</th>
              <th className="px-4 py-3.5">Type</th>
              <th className="px-4 py-3.5">Specs</th>
              <th className="px-4 py-3.5">Price</th>
              <th className="px-4 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {properties.map((property, index) => {
              const isSaved = savedIds.includes(property.id);
              const coverImage =
                property.images && property.images.length > 0
                  ? property.images[0]
                  : property.image;

              return (
                <motion.tr
                  key={property.id}
                  layout="position"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.35,
                    delay: Math.min(index, 8) * 0.04,
                    ease: MOTION_EASE,
                  }}
                  className="group transition-colors hover:bg-secondary/30"
                >
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3.5">
                      <Link
                        href={`/properties/${property.id}`}
                        className="relative size-14 shrink-0 overflow-hidden rounded-xl border border-border bg-secondary"
                      >
                        {coverImage ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={coverImage}
                            alt={property.title}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : null}
                      </Link>
                      <div className="min-w-0">
                        <Link
                          href={`/properties/${property.id}`}
                          className="block truncate font-heading text-base font-normal text-foreground transition-colors hover:text-accent"
                          title={property.title}
                        >
                          {property.title}
                        </Link>
                        {property.verified && (
                          <span className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-medium text-accent">
                            <ShieldCheck className="size-3" />
                            Verified
                          </span>
                        )}
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-3.5 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="size-3.5 shrink-0 text-accent" />
                      <span className="max-w-50 truncate">
                        {property.location}
                      </span>
                    </span>
                  </td>

                  <td className="px-4 py-3.5 text-xs text-muted-foreground">
                    <span className="block font-medium text-foreground capitalize">
                      {property.type}
                    </span>
                    <span className="text-[11px]">
                      {property.purpose === "buy"
                        ? "For acquisition"
                        : "Private lease"}
                    </span>
                  </td>

                  <td className="px-4 py-3.5 text-xs whitespace-nowrap text-muted-foreground">
                    <span className="font-medium text-foreground">
                      {property.bhk} BHK
                    </span>
                    <span className="mx-1.5">-</span>
                    <span>{property.homeAreaSqM} m²</span>
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <span className="text-base font-semibold tracking-tight text-accent">
                      {property.formattedPrice}
                    </span>
                  </td>

                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const res = toggleSaved(property.id);
                          toast(
                            res.saved
                              ? "Saved to shortlist"
                              : "Removed from saved homes",
                            { description: property.title }
                          );
                        }}
                        aria-label={
                          isSaved
                            ? `Remove ${property.title} from saved homes`
                            : `Save ${property.title}`
                        }
                        title={isSaved ? "Saved" : "Save residence"}
                        className={cn(
                          "inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:bg-secondary hover:text-accent",
                          isSaved && "text-accent"
                        )}
                      >
                        <Bookmark
                          className={cn("size-3.5", isSaved && "fill-current")}
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() => onInquire(property)}
                        className="inline-flex h-8 cursor-pointer items-center rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-secondary"
                      >
                        Inquire
                      </button>

                      <Link
                        href={`/properties/${property.id}`}
                        className="inline-flex h-8 items-center gap-1 rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
                      >
                        <span>View</span>
                        <ArrowUpRight className="size-3.5" />
                      </Link>
                    </div>
                  </td>
                </motion.tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PropertiesGrid({
  properties,
  onInquire,
  onQuickView,
  layout = "card",
}: PropertiesGridProps) {
  if (layout === "list") {
    return <PropertiesTable properties={properties} onInquire={onInquire} />;
  }

  return (
    <div
      id="properties-grid"
      role="region"
      aria-label="Available architectural residences"
      className="grid scroll-mt-24 grid-cols-1 gap-x-8 gap-y-14 md:grid-cols-2 lg:grid-cols-3 lg:gap-x-10 lg:gap-y-16"
    >
      <AnimatePresence mode="popLayout">
        {properties.map((property, index) => (
          <motion.div
            key={property.id}
            layout="position"
            initial={{ opacity: 0, y: 18, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{
              opacity: {
                duration: 0.44,
                delay: Math.min(index, 8) * 0.055,
                ease: MOTION_EASE,
              },
              y: {
                duration: 0.44,
                delay: Math.min(index, 8) * 0.055,
                ease: MOTION_EASE,
              },
              scale: {
                duration: 0.44,
                delay: Math.min(index, 8) * 0.055,
                ease: MOTION_EASE,
              },
              layout: MOTION_SPRING,
            }}
          >
            <PropertyCard
              property={property}
              onInquire={onInquire}
              onQuickView={onQuickView}
              priority={index < 3}
            />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

export default PropertiesGrid;
