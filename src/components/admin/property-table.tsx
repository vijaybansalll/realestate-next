"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  MOTION_EASE,
  MOTION_SPRING,
  MotionLayoutPill,
} from "@/components/motion/reveal";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/sonner";
import {
  SearchIcon,
  PencilIcon,
  Trash2Icon,
  ExternalLinkIcon,
  PlusIcon,
  SparklesIcon,
  BedIcon,
  Maximize2Icon,
  CheckSquareIcon,
  DownloadIcon,
  ShieldCheck,
  Clock,
  AlertTriangle,
} from "lucide-react";
import { evaluateListingFreshness } from "@/lib/freshness";
import type { Property } from "@/types";

interface PropertyTableProps {
  properties: Property[];
  onDeleteProperty: (id: string) => Promise<void>;
  onBulkUpdate?: (ids: string[], updates: Partial<Property>) => Promise<void>;
  onBulkDelete?: (ids: string[]) => Promise<void>;
  onExportProperties?: (items: Property[], format: "json" | "csv") => void;
  isLoading?: boolean;
  localOnlyIds?: Set<string>;
}

export function PropertyTable({
  properties,
  onDeleteProperty,
  onBulkUpdate,
  onBulkDelete,
  onExportProperties,
  isLoading = false,
  localOnlyIds,
}: PropertyTableProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [purposeFilter, setPurposeFilter] = useState<string>("all");
  const [showStaleOnly, setShowStaleOnly] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBulkBusy, setIsBulkBusy] = useState(false);
  const [referenceNowMs, setReferenceNowMs] = useState<number | null>(null);

  useEffect(() => {
    let mounted = true;
    const params = new URLSearchParams(window.location.search);
    const initialPurpose = params.get("purpose");
    Promise.resolve().then(() => {
      if (!mounted) return;
      setReferenceNowMs(Date.now());
      if (initialPurpose === "buy" || initialPurpose === "rent") {
        setPurposeFilter(initialPurpose);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const staleCount =
    referenceNowMs === null
      ? 0
      : properties.filter(
          (p) => evaluateListingFreshness(p, referenceNowMs).isStale
        ).length;

  const filteredProperties = properties.filter((p) => {
    const matchesSearch =
      p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.location.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesPurpose =
      purposeFilter === "all" || p.purpose === purposeFilter;
    const isStale =
      referenceNowMs !== null &&
      evaluateListingFreshness(p, referenceNowMs).isStale;
    const matchesFreshness = !showStaleOnly || isStale;

    return matchesSearch && matchesPurpose && matchesFreshness;
  });

  const visibleSelectedIds = filteredProperties
    .filter((p) => selectedIds.has(p.id))
    .map((p) => p.id);
  const allFilteredSelected =
    filteredProperties.length > 0 &&
    visibleSelectedIds.length === filteredProperties.length;

  const toggleSelection = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleSelectAllFiltered = () => {
    if (allFilteredSelected) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        filteredProperties.forEach((p) => next.delete(p.id));
        return next;
      });
      return;
    }
    setSelectedIds((prev) => {
      const next = new Set(prev);
      filteredProperties.forEach((p) => next.add(p.id));
      return next;
    });
  };

  const selectedProperties = properties.filter((p) => selectedIds.has(p.id));

  const runBulkUpdate = async (updates: Partial<Property>) => {
    if (!onBulkUpdate || selectedProperties.length === 0) return;
    setIsBulkBusy(true);
    try {
      await onBulkUpdate(
        selectedProperties.map((p) => p.id),
        updates
      );
    } finally {
      setIsBulkBusy(false);
    }
  };

  const runBulkDelete = () => {
    if (!onBulkDelete || selectedProperties.length === 0) return;
    const idsToDelete = selectedProperties.map((p) => p.id);
    toast(`Delete ${idsToDelete.length} selected listings?`, {
      description:
        "This action permanently removes the selected properties from inventory.",
      action: {
        label: "Delete All",
        onClick: async () => {
          setIsBulkBusy(true);
          try {
            await onBulkDelete(idsToDelete);
            setSelectedIds(new Set());
          } finally {
            setIsBulkBusy(false);
          }
        },
      },
      cancel: {
        label: "Cancel",
        onClick: () => {},
      },
    });
  };

  const handleDelete = (id: string, title: string) => {
    toast(`Delete "${title}"?`, {
      description:
        "Are you sure you want to delete this property from the inventory?",
      action: {
        label: "Delete",
        onClick: async () => {
          setDeletingId(id);
          try {
            await onDeleteProperty(id);
          } finally {
            setDeletingId(null);
          }
        },
      },
      cancel: {
        label: "Cancel",
        onClick: () => {},
      },
    });
  };

  return (
    // <Card className="border-transparent! bg-transparent! p-0! md:border-neutral-200 md:bg-white md:p-4 md:shadow-md md:dark:border-neutral-800 md:dark:bg-neutral-900/60 md:dark:shadow-xl">
    //   <CardContent className="space-y-4 border-transparent! bg-transparent! p-0!">
    <>
      {/* Filters and Search Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md">
          <SearchIcon className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by title, address, or location..."
            className="pl-9 text-xs sm:text-sm"
          />
        </div>

        <div className="flex max-w-full flex-wrap items-center gap-2 overflow-x-auto pb-1">
          {/* Purpose Filter Pills */}
          <div className="inline-flex rounded-lg border border-border bg-secondary/50 p-1">
            {["all", "buy", "rent"].map((purpose) => {
              const isSelected = purposeFilter === purpose;
              return (
                <button
                  type="button"
                  key={purpose}
                  onClick={() => setPurposeFilter(purpose)}
                  className={cn(
                    "relative cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors sm:px-3",
                    isSelected
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {isSelected && (
                    <MotionLayoutPill
                      layoutId="admin-purpose-filter-pill"
                      className="border border-border bg-card shadow-xs"
                    />
                  )}
                  <span className="relative z-10">
                    {purpose === "all"
                      ? "All Purposes"
                      : purpose === "buy"
                        ? "For Sale"
                        : "For Lease"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Stale Listing Freshness Review Callout */}
      {staleCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-accent/35 bg-card px-4 py-2.5 text-xs text-foreground">
          <div className="flex items-center gap-2">
            <AlertTriangle className="size-4 shrink-0 text-accent" />
            <span>
              <strong>{staleCount}</strong> listing
              {staleCount === 1 ? " has" : "s have"} not been refreshed in 45+
              days and should be reviewed.
            </span>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setShowStaleOnly((prev) => !prev)}
            className="h-7 cursor-pointer px-2.5 text-[11px]"
          >
            {showStaleOnly ? "Show All Listings" : "Review Stale Listings"}
          </Button>
        </div>
      )}

      {/* Reveal Bulk Actions Only When Rows Are Selected */}
      {(onBulkUpdate || onBulkDelete || onExportProperties) &&
        selectedProperties.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-accent/40 bg-card px-3.5 py-2.5">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
              <input
                type="checkbox"
                checked={allFilteredSelected}
                onChange={toggleSelectAllFiltered}
                className="size-4 accent-accent"
              />
              <CheckSquareIcon className="size-3.5 text-accent" />
              <span>{selectedProperties.length} selected</span>
            </label>

            <div className="flex flex-wrap items-center gap-1.5">
              {onBulkUpdate && (
                <>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isBulkBusy}
                    onClick={() => runBulkUpdate({ featured: true })}
                    className="h-7 cursor-pointer px-2.5 text-[11px]"
                  >
                    Mark Featured
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isBulkBusy}
                    onClick={() => runBulkUpdate({ featured: false })}
                    className="h-7 cursor-pointer px-2.5 text-[11px]"
                  >
                    Unfeature
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isBulkBusy}
                    onClick={() => runBulkUpdate({ purpose: "buy" })}
                    className="h-7 cursor-pointer px-2.5 text-[11px]"
                  >
                    Set For Sale
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isBulkBusy}
                    onClick={() => runBulkUpdate({ purpose: "rent" })}
                    className="h-7 cursor-pointer px-2.5 text-[11px]"
                  >
                    Set For Lease
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isBulkBusy}
                    onClick={() => runBulkUpdate({ verified: true })}
                    className="h-7 cursor-pointer gap-1 px-2.5 text-[11px]"
                  >
                    <ShieldCheck className="size-3 text-success" /> Verify
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isBulkBusy}
                    onClick={() => runBulkUpdate({ verified: false })}
                    className="h-7 cursor-pointer px-2.5 text-[11px]"
                  >
                    Unverify
                  </Button>
                </>
              )}

              {onExportProperties && (
                <>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isBulkBusy}
                    onClick={() =>
                      onExportProperties(selectedProperties, "csv")
                    }
                    className="h-7 cursor-pointer gap-1 px-2.5 text-[11px]"
                  >
                    <DownloadIcon className="size-3" /> CSV
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isBulkBusy}
                    onClick={() =>
                      onExportProperties(selectedProperties, "json")
                    }
                    className="h-7 cursor-pointer gap-1 px-2.5 text-[11px]"
                  >
                    <DownloadIcon className="size-3" /> JSON
                  </Button>
                </>
              )}

              {onBulkDelete && (
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  disabled={isBulkBusy}
                  onClick={runBulkDelete}
                  className="h-7 cursor-pointer gap-1 px-2.5 text-[11px]"
                >
                  <Trash2Icon className="size-3" /> Delete (
                  {selectedProperties.length})
                </Button>
              )}
            </div>
          </div>
        )}

      {/* Properties List */}
      {isLoading ? (
        <div className="py-16 text-center text-sm text-muted-foreground">
          Loading properties from database...
        </div>
      ) : filteredProperties.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-8 py-16 text-center">
          <p className="text-sm font-medium text-foreground">
            No properties matched your criteria.
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Try modifying search terms or add a new property listing.
          </p>
          <Link
            href="/admin/properties/new"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "mt-4 gap-1.5"
            )}
          >
            <PlusIcon className="mr-1 size-4" /> Add Property
          </Link>
        </div>
      ) : (
        <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
          {(onBulkUpdate || onBulkDelete || onExportProperties) && (
            <div className="flex items-center justify-between bg-secondary/40 px-4 py-2 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
              <label className="flex cursor-pointer items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={allFilteredSelected}
                  onChange={toggleSelectAllFiltered}
                  className="size-4 accent-accent"
                />
                <span>Estate Listing ({filteredProperties.length})</span>
              </label>
              <span className="hidden sm:inline">Price &amp; Actions</span>
            </div>
          )}
          <AnimatePresence mode="popLayout">
            {filteredProperties.map((property, index) => (
              <motion.div
                key={property.id}
                layout="position"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{
                  duration: 0.35,
                  delay: Math.min(index, 8) * 0.04,
                  ease: MOTION_EASE,
                  layout: MOTION_SPRING,
                }}
                className="flex flex-col gap-3 p-3.5 transition-colors hover:bg-secondary/35 sm:flex-row sm:items-center sm:justify-between sm:p-4"
              >
                {/* Left: Checkbox, Thumbnail & Details */}
                <div className="flex min-w-0 items-start gap-3 sm:items-center sm:gap-4">
                  {(onBulkUpdate || onBulkDelete || onExportProperties) && (
                    <input
                      type="checkbox"
                      checked={selectedIds.has(property.id)}
                      onChange={() => toggleSelection(property.id)}
                      aria-label={`Select ${property.title}`}
                      className="mt-1 size-4 shrink-0 cursor-pointer accent-accent sm:mt-0"
                    />
                  )}
                  <div className="relative size-16 shrink-0 overflow-hidden rounded-xl border border-border bg-secondary sm:size-20">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={
                        (Array.isArray(property.images) &&
                        property.images.length > 0
                          ? property.images[0]
                          : property.image) ||
                        "/images/canadian-wooden-house.jpg"
                      }
                      alt={property.title}
                      className="h-full w-full object-cover"
                    />
                    {Array.isArray(property.images) &&
                      property.images.length > 1 && (
                        <span className="absolute right-1 bottom-1 rounded-lg bg-image-overlay/85 px-1 py-0.5 text-[9px] font-semibold text-image-overlay-foreground">
                          +{property.images.length}
                        </span>
                      )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <h4 className="line-clamp-1 text-sm font-semibold text-foreground">
                        {property.title}
                      </h4>
                      <div className="flex flex-wrap items-center gap-1">
                        <Badge
                          variant="secondary"
                          className="px-1.5 py-0 text-[10px] font-medium tracking-wider uppercase"
                        >
                          {property.type}
                        </Badge>
                        <Badge
                          variant="outline"
                          className="border-border px-1.5 py-0 text-[10px] font-medium tracking-wider text-muted-foreground uppercase"
                        >
                          {property.purpose === "buy"
                            ? "For Sale"
                            : "For Lease"}
                        </Badge>
                        {property.featured && (
                          <Badge
                            variant="outline"
                            className="inline-flex items-center gap-1 border-accent/40 bg-accent/10 px-1.5 py-0 text-[10px] font-medium text-accent"
                          >
                            <SparklesIcon className="size-2.5" /> Featured
                          </Badge>
                        )}
                        {property.isLuxury && (
                          <Badge
                            variant="outline"
                            className="hidden items-center gap-1 border-border px-1.5 py-0 text-[10px] text-muted-foreground sm:inline-flex"
                          >
                            Signature
                          </Badge>
                        )}
                        {property.verified && (
                          <Badge
                            variant="outline"
                            className="inline-flex items-center gap-1 border-success/40 bg-success/10 px-1.5 py-0 text-[10px] font-medium text-success"
                          >
                            <ShieldCheck className="size-2.5" /> Verified
                          </Badge>
                        )}
                        {referenceNowMs !== null &&
                          (() => {
                            const fresh = evaluateListingFreshness(
                              property,
                              referenceNowMs
                            );
                            return (
                              <Badge
                                variant="outline"
                                className={`inline-flex items-center gap-1 px-1.5 py-0 text-[10px] font-medium ${
                                  fresh.isStale
                                    ? "border-accent/50 bg-accent/10 font-semibold text-accent"
                                    : "border-border text-muted-foreground"
                                }`}
                              >
                                <Clock className="size-2.5" />{" "}
                                {fresh.badgeLabel}
                              </Badge>
                            );
                          })()}
                        {localOnlyIds?.has(property.id) && (
                          <Badge
                            variant="outline"
                            className="border-destructive/40 bg-destructive/10 px-1.5 py-0 text-[10px] font-semibold text-destructive"
                          >
                            Local Only (Unsynced)
                          </Badge>
                        )}
                      </div>
                    </div>

                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {property.location}
                    </p>

                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground sm:gap-3">
                      <span className="flex items-center gap-1">
                        <BedIcon className="size-3" /> {property.bhk} BHK
                      </span>
                      <span>-</span>
                      <span className="flex items-center gap-1">
                        <Maximize2Icon className="size-3" /> {property.size}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right: Price & Actions */}
                <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border pt-2.5 sm:justify-end sm:border-t-0 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <div className="text-sm font-semibold text-foreground tabular-nums">
                      {property.formattedPrice ||
                        `$${property.price?.toLocaleString()}`}
                    </div>
                    <span className="font-mono text-[11px] text-muted-foreground uppercase">
                      ID: {property.id}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 sm:gap-1.5">
                    <Link
                      href={`/admin/properties/${property.id}/edit`}
                      className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-background text-foreground transition-colors hover:bg-secondary sm:size-8"
                      title="Edit Property"
                      aria-label="Edit Property"
                    >
                      <PencilIcon className="size-4 sm:size-3.5" />
                    </Link>

                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => handleDelete(property.id, property.title)}
                      disabled={deletingId === property.id}
                      className="size-9 rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive sm:size-8"
                      title="Delete Property"
                      aria-label="Delete Property"
                    >
                      <Trash2Icon className="size-4 sm:size-3.5" />
                    </Button>

                    <Link
                      href={`/properties/${property.id}`}
                      target="_blank"
                      className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-background text-foreground transition-colors hover:bg-secondary sm:size-8"
                      title="View Public Listing"
                      aria-label="View Public Listing"
                    >
                      <ExternalLinkIcon className="size-4 sm:size-3.5" />
                    </Link>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </>
    //    </CardContent>
    // </Card>
  );
}
