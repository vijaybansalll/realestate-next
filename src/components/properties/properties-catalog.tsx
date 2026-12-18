"use client";

import { useCallback, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import type { Property, PropertyFilters } from "@/types";
import { PropertiesPagination } from "./properties-pagination";
import {
  parsePropertyFilterParams,
  usePropertyFilters,
} from "./use-property-filters";
import { PropertiesHeader } from "./properties-header";
import { PropertiesControlBar } from "./properties-control-bar";
import { PropertiesActiveChips } from "./properties-active-chips";
import { PropertiesGrid } from "./properties-grid";
import { PropertiesEmptyState } from "./properties-empty-state";
import { RecentlyViewedSection } from "./recently-viewed-section";
import { RecentlyUpdatedSection } from "./recently-updated-section";
import { PropertiesMapSection } from "@/components/sections/properties-map/properties-map-section";
import { INITIAL_FILTERS, SEARCH_PRESETS } from "./constants";
import { extractCriteriaFromCatalogFilters } from "@/lib/saved-searches";
import { Button } from "@/components/ui/button";
import { Bell, CheckCircle2, SlidersHorizontal, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const LazySaveSearchDialog = dynamic(
  () => import("./save-search-dialog").then((mod) => mod.SaveSearchDialog),
  { ssr: false }
);

const LazyPropertyQuickViewSheet = dynamic(
  () =>
    import("./property-quick-view-sheet").then(
      (mod) => mod.PropertyQuickViewSheet
    ),
  { ssr: false }
);

const LazyPropertyInquiryModal = dynamic(
  () =>
    import("./property-inquiry-modal").then((mod) => mod.PropertyInquiryModal),
  { ssr: false }
);

function PropertiesCatalogContent({
  initialFilters,
  onClearQuery,
}: {
  initialFilters: PropertyFilters;
  onClearQuery: () => void;
}) {
  const {
    properties: allProperties,
    filters,
    filterSheetOpen,
    setFilterSheetOpen,
    handleFilterChange,
    handlePurposeChange,
    handleReset,
    filteredProperties,
    paginatedProperties,
    page,
    pageSize,
    setPage,
    setPageSize,
    totalCount,
    filteredCount,
    activeChips,
  } = usePropertyFilters(initialFilters, onClearQuery);

  const [selectedProperty, setSelectedProperty] = useState<Property | null>(
    null
  );
  const [quickViewProperty, setQuickViewProperty] = useState<Property | null>(
    null
  );
  const [viewMode, setViewMode] = useState<"card" | "list" | "map">("card");
  const [saveSearchOpen, setSaveSearchOpen] = useState(false);
  const [feedbackVote, setFeedbackVote] = useState<"helpful" | "adjust" | null>(
    null
  );

  const applyPreset = useCallback(
    (presetId: string) => {
      if (presetId === "recently-added") {
        handleFilterChange(
          "sortBy",
          filters.sortBy === "newest" ? "featured" : "newest"
        );
        return;
      }
      if (presetId === "waterfront") {
        handleFilterChange("waterfrontOnly", !filters.waterfrontOnly);
        return;
      }
      if (presetId === "under-budget") {
        const targetCeiling = filters.purpose === "rent" ? 20000 : 10000000;
        handleFilterChange(
          "maxBudget",
          filters.maxBudget <= targetCeiling
            ? filters.purpose === "rent"
              ? 50000
              : INITIAL_FILTERS.maxBudget
            : targetCeiling
        );
      }
    },
    [filters, handleFilterChange]
  );

  const isPresetActive = (presetId: string) => {
    if (presetId === "recently-added") return filters.sortBy === "newest";
    if (presetId === "waterfront") return Boolean(filters.waterfrontOnly);
    if (presetId === "under-budget") {
      return filters.purpose === "rent"
        ? filters.maxBudget <= 20000
        : filters.maxBudget <= 10000000;
    }
    return false;
  };

  const defaultCeiling =
    filters.purpose === "rent" ? 50000 : INITIAL_FILTERS.maxBudget;
  const canWidenBudget =
    filters.maxBudget < defaultCeiling || filters.minBudget > 0;
  const canExpandArea =
    filters.location !== "all" || Boolean(filters.search.trim());

  const handleWidenBudget = useCallback(() => {
    const expanded = Math.min(
      defaultCeiling,
      Math.round((filters.maxBudget || defaultCeiling) * 1.25)
    );
    handleFilterChange("maxBudget", expanded);
    if (filters.minBudget > 0) {
      handleFilterChange("minBudget", 0);
    }
  }, [
    defaultCeiling,
    filters.maxBudget,
    filters.minBudget,
    handleFilterChange,
  ]);

  const handleExpandArea = useCallback(() => {
    handleFilterChange("location", "all");
    if (filters.search.trim()) {
      handleFilterChange("search", "");
    }
  }, [filters.search, handleFilterChange]);

  const handleRelaxFilters = useCallback(() => {
    handleFilterChange("luxuryOnly", false);
    handleFilterChange("featuredOnly", false);
    handleFilterChange("hasPool", false);
    handleFilterChange("bathrooms", 0);
    handleFilterChange("bhk", "all");
    handleFilterChange("propertyType", "all");
  }, [handleFilterChange]);

  return (
    <>
      <PropertiesHeader totalCount={totalCount} />

      <div className="w-full px-5 pt-12 sm:px-8 sm:pt-16 lg:px-14">
        {/* Sticky Control Bar: Filter Sheet + Card/List/Map Switch + Sort */}
        <PropertiesControlBar
          filters={filters}
          onFilterChange={handleFilterChange}
          onPurposeChange={handlePurposeChange}
          onReset={handleReset}
          totalCount={totalCount}
          filteredCount={filteredCount}
          activeChipsCount={activeChips.length}
          filterSheetOpen={filterSheetOpen}
          onFilterSheetOpenChange={setFilterSheetOpen}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          onOpenSaveSearch={() => setSaveSearchOpen(true)}
        />

        {/* Quick Search Presets */}
        <div className="mb-6 flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
          <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
            <Sparkles className="size-3 text-foreground" />
            Presets:
          </span>
          {SEARCH_PRESETS.map((preset) => {
            const active = isPresetActive(preset.id);
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.id)}
                className={cn(
                  "min-h-9 shrink-0 cursor-pointer rounded-full border px-3.5 py-1 text-xs font-medium transition-colors sm:min-h-0",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:border-accent hover:text-foreground"
                )}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {/* Active Filter Chips */}
        <PropertiesActiveChips
          chips={activeChips}
          onOpenSheet={() => setFilterSheetOpen(true)}
        />

        {/* Card / List View or Primary Empty State */}
        {viewMode !== "map" ? (
          filteredProperties.length > 0 ? (
            <div className="space-y-8">
              <PropertiesGrid
                properties={paginatedProperties}
                onInquire={(prop) => setSelectedProperty(prop)}
                onQuickView={(prop) => setQuickViewProperty(prop)}
                layout={viewMode}
              />

              <PropertiesPagination
                currentPage={page}
                pageSize={pageSize}
                totalItems={filteredProperties.length}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                pageSizeOptions={[6, 9, 12, 18]}
                label="Estates per page:"
              />

              {/* Feedback on Search Results (#22) */}
              <div className="flex flex-col items-stretch justify-between gap-4 rounded-[6px] border border-border bg-card p-4 sm:flex-row sm:items-center sm:p-5">
                <div>
                  <p className="text-xs font-semibold text-foreground">
                    Are these results matching what you are looking for?
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Save this view for price and status alerts, or adjust
                    criteria to refine matches.
                  </p>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                  <Button
                    type="button"
                    size="sm"
                    variant={feedbackVote === "helpful" ? "primary" : "outline"}
                    onClick={() => {
                      setFeedbackVote("helpful");
                      setSaveSearchOpen(true);
                    }}
                    className="h-9 w-full cursor-pointer gap-1.5 text-xs sm:h-8 sm:w-auto"
                  >
                    <CheckCircle2 className="size-3.5" />
                    Yes - Save Preferences
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setFeedbackVote("adjust");
                      setFilterSheetOpen(true);
                    }}
                    className="h-9 w-full cursor-pointer gap-1.5 text-xs sm:h-8 sm:w-auto"
                  >
                    <SlidersHorizontal className="size-3.5" />
                    Adjust Filters
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setSaveSearchOpen(true)}
                    className="h-9 w-full cursor-pointer gap-1 text-xs text-foreground sm:h-8 sm:w-auto"
                  >
                    <Bell className="size-3.5" />
                    Notify Me
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <PropertiesEmptyState
              onReset={handleReset}
              onWidenBudget={handleWidenBudget}
              onExpandArea={handleExpandArea}
              onRelaxFilters={handleRelaxFilters}
              onSaveSearch={() => setSaveSearchOpen(true)}
              canWidenBudget={canWidenBudget}
              canExpandArea={canExpandArea}
              onOpenSheet={() => setFilterSheetOpen(true)}
              activeChips={activeChips}
            />
          )
        ) : null}
      </div>

      {/* Full-Width Interactive Portfolio Location Map Section */}
      <PropertiesMapSection
        id="properties-map"
        properties={filteredProperties}
        catalogFilters={filters}
        onResetFilters={handleReset}
        onWidenBudget={handleWidenBudget}
        onExpandArea={handleExpandArea}
        onRelaxFilters={handleRelaxFilters}
        canWidenBudget={canWidenBudget}
        canExpandArea={canExpandArea}
        showSearchAndPurpose={false}
        showViewAllButton={false}
        eager={viewMode === "map"}
        className={
          viewMode === "map"
            ? "pt-2 pb-6"
            : "mt-14 border-t border-border/70 pt-12 pb-4 sm:py-12"
        }
      />

      {saveSearchOpen && (
        <LazySaveSearchDialog
          open={saveSearchOpen}
          onOpenChange={setSaveSearchOpen}
          defaultCriteria={extractCriteriaFromCatalogFilters(filters)}
          properties={allProperties}
        />
      )}

      {/* Returning-Visitor Changes & Recently Viewed Properties */}
      <div className="w-full px-5 sm:px-8 lg:px-14">
        <RecentlyUpdatedSection properties={allProperties} />
        <RecentlyViewedSection properties={allProperties} />
      </div>

      {/* Quick View Panel */}
      {quickViewProperty && (
        <LazyPropertyQuickViewSheet
          property={quickViewProperty}
          onClose={() => setQuickViewProperty(null)}
          onInquire={(prop) => setSelectedProperty(prop)}
        />
      )}

      {/* Inquiry Sheet Modal */}
      {selectedProperty && (
        <LazyPropertyInquiryModal
          property={selectedProperty}
          onClose={() => setSelectedProperty(null)}
        />
      )}
    </>
  );
}

export function PropertiesCatalog() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paramsKey = searchParams.toString();

  const initialFilters = useMemo(
    () => parsePropertyFilterParams(new URLSearchParams(paramsKey)),
    [paramsKey]
  );

  const handleClearQuery = useCallback(() => {
    if (paramsKey) {
      router.replace("/properties", { scroll: false });
    }
  }, [paramsKey, router]);

  return (
    <PropertiesCatalogContent
      key={paramsKey || "default"}
      initialFilters={initialFilters}
      onClearQuery={handleClearQuery}
    />
  );
}

export default PropertiesCatalog;
