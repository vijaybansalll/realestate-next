"use client";

import type { RefObject } from "react";
import {
  Search,
  X,
  ArrowUpDown,
  MapPin,
  LayoutGrid,
} from "lucide-react";
import type { PropertyFilters } from "@/types";
import { Button } from "@/components/ui/button";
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
  viewMode: "list" | "map";
  onViewModeChange: (mode: "list" | "map") => void;
  searchInputRef?: RefObject<HTMLInputElement | null>;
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
  searchInputRef,
}: PropertiesControlBarProps) {
  return (
    <div className="mb-10 space-y-3 border-y border-border bg-background/95 py-4 backdrop-blur-md md:sticky md:top-20 md:z-30">
      {/* Primary Row: Search + One Filter Button */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            ref={searchInputRef}
            type="text"
            value={filters.search}
            onChange={(e) => onFilterChange("search", e.target.value)}
            placeholder="Search residences, neighborhoods, or cities..."
            className="min-h-11 w-full rounded-[4px] border border-border bg-card py-2.5 pr-9 pl-10 text-xs text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none sm:text-sm"
          />
          {filters.search && (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => onFilterChange("search", "")}
              className="absolute top-1/2 right-2.5 -translate-y-1/2"
              aria-label="Clear search"
            >
              <X className="size-3.5" />
            </Button>
          )}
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
      </div>

      {/* Secondary Quiet Control Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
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

        <div className="flex items-center gap-3">
          <div
            role="group"
            aria-label="Catalog view mode"
            className="inline-flex rounded-[4px] border border-border bg-secondary/40 p-0.5"
          >
            <button
              type="button"
              onClick={() => onViewModeChange("list")}
              aria-pressed={viewMode === "list"}
              className={cn(
                "inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-[3px] px-2.5 py-1 text-xs font-medium transition-colors",
                viewMode === "list"
                  ? "bg-card text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <LayoutGrid className="size-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange("map")}
              aria-pressed={viewMode === "map"}
              className={cn(
                "inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-[3px] px-2.5 py-1 text-xs font-medium transition-colors",
                viewMode === "map"
                  ? "bg-card text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <MapPin className="size-3.5" />
              Map
            </button>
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
        </div>
      </div>
    </div>
  );
}

export default PropertiesControlBar;
