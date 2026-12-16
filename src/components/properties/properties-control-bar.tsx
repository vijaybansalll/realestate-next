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
    <div className="mb-10 border-y border-border bg-background/95 py-4 backdrop-blur-md md:sticky md:top-20 md:z-30">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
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

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Catalog view mode"
            className="inline-flex rounded-[4px] border border-border bg-secondary/40 p-0.5"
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
                    "relative inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-[3px] px-2.5 py-1 text-xs font-medium transition-colors",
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

          <div className="flex items-center gap-1.5">
            <ArrowUpDown className="hidden size-3.5 text-muted-foreground sm:block" />
            <div className="relative z-40 w-40">
              <Select
                value={filters.sortBy}
                onValueChange={(val) =>
                  onFilterChange("sortBy", val as PropertyFilters["sortBy"])
                }
              >
                <SelectTrigger className="min-h-9 rounded-[4px] border-border bg-card py-1.5 text-xs text-foreground">
                  <SelectValue placeholder="Featured First" />
                </SelectTrigger>
                <SelectContent className="z-50 rounded-[4px] border-border bg-popover text-xs text-popover-foreground">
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
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-[4px] border border-primary bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              <Bell className="size-3.5" />
              <span>Save Search</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default PropertiesControlBar;
