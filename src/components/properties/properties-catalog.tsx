"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import { PropertyInquiryModal } from "./property-inquiry-modal";
import { PropertyQuickViewSheet } from "./property-quick-view-sheet";
import { RecentlyViewedSection } from "./recently-viewed-section";
import { ListingAlertsWidget } from "./listing-alerts-widget";
import { PropertiesMapSection } from "@/components/sections/properties-map";

function PropertiesCatalogContent({
  initialFilters,
  onClearQuery,
}: {
  initialFilters: PropertyFilters;
  onClearQuery: () => void;
}) {
  const {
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
  const [viewMode, setViewMode] = useState<"list" | "map">("list");
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("focus") === "search") {
      searchInputRef.current?.focus();
    }
  }, []);

  return (
    <>
      <PropertiesHeader totalCount={totalCount} />

      <div className="w-full px-5 pt-12 sm:px-8 sm:pt-16 lg:px-14">
        {/* Sticky Control Bar: Search + Filter Sheet + List/Map Switch + Sort */}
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
          searchInputRef={searchInputRef}
        />

        {/* Active Filter Chips */}
        <PropertiesActiveChips
          chips={activeChips}
          onOpenSheet={() => setFilterSheetOpen(true)}
        />

        {/* List View or Primary Empty State */}
        {viewMode === "list" ? (
          filteredProperties.length > 0 ? (
            <div className="space-y-8">
              <PropertiesGrid
                properties={paginatedProperties}
                onInquire={(prop) => setSelectedProperty(prop)}
                onQuickView={(prop) => setQuickViewProperty(prop)}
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
            </div>
          ) : (
            <PropertiesEmptyState
              onReset={handleReset}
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
        onResetFilters={handleReset}
        showSearchAndPurpose={false}
        showViewAllButton={false}
        className={
          viewMode === "map"
            ? "pt-2 pb-6"
            : "mt-14 border-t border-border/70 pt-12 pb-4 sm:py-12"
        }
      />

      {/* Recently Viewed Properties & Portfolio Alerts */}
      <div className="w-full px-5 sm:px-8 lg:px-14">
        <RecentlyViewedSection />
        <ListingAlertsWidget
          defaultPurpose={filters.purpose}
          defaultPropertyType={filters.propertyType}
          defaultLocation={filters.location === "all" ? "" : filters.location}
        />
      </div>

      {/* Quick View Panel */}
      <PropertyQuickViewSheet
        property={quickViewProperty}
        onClose={() => setQuickViewProperty(null)}
        onInquire={(prop) => setSelectedProperty(prop)}
      />

      {/* Inquiry Sheet Modal */}
      <PropertyInquiryModal
        property={selectedProperty}
        onClose={() => setSelectedProperty(null)}
      />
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
