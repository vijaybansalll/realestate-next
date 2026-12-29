"use client";

import { ArrowUpDown, Bell, LayoutGrid, List, MapPin, X } from "lucide-react";
import { motion } from "motion/react";
import type { PropertyFilters } from "@/types";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/motion/select";
import { PropertyFiltersSheet } from "./property-filters-sheet";
import { SORT_OPTIONS } from "./constants";
import { MorphLabel, MorphNumber } from "@/components/motion/morph-text";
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

const PURPOSE_TABS = [
  { id: "all", label: "All" },
  { id: "buy", label: "For Sale" },
  { id: "rent", label: "For Lease" },
] as const;

const BAR_EASE = [0.22, 1, 0.36, 1] as const;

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
  const currentPurpose: "all" | "buy" | "rent" =
    filters.purpose === "buy" || filters.purpose === "rent"
      ? filters.purpose
      : "all";

  return (
    <div className="mb-8 border-b border-border bg-background/95 backdrop-blur-xl sm:mb-10 md:sticky md:top-[72px] md:z-30">
      <div className="flex flex-col gap-3 py-3 lg:flex-row lg:items-center lg:justify-between lg:gap-6 lg:py-0">
        {/* Left: Editorial underlined purpose tabs + crisp result readout */}
        <div className="flex flex-wrap items-center justify-between gap-4 sm:justify-start lg:gap-6">
          {onPurposeChange && (
            <nav
              aria-label="Listing purpose"
              className="flex items-center gap-5 sm:gap-6"
            >
              {PURPOSE_TABS.map((tab) => {
                const active = currentPurpose === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onPurposeChange(tab.id)}
                    className={cn(
                      "relative cursor-pointer py-2 text-xs font-medium tracking-[0.02em] whitespace-nowrap transition-colors lg:py-4",
                      active
                        ? "text-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {tab.label}
                    {active && (
                      <motion.span
                        layoutId="catalog-purpose-underline"
                        transition={{ duration: 0.28, ease: BAR_EASE }}
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-[2px] bg-accent"
                      />
                    )}
                  </button>
                );
              })}
            </nav>
          )}

          <span
            aria-hidden="true"
            className="hidden h-4 w-px bg-border sm:inline-block"
          />

          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="tabular-nums">
              <strong className="font-medium text-foreground">
                <MorphNumber>{filteredCount}</MorphNumber>
              </strong>
              {filteredCount !== totalCount && (
                <span className="text-muted-foreground">
                  {" "}
                  of <MorphNumber>{totalCount}</MorphNumber>
                </span>
              )}{" "}
              <MorphLabel>
                {filteredCount === 1 ? "residence" : "residences"}
              </MorphLabel>
            </span>

            {activeChipsCount > 0 && (
              <button
                type="button"
                onClick={onReset}
                className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-accent transition-opacity hover:opacity-75"
              >
                <X className="size-3" />
                <span>
                  Clear (<MorphNumber>{activeChipsCount}</MorphNumber>)
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Right: Quiet architectural toolbar controls */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 lg:py-2.5">
          {/* Sort dropdown (minimal borderless feel) */}
          <div className="relative z-40 flex min-w-0 flex-1 items-center sm:w-40 sm:flex-none">
            <Select
              value={filters.sortBy}
              onValueChange={(val) =>
                onFilterChange("sortBy", val as PropertyFilters["sortBy"])
              }
            >
              <SelectTrigger className="h-9 w-full rounded-[4px] border-border/80 bg-transparent px-3 text-xs text-foreground shadow-none hover:border-foreground/30">
                <ArrowUpDown className="mr-1.5 size-3.5 shrink-0 text-muted-foreground" />
                <SelectValue placeholder="Featured First" />
              </SelectTrigger>
              <SelectContent className="z-50 rounded-[6px] border-border bg-popover text-xs text-popover-foreground shadow-xl">
                {SORT_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <span
            aria-hidden="true"
            className="hidden h-5 w-px bg-border sm:inline-block"
          />

          {/* Compact Grid / List / Map view toggle */}
          <div
            role="group"
            aria-label="Catalog view mode"
            className="inline-flex items-center rounded-[4px] border border-border/80 p-0.5"
          >
            {(
              [
                { id: "card", label: "Grid", icon: LayoutGrid },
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
                  aria-label={`${label} view`}
                  title={`${label} view`}
                  className={cn(
                    "relative inline-flex size-8 cursor-pointer items-center justify-center rounded-[3px] transition-colors",
                    isSelected
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Icon className="size-3.5" />
                </button>
              );
            })}
          </div>

          {/* Filter Drawer Trigger */}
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

          {/* Sharp architectural Save Alert button */}
          {onOpenSaveSearch && (
            <button
              type="button"
              onClick={onOpenSaveSearch}
              className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-[4px] bg-foreground px-3.5 text-xs font-medium text-background transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              <Bell className="size-3.5" />
              <span className="whitespace-nowrap">Save alert</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default PropertiesControlBar;
