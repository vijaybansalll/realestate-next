"use client";

import { ArrowUpDown, Bell, LayoutGrid, List, MapPin } from "lucide-react";
import type { PropertyFilters } from "@/types";
import { MotionLayoutPill } from "@/components/motion/reveal";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/motion/select";
import { PropertyFiltersSheet } from "./property-filters-sheet";
import { SORT_OPTIONS } from "./constants";
import { cn } from "@/lib/utils";

export interface PropertiesControlBarProps {
  filters: PropertyFilters;
  onFilterChange: <K extends keyof PropertyFilters>(
    key: K,
    value: PropertyFilters[K]
  ) => void;
  onPurposeChange?: (mode: "all" | "buy" | "rent") => void;
  onReset: () => void;
  totalCount: number;
  filteredCount: number;
  activeChipsCount: number;
  filterSheetOpen: boolean;
  onFilterSheetOpenChange: (open: boolean) => void;
  viewMode: "card" | "list" | "map";
  onViewModeChange: (mode: "card" | "list" | "map") => void;
  onOpenSaveSearch?: () => void;
}

export function PropertiesControlBar({
  filters,
  onFilterChange,
  onPurposeChange,
  onReset,
  totalCount,
  filteredCount,
  activeChipsCount,
  filterSheetOpen,
  onFilterSheetOpenChange,
  viewMode,
  onViewModeChange,
  onOpenSaveSearch,
}: PropertiesControlBarProps) {
  return (
    <div className="mb-8 border-y border-border bg-background/95 py-3.5 backdrop-blur-md sm:mb-10 sm:py-4 md:sticky md:top-20 md:z-30">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-3">
            <span>
              <strong className="font-medium text-foreground">
                {filteredCount}
              </strong>{" "}
              of {totalCount} residences
            </span>
            {activeChipsCount > 0 && (
              <button
                type="button"
                onClick={onReset}
                className="cursor-pointer font-medium text-accent hover:underline"
              >
                Clear filters ({activeChipsCount})
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between lg:justify-end">
          <div
            role="group"
            aria-label="Catalog view mode"
            className="grid w-full grid-cols-3 rounded-lg border border-border/80 bg-secondary/45 p-0.5 shadow-2xs sm:inline-flex sm:w-auto"
          >
            {(
              [
                { id: "card", label: "Card", icon: LayoutGrid },
                { id: "list", label: "List", icon: List },
                { id: "map", label: "Map", icon: MapPin },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const isSelected = viewMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onViewModeChange(id)}
                  aria-pressed={isSelected}
                  className={cn(
                    "relative inline-flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors sm:min-h-8",
                    isSelected
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {isSelected && (
                    <MotionLayoutPill
                      layoutId="catalog-view-mode-pill"
                      className="bg-card shadow-xs"
                    />
                  )}
                  <Icon className="relative z-10 size-3.5" />
                  <span className="relative z-10">{label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:flex-none">
              <ArrowUpDown className="hidden size-3.5 shrink-0 text-muted-foreground sm:block" />
              <div className="relative z-40 w-full sm:w-44">
                <Select
                  value={filters.sortBy}
                  onValueChange={(val) =>
                    onFilterChange("sortBy", val as PropertyFilters["sortBy"])
                  }
                >
                  <SelectTrigger className="min-h-10 rounded-lg border-input bg-surface-raised/85 py-1.5 text-xs text-foreground shadow-xs dark:bg-card/90 sm:min-h-9">
                    <SelectValue placeholder="Featured First" />
                  </SelectTrigger>
                  <SelectContent className="z-50 rounded-xl border-border/85 bg-popover/95 text-xs text-popover-foreground shadow-xl backdrop-blur-md">
                    {SORT_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <PropertyFiltersSheet
              filters={filters}
              onFilterChange={onFilterChange}
              onPurposeChange={onPurposeChange}
              onReset={onReset}
              totalCount={totalCount}
              filteredCount={filteredCount}
              open={filterSheetOpen}
              onOpenChange={onFilterSheetOpenChange}
            />

            {onOpenSaveSearch && (
              <button
                type="button"
                onClick={onOpenSaveSearch}
                className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-primary bg-primary px-3.5 py-1.5 text-xs font-medium text-primary-foreground shadow-xs transition-all hover:opacity-92 active:scale-[0.98] sm:min-h-9 sm:w-auto"
              >
                <Bell className="size-3.5" />
                <span>Save Search</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default PropertiesControlBar;
