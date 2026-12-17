"use client";

import type { ActiveChip } from "./use-property-filters";
import { SearchRecoveryActions } from "./search-recovery-actions";

export interface PropertiesEmptyStateProps {
  onReset: () => void;
  onWidenBudget?: () => void;
  onExpandArea?: () => void;
  onRelaxFilters?: () => void;
  onSaveSearch?: () => void;
  onOpenSheet?: () => void;
  canWidenBudget?: boolean;
  canExpandArea?: boolean;
  activeChips?: ActiveChip[];
}

export function PropertiesEmptyState({
  onReset,
  onWidenBudget,
  onExpandArea,
  onRelaxFilters,
  onSaveSearch,
  canWidenBudget = false,
  canExpandArea = false,
  activeChips = [],
}: PropertiesEmptyStateProps) {
  return (
    <div className="my-12 rounded-[6px] border border-border bg-card px-6 py-12 text-center">
      <h3 className="font-heading text-2xl font-normal text-foreground">
        {activeChips.length > 0
          ? "No properties match this exact combination"
          : "No properties are available right now"}
      </h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
        {activeChips.length > 0
          ? "Widen your price ceiling, expand to all locations, or relax extra criteria with one click - or save this search for future alerts."
          : "Try refreshing or saving a custom search alert to hear as new listings launch."}
      </p>

      <div className="mt-6">
        <SearchRecoveryActions
          onReset={onReset}
          onWidenBudget={onWidenBudget}
          onExpandArea={onExpandArea}
          onRelaxFilters={onRelaxFilters}
          onSaveSearch={onSaveSearch}
          canWidenBudget={canWidenBudget}
          canExpandArea={canExpandArea}
          canRelaxFilters={activeChips.length > 0}
          relaxLabel="Relax Extra Filters"
          resetLabel="Reset All Filters"
        />
      </div>
    </div>
  );
}

export default PropertiesEmptyState;
