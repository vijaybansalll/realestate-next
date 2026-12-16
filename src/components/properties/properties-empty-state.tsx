"use client";

import { Bell, Expand, RotateCcw, SlidersHorizontal, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ActiveChip } from "./use-property-filters";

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
          ? "Widen your price ceiling, expand to all locations, or relax extra criteria with one click — or save this search for future alerts."
          : "Try refreshing or saving a custom search alert to hear as new listings launch."}
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
        {canWidenBudget && onWidenBudget && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onWidenBudget}
            className="min-h-10 cursor-pointer gap-1.5 text-xs"
          >
            <TrendingUp className="size-3.5 text-accent" />
            Widen Price Range (+25%)
          </Button>
        )}

        {canExpandArea && onExpandArea && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onExpandArea}
            className="min-h-10 cursor-pointer gap-1.5 text-xs"
          >
            <Expand className="size-3.5 text-accent" />
            Expand Map Area
          </Button>
        )}

        {activeChips.length > 0 && onRelaxFilters && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRelaxFilters}
            className="min-h-10 cursor-pointer gap-1.5 text-xs"
          >
            <SlidersHorizontal className="size-3.5 text-accent" />
            Relax Extra Filters
          </Button>
        )}

        {onSaveSearch && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onSaveSearch}
            className="min-h-10 cursor-pointer gap-1.5 text-xs"
          >
            <Bell className="size-3.5 text-accent" />
            Save Search Alert
          </Button>
        )}

        <Button
          variant="primary"
          size="sm"
          onClick={onReset}
          className="min-h-10 cursor-pointer px-5 text-xs"
        >
          <RotateCcw className="mr-1.5 size-3.5" />
          Reset All Filters
        </Button>
      </div>
    </div>
  );
}

export default PropertiesEmptyState;
