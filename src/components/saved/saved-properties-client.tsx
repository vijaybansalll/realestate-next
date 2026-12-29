"use client";

import { Suspense, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { PageHero } from "@/components/common";
import { ArchLink } from "@/components/motion/arch-interactions";
import { MOTION_EASE, MOTION_SPRING } from "@/components/motion/reveal";
import { MorphLabel, MorphNumber } from "@/components/motion/morph-text";
import {
  ArrowLeft,
  ArrowUpRight,
  Bell,
  CheckCheck,
  Clock,
  MapPin,
  Plus,
  Share2,
  StickyNote,
  Tag,
  Trash2,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
import { PropertyCard } from "@/components/properties";
import { RecentlyViewedSection } from "@/components/properties/recently-viewed-section";
import { selectPropertiesByIds, useProperties } from "@/hooks";

const LazyPropertyInquiryModal = dynamic(
  () =>
    import("@/components/properties/property-inquiry-modal").then(
      (mod) => mod.PropertyInquiryModal
    ),
  { ssr: false }
);

const LazyPropertyQuickViewSheet = dynamic(
  () =>
    import("@/components/properties/property-quick-view-sheet").then(
      (mod) => mod.PropertyQuickViewSheet
    ),
  { ssr: false }
);

const LazySaveSearchDialog = dynamic(
  () =>
    import("@/components/properties/save-search-dialog").then(
      (mod) => mod.SaveSearchDialog
    ),
  { ssr: false }
);
import {
  buildCatalogHrefForSavedSearch,
  diffSavedSearchMatches,
} from "@/lib/saved-searches";
import {
  decodeSharedShortlistToken,
  encodeSharedShortlistToken,
} from "@/lib/shortlist-share";
import { useVisitorPreferences } from "@/lib/visitor-preferences";
import type { Property, SavedSearch } from "@/types";
import { cn } from "@/lib/utils";

const QUICK_SHORTLIST_LABELS = [
  "Weekend tour",
  "Top choice",
  "Family review",
  "Needs inspection",
];

function SavedPropertiesContent() {
  const searchParams = useSearchParams();
  const sharedToken = searchParams.get("shared");
  const sharedPayload = useMemo(
    () => decodeSharedShortlistToken(sharedToken),
    [sharedToken]
  );

  const {
    savedIds,
    savedSearches,
    savedHomeMeta,
    inquiries,
    clearSaved,
    updateSavedHomeMeta,
    markInquiryCancelled,
    setSavedSearchFrequency,
    checkSavedSearch,
    removeSavedSearch,
  } = useVisitorPreferences();
  const { properties } = useProperties({ refreshOnFocus: true });

  const [selectedProperty, setSelectedProperty] = useState<Property | null>(
    null
  );
  const [quickViewProperty, setQuickViewProperty] = useState<Property | null>(
    null
  );
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [activeLabelFilter, setActiveLabelFilter] = useState<string>("all");
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const savedProperties = useMemo(
    () => selectPropertiesByIds(savedIds, properties),
    [savedIds, properties]
  );

  const sharedProperties = useMemo(() => {
    if (!sharedPayload) return [];
    return selectPropertiesByIds(sharedPayload.ids, properties);
  }, [properties, sharedPayload]);

  const allLabels = useMemo(() => {
    const labelSet = new Set<string>();
    for (const prop of savedProperties) {
      const meta = savedHomeMeta[prop.id];
      meta?.labels?.forEach((l) => labelSet.add(l));
    }
    return Array.from(labelSet).sort();
  }, [savedHomeMeta, savedProperties]);

  const displayedSavedProperties = useMemo(() => {
    if (activeLabelFilter === "all") return savedProperties;
    return savedProperties.filter((prop) =>
      savedHomeMeta[prop.id]?.labels?.includes(activeLabelFilter)
    );
  }, [activeLabelFilter, savedHomeMeta, savedProperties]);

  const savedSearchUpdates = useMemo(
    () =>
      savedSearches.map((search) => ({
        search,
        diff: diffSavedSearchMatches(search, properties),
      })),
    [savedSearches, properties]
  );

  const handleCopyShareLink = async () => {
    const targetList =
      displayedSavedProperties.length > 0
        ? displayedSavedProperties
        : savedProperties;
    if (targetList.length === 0) return;

    const token = encodeSharedShortlistToken({
      title:
        activeLabelFilter === "all"
          ? "Saved Shortlist"
          : `${activeLabelFilter} Shortlist`,
      ids: targetList.map((p) => p.id),
    });

    const shareUrl = `${window.location.origin}/saved?shared=${encodeURIComponent(token)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success("Read-Only Shortlist Link Copied", {
        description: `Includes ${targetList.length} ${targetList.length === 1 ? "property" : "properties"} (private notes stay private in your browser).`,
      });
    } catch {
      window.prompt("Copy this shareable shortlist link:", shareUrl);
    }
  };

  const handleCancelVisitorInquiry = async (
    id: string,
    email: string,
    cancelToken?: string
  ) => {
    if (!cancelToken) {
      toast.error("Cannot cancel automatically", {
        description:
          "This older request lacks a signed cancellation token. Reply via email to adjust it.",
      });
      return;
    }

    setCancellingId(id);
    try {
      const res = await fetch("/api/inquiries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inquiryId: id, email, cancelToken }),
      });
      if (res.ok) {
        markInquiryCancelled(id);
        toast.success("Inquiry Cancelled");
      } else {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        toast.error("Cancellation failed", {
          description:
            err.error ||
            "The server could not cancel this request. Please contact concierge.",
        });
      }
    } catch {
      toast.error("Network error while contacting server.");
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <main className="min-h-screen bg-background pb-24 text-foreground transition-colors duration-200">
      <PageHero
        imageSrc="/images/estates/alpine-timber-retreat.jpg"
        imageAlt="Saved residences portfolio backdrop"
        className="min-h-[48svh] sm:min-h-[56svh]"
        topSlot={
          <ArchLink
            href="/properties"
            className="gap-1.5 text-xs font-light tracking-[0.06em] text-white/80 hover:text-white"
          >
            <ArrowLeft className="size-3.5" />
            Back to Estates Catalog
          </ArchLink>
        }
        eyebrow={sharedPayload ? "Shared shortlist" : "Client portfolio"}
        staggerLines={
          sharedPayload
            ? [
                { text: sharedPayload.title },
                {
                  text: `${sharedProperties.length} ${
                    sharedProperties.length === 1 ? "Residence" : "Residences"
                  }`,
                  className: "text-[#F0C446]",
                },
              ]
            : [
                { text: "Saved" },
                {
                  text: `Collection (${savedProperties.length})`,
                  className: "text-[#F0C446]",
                },
              ]
        }
        description={
          sharedPayload
            ? "Read-only shared property shortlist (private visitor notes are never shared in links)."
            : "Your bookmarked homes, private notes, shareable shortlists, saved search alerts, and inquiry follow-ups."
        }
        rightSlot={
          !sharedPayload && (
            <div className="flex flex-wrap items-center gap-2">
              {savedProperties.length > 0 && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleCopyShareLink}
                  className="cursor-pointer gap-1.5 rounded-xs border-white/30 bg-black/40 text-xs font-light text-white backdrop-blur-sm hover:bg-white/15 hover:text-white"
                >
                  <Share2 className="size-3.5" />
                  Share Shortlist
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                onClick={() => setSaveDialogOpen(true)}
                className="cursor-pointer gap-1.5 rounded-xs border-white/30 bg-black/40 text-xs font-light text-white backdrop-blur-sm hover:bg-white/15 hover:text-white"
              >
                <Plus className="size-3.5" />
                New Alert
              </Button>
              {savedProperties.length > 0 && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={clearSaved}
                  className="cursor-pointer gap-1.5 rounded-xs border-white/30 bg-black/40 text-xs font-light text-white backdrop-blur-sm hover:bg-white/15 hover:text-white"
                >
                  <Trash2 className="size-3.5" />
                  Clear
                </Button>
              )}
            </div>
          )
        }
      />

      <div className="w-full space-y-16 px-5 pt-10 sm:px-8 sm:pt-14 lg:px-14">
        {/* #13 Read-Only Shared Shortlist Banner when ?shared=... is visited */}
        {sharedPayload && (
          <section className="space-y-6 rounded-xs border border-accent/40 bg-card p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
              <div>
                <span className="text-[11px] font-medium tracking-[0.16em] text-accent uppercase">
                  Read-Only Shared Shortlist
                </span>
                <h2 className="mt-1 font-heading text-2xl font-normal text-foreground">
                  {sharedPayload.title}
                </h2>
              </div>
              <Link
                href="/saved"
                className="text-xs font-medium text-accent underline underline-offset-4"
              >
                Open My Own Saved Hub
              </Link>
            </div>

            {sharedProperties.length > 0 ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {sharedProperties.map((prop) => (
                  <PropertyCard
                    key={prop.id}
                    property={prop}
                    onInquire={(p) => setSelectedProperty(p)}
                    onQuickView={(p) => setQuickViewProperty(p)}
                  />
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                The listings in this shared link are no longer active in the
                catalog.
              </p>
            )}
          </section>
        )}

        {/* #11 Visitor Inquiry Follow-Up Tracking */}
        {inquiries.length > 0 && !sharedPayload && (
          <section
            aria-label="Submitted inquiry follow-ups"
            className="space-y-4"
          >
            <div className="border-b border-border pb-4">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[0.16em] text-accent uppercase">
                <Clock className="size-3.5" />
                My Inquiry Follow-Ups
              </span>
              <h2 className="mt-1 font-heading text-2xl font-normal tracking-tight text-foreground">
                Submitted Viewing &amp; Info Requests (
                <MorphNumber>{inquiries.length}</MorphNumber>)
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {inquiries.map((inq) => (
                <div
                  key={inq.id}
                  className="flex flex-col justify-between gap-3 rounded-[6px] border border-border bg-card p-5 text-xs"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-md border border-border bg-background px-2 py-0.5 font-mono text-[11px] font-medium text-foreground">
                        Ref: {inq.confirmationCode}
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase",
                          inq.status === "cancelled"
                            ? "bg-secondary text-muted-foreground"
                            : "bg-success/15 text-success"
                        )}
                      >
                        {inq.status === "cancelled"
                          ? "Cancelled"
                          : "Active Request"}
                      </span>
                    </div>

                    <p className="mt-2.5 text-sm font-semibold text-foreground">
                      {inq.propertyTitle || "General Advisory Inquiry"}
                    </p>
                    {inq.propertyLocation && (
                      <p className="mt-0.5 text-muted-foreground">
                        {inq.propertyLocation}
                        {inq.propertyPrice ? ` - ${inq.propertyPrice}` : ""}
                      </p>
                    )}
                    {inq.message && (
                      <p className="mt-2 line-clamp-2 text-muted-foreground italic">
                        &ldquo;{inq.message}&rdquo;
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between border-t border-border/70 pt-3">
                    {inq.propertyId ? (
                      <Link
                        href={`/properties/${inq.propertyId}`}
                        className="font-medium text-accent hover:underline"
                      >
                        View Listing
                      </Link>
                    ) : (
                      <span />
                    )}

                    {inq.status === "active" && inq.cancelToken && (
                      <button
                        type="button"
                        disabled={cancellingId === inq.id}
                        onClick={() =>
                          handleCancelVisitorInquiry(
                            inq.id,
                            inq.email,
                            inq.cancelToken
                          )
                        }
                        className="inline-flex cursor-pointer items-center gap-1 font-medium text-muted-foreground hover:text-destructive"
                      >
                        <XCircle className="size-3.5" />
                        <MorphLabel>
                          {cancellingId === inq.id
                            ? "Cancelling..."
                            : "Cancel Request"}
                        </MorphLabel>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Saved Searches & Match Change Feed */}
        {!sharedPayload && (
          <section
            aria-label="Saved searches and alert feed"
            className="space-y-6"
          >
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[0.16em] text-accent uppercase">
                  <Bell className="size-3.5" />
                  Saved Searches &amp; Updates
                </span>
                <h2 className="mt-1 font-heading text-2xl font-normal tracking-tight text-foreground sm:text-3xl">
                  Alert Subscriptions (
                  <MorphNumber>{savedSearches.length}</MorphNumber>)
                </h2>
              </div>

              <div className="flex items-center gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  render={<Link href="/properties#properties-map" />}
                  className="gap-1.5 text-xs"
                >
                  <MapPin className="size-3.5 text-accent" />
                  Open Map Search
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => setSaveDialogOpen(true)}
                  className="cursor-pointer gap-1.5 text-xs"
                >
                  <Plus className="size-3.5" />
                  Save New Search
                </Button>
              </div>
            </div>

            {savedSearchUpdates.length === 0 ? (
              <div className="rounded-[6px] border border-border bg-card p-6 text-center sm:p-8">
                <p className="text-sm font-medium text-foreground">
                  No named searches saved yet.
                </p>
                <p className="mx-auto mt-1 max-w-lg text-xs text-muted-foreground">
                  Use &ldquo;Save Search&rdquo; on the interactive Map Search or
                  create a custom alert here to choose Instant, Daily, or Weekly
                  updates and see new listings, price changes, or status shifts.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                {savedSearchUpdates.map(({ search, diff }) => {
                  const mapHref = buildCatalogHrefForSavedSearch(search);
                  return (
                    <div
                      key={search.id}
                      className="flex flex-col justify-between rounded-[6px] border border-border bg-card p-5"
                    >
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <h3 className="font-heading text-xl font-normal text-foreground">
                              {search.name}
                            </h3>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {diff.matches.length}{" "}
                              {diff.matches.length === 1
                                ? "matching estate"
                                : "matching estates"}
                              {search.email
                                ? ` - Email alerts to ${search.email}`
                                : " - Tracked in browser"}
                            </p>
                          </div>

                          <div className="flex items-center gap-1 rounded-lg border border-border bg-background p-0.5">
                            {(["instant", "daily", "weekly"] as const).map(
                              (freq) => (
                                <button
                                  key={freq}
                                  type="button"
                                  onClick={() =>
                                    setSavedSearchFrequency(
                                      search.id,
                                      freq as SavedSearch["frequency"]
                                    )
                                  }
                                  className={cn(
                                    "cursor-pointer rounded-md px-2 py-1 text-[11px] font-medium capitalize transition-colors",
                                    search.frequency === freq
                                      ? "bg-primary text-primary-foreground"
                                      : "text-muted-foreground hover:text-foreground"
                                  )}
                                >
                                  {freq}
                                </button>
                              )
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2 text-[11px]">
                          <span
                            className={cn(
                              "rounded-full border px-2.5 py-0.5 font-medium",
                              diff.newListings.length > 0
                                ? "border-accent/40 bg-accent/15 text-accent"
                                : "border-border bg-background text-muted-foreground"
                            )}
                          >
                            +<MorphNumber>{diff.newListings.length}</MorphNumber>{" "}
                            New
                          </span>
                          <span
                            className={cn(
                              "rounded-full border px-2.5 py-0.5 font-medium",
                              diff.priceChanges.length > 0
                                ? "border-accent/40 bg-accent/15 text-accent"
                                : "border-border bg-background text-muted-foreground"
                            )}
                          >
                            <MorphNumber>
                              {diff.priceChanges.length}
                            </MorphNumber>{" "}
                            Price Changes
                          </span>
                          <span
                            className={cn(
                              "rounded-full border px-2.5 py-0.5 font-medium",
                              diff.statusUpdates.length > 0
                                ? "border-warning/40 bg-warning/15 text-warning"
                                : "border-border bg-background text-muted-foreground"
                            )}
                          >
                            <MorphNumber>
                              {diff.statusUpdates.length}
                            </MorphNumber>{" "}
                            Status Updates
                          </span>
                        </div>

                        {diff.totalChanges > 0 ? (
                          <div className="space-y-2 rounded-lg border border-border/80 bg-background p-3">
                            <p className="text-[10px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                              Changes Since Last Check
                            </p>
                            <ul className="space-y-2">
                              {[
                                ...diff.newListings,
                                ...diff.priceChanges,
                                ...diff.statusUpdates,
                              ]
                                .slice(0, 5)
                                .map((change, i) => (
                                  <li
                                    key={`${change.property.id}-${change.kind}-${i}`}
                                    className="flex items-center justify-between gap-2 text-xs"
                                  >
                                    <div className="min-w-0">
                                      <Link
                                        href={`/properties/${change.property.id}`}
                                        className="block truncate font-medium text-foreground hover:text-accent"
                                      >
                                        {change.property.title}
                                      </Link>
                                      <span className="block truncate text-[11px] text-muted-foreground">
                                        {change.summary}
                                      </span>
                                    </div>
                                    <Link
                                      href={`/properties/${change.property.id}`}
                                      className="shrink-0 text-[11px] font-medium text-accent hover:underline"
                                    >
                                      View
                                    </Link>
                                  </li>
                                ))}
                            </ul>
                          </div>
                        ) : (
                          <p className="rounded-lg border border-border/60 bg-background/60 px-3 py-2 text-xs text-muted-foreground">
                            All {diff.matches.length} matches are up to date
                            since your last check.
                          </p>
                        )}
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
                        <div className="flex items-center gap-2">
                          {diff.totalChanges > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                checkSavedSearch(search.id, properties)
                              }
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-foreground transition-colors hover:border-accent"
                            >
                              <CheckCheck className="size-3 text-accent" />
                              Mark Seen
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => removeSavedSearch(search.id)}
                            aria-label={`Delete saved search ${search.name}`}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] text-muted-foreground transition-colors hover:bg-secondary hover:text-destructive"
                          >
                            <Trash2 className="size-3" />
                            Delete
                          </button>
                        </div>

                        <Link
                          href={mapHref}
                          className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
                        >
                          <span>Open in Map Search</span>
                          <ArrowUpRight className="size-3.5" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Bookmarked Properties + Notes & Shortlist Labels (#12 & #13) */}
        {!sharedPayload && (
          <section className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
              <div>
                <span className="text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase">
                  Shortlists &amp; Private Notes
                </span>
                <h2 className="mt-1 font-heading text-2xl font-normal tracking-tight text-foreground sm:text-3xl">
                  Bookmarked Estates (
                  <MorphNumber>{displayedSavedProperties.length}</MorphNumber>)
                </h2>
              </div>

              {allLabels.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setActiveLabelFilter("all")}
                    className={cn(
                      "cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                      activeLabelFilter === "all"
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card text-muted-foreground hover:text-foreground"
                    )}
                  >
                    All ({savedProperties.length})
                  </button>
                  {allLabels.map((lbl) => (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() => setActiveLabelFilter(lbl)}
                      className={cn(
                        "cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                        activeLabelFilter === lbl
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {displayedSavedProperties.length === 0 ? (
              <div className="border-y border-border py-14 text-center">
                <p className="text-sm text-muted-foreground">
                  {savedProperties.length === 0
                    ? "You have not saved any properties yet."
                    : `No saved homes tagged "${activeLabelFilter}".`}
                </p>
                <Button
                  size="sm"
                  variant="primary"
                  render={<Link href="/properties" />}
                  className="mt-4 min-h-10 px-5"
                >
                  Browse Properties
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
                <AnimatePresence mode="popLayout">
                  {displayedSavedProperties.map((prop, index) => {
                    const meta = savedHomeMeta[prop.id] || {
                      note: "",
                      labels: [],
                      updatedAt: "",
                    };

                    const toggleLabel = (label: string) => {
                      const nextLabels = meta.labels.includes(label)
                        ? meta.labels.filter((l) => l !== label)
                        : [...meta.labels, label];
                      updateSavedHomeMeta(prop.id, {
                        note: meta.note,
                        labels: nextLabels,
                      });
                    };

                    return (
                      <motion.div
                        key={prop.id}
                        layout="position"
                        initial={{ opacity: 0, y: 16, scale: 0.985 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.94 }}
                        transition={{
                          duration: 0.4,
                          delay: Math.min(index, 6) * 0.05,
                          ease: MOTION_EASE,
                          layout: MOTION_SPRING,
                        }}
                        className="flex flex-col gap-3"
                      >
                        <PropertyCard
                          property={prop}
                          onInquire={(p) => setSelectedProperty(p)}
                          onQuickView={(p) => setQuickViewProperty(p)}
                        />

                        {/* Private Notes & Shortlist Labels Editor */}
                        <div className="space-y-2.5 rounded-lg border border-border bg-card p-3.5 text-xs">
                          <label className="flex items-center gap-1.5 font-medium text-foreground">
                            <StickyNote className="size-3.5 text-accent" />
                            <span>Private Note</span>
                          </label>
                          <textarea
                            rows={2}
                            value={meta.note}
                            onChange={(e) =>
                              updateSavedHomeMeta(prop.id, {
                                note: e.target.value,
                                labels: meta.labels,
                              })
                            }
                            placeholder='e.g. "Check afternoon light in living room"'
                            className="w-full rounded-lg border border-border bg-background p-2 text-xs text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none"
                          />

                          <div className="space-y-1.5">
                            <span className="flex items-center gap-1 text-[10px] font-medium tracking-[0.12em] text-muted-foreground uppercase">
                              <Tag className="size-3 text-accent" />
                              Shortlist Group
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {QUICK_SHORTLIST_LABELS.map((lbl) => {
                                const assigned = meta.labels.includes(lbl);
                                return (
                                  <button
                                    key={lbl}
                                    type="button"
                                    onClick={() => toggleLabel(lbl)}
                                    className={cn(
                                      "cursor-pointer rounded-full border px-2 py-0.5 text-[10px] font-medium transition-colors",
                                      assigned
                                        ? "border-accent bg-accent/15 text-accent"
                                        : "border-border bg-background text-muted-foreground hover:text-foreground"
                                    )}
                                  >
                                    {assigned ? `${lbl}` : `+ ${lbl}`}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}
          </section>
        )}

        <RecentlyViewedSection properties={properties} />
      </div>

      {saveDialogOpen && (
        <LazySaveSearchDialog
          open={saveDialogOpen}
          onOpenChange={setSaveDialogOpen}
          defaultCriteria={{
            purpose: "all",
            propertyType: "all",
            location: "",
          }}
          properties={properties}
        />
      )}

      {quickViewProperty && (
        <LazyPropertyQuickViewSheet
          property={quickViewProperty}
          onClose={() => setQuickViewProperty(null)}
          onInquire={(p) => setSelectedProperty(p)}
        />
      )}

      {selectedProperty && (
        <LazyPropertyInquiryModal
          property={selectedProperty}
          onClose={() => setSelectedProperty(null)}
        />
      )}
    </main>
  );
}

export function SavedPropertiesClient() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background px-5 pt-32 text-center text-sm text-muted-foreground">
          Loading saved hub...
        </div>
      }
    >
      <SavedPropertiesContent />
    </Suspense>
  );
}
