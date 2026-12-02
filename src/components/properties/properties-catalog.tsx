"use client";

import { useState } from "react";
import type { Property } from "@/types";
import { PropertiesPagination } from "./properties-pagination";
import { usePropertyFilters } from "./use-property-filters";
import { PropertiesHeader } from "./properties-header";
import { PropertiesControlBar } from "./properties-control-bar";
import { PropertiesActiveChips } from "./properties-active-chips";
import { PropertiesGrid } from "./properties-grid";
import { PropertiesEmptyState } from "./properties-empty-state";
import { PropertyInquiryModal } from "./property-inquiry-modal";
import { PropertiesMapSection } from "@/components/sections/properties-map";

export function PropertiesCatalog() {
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
  } = usePropertyFilters();

  const [selectedProperty, setSelectedProperty] = useState<Property | null>(
    null
  );

  return (
    <>
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header with Breadcrumb & Walkthrough link */}
        <PropertiesHeader totalCount={totalCount} />

        {/* Control Bar: Search + Filter Sheet Trigger + Sort */}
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
        />

        {/* Active Filter Chips */}
        <PropertiesActiveChips
          chips={activeChips}
          onOpenSheet={() => setFilterSheetOpen(true)}
        />

        {/* Estates Grid with Pagination or Empty State */}
        {filteredProperties.length > 0 ? (
          <div className="space-y-8">
            <PropertiesGrid
              properties={paginatedProperties}
              onInquire={(prop) => setSelectedProperty(prop)}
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
          />
        )}
      </div>

      {/* Full-Width Interactive Portfolio Location Map Section */}
      <PropertiesMapSection
        id="properties-map"
        properties={filteredProperties}
        onResetFilters={handleReset}
        showSearchAndPurpose={false}
        showViewAllButton={false}
        className="mt-14 border-t border-neutral-200/80 pt-12 pb-4 sm:py-12 dark:border-neutral-800/80"
      />

      {/* Inquiry Sheet Modal */}
      <PropertyInquiryModal
        property={selectedProperty}
        onClose={() => setSelectedProperty(null)}
      />
    </>
  );
}

export default PropertiesCatalog;
