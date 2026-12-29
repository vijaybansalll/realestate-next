"use client";

import { useMemo, useState } from "react";
import {
  Search,
  X,
  SlidersHorizontal,
  RotateCcw,
  Building2,
  MapPin,
  BedDouble,
  Bath,
  ChevronDown,
} from "lucide-react";
import type { PropertyFilters } from "@/types";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/motion/select";
import { cn } from "@/lib/utils";
import { MorphLabel, MorphNumber, MorphText } from "@/components/motion/morph-text";
import { ClampedSlider } from "@/components/motion/clamped-slider";
import { LiquidPurposeSelector } from "./liquid-purpose-selector";
import {
  PROPERTY_TYPE_OPTIONS,
  LOCATION_OPTIONS,
  RENT_BUDGET_PRESETS,
  BUY_BUDGET_PRESETS,
  COMMERCIAL_USE_TYPES,
  COMMERCIAL_LEASE_TERMS,
} from "./constants";

export interface PropertyFiltersSheetProps {
  filters: PropertyFilters;
  onFilterChange: <K extends keyof PropertyFilters>(
    key: K,
    value: PropertyFilters[K]
  ) => void;
  onPurposeChange?: (mode: "all" | "buy" | "rent") => void;
  onReset: () => void;
  totalCount: number;
  filteredCount: number;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
  className?: string;
}

export function PropertyFiltersSheet({
  filters,
  onFilterChange,
  onPurposeChange,
  onReset,
  filteredCount,
  open,
  onOpenChange,
  trigger,
  className,
}: PropertyFiltersSheetProps) {
  const [showMoreFilters, setShowMoreFilters] = useState(false);

  // Convert BHK string to numeric value for AdaptiveStepper
  const bhkNumber = useMemo(() => {
    if (filters.bhk === "all") return 0;
    if (filters.bhk === "5+") return 5;
    const n = parseInt(filters.bhk, 10);
    return Number.isNaN(n) ? 0 : n;
  }, [filters.bhk]);

  const handleBhkChange = (val: number) => {
    if (val === 0) onFilterChange("bhk", "all");
    else if (val >= 5) onFilterChange("bhk", "5+");
    else onFilterChange("bhk", String(val));
  };

  // Budget Slider logic
  const isRent = filters.purpose === "rent";
  const budgetMin = 0;
  const budgetMax = isRent ? 50000 : 50000000;
  const budgetStep = isRent ? 1000 : 500000;

  const currentBudgetRange: [number, number] = [
    Math.min(filters.minBudget, budgetMax),
    Math.min(filters.maxBudget, budgetMax),
  ];

  const handleBudgetChange = (val: number | readonly number[]) => {
    if (Array.isArray(val) && val.length === 2) {
      onFilterChange("minBudget", val[0]);
      onFilterChange("maxBudget", val[1]);
    }
  };

  // Home Area Slider logic (m²)
  const handleHomeAreaChange = (val: number | readonly number[]) => {
    if (Array.isArray(val) && val.length === 2) {
      onFilterChange("minHomeArea", val[0]);
      onFilterChange("maxHomeArea", val[1]);
    }
  };

  // Land Area Slider logic (m²)
  const handleLandAreaChange = (val: number | readonly number[]) => {
    if (Array.isArray(val) && val.length === 2) {
      onFilterChange("minLandArea", val[0]);
      onFilterChange("maxLandArea", val[1]);
    }
  };

  // Formatted Budget string for display
  const formattedBudgetDisplay = useMemo(() => {
    if (isRent) {
      return `$${filters.minBudget.toLocaleString()} - $${filters.maxBudget.toLocaleString()} / mo`;
    }
    const minM = (filters.minBudget / 1000000).toFixed(1);
    const maxM = (filters.maxBudget / 1000000).toFixed(1);
    return `$${minM}M - $${maxM}M`;
  }, [filters.minBudget, filters.maxBudget, isRent]);

  const handlePurpose = (mode: "all" | "buy" | "rent") => {
    if (onPurposeChange) {
      onPurposeChange(mode);
    } else {
      onFilterChange("purpose", mode);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      {/* Trigger: User supplied or Default Button */}
      {trigger ? (
        <SheetTrigger render={<div>{trigger}</div>} />
      ) : (
        <SheetTrigger
          render={
            <Button
              variant="secondary"
              className={cn(
                "group relative flex min-h-10 items-center gap-2 px-4 py-2.5 transition-transform active:scale-95",
                className
              )}
            />
          }
        >
          <SlidersHorizontal className="size-3.5 text-muted-foreground" />
          <span>Filters</span>
        </SheetTrigger>
      )}

      {/* Filter Drawer Sheet Content */}
      <SheetContent
        side="right"
        className="flex h-dvh max-h-screen w-full! max-w-full! flex-col overflow-hidden border-l border-border bg-card p-0 text-foreground sm:max-w-xl! data-[side=right]:sm:max-w-xl!"
      >
        {/* Header */}
        <SheetHeader className="shrink-0 border-b border-border px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5 pr-8">
            <SlidersHorizontal className="size-4 text-muted-foreground" />
            <div>
              <SheetTitle className="font-heading text-lg font-normal tracking-tight text-foreground sm:text-xl">
                Filter Residences
              </SheetTitle>
              <SheetDescription className="mt-0.5 text-xs text-muted-foreground">
                Refine residences by setting, scale, and offering range
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        {/* Scrollable Filters Body */}
        <div
          data-lenis-prevent
          onWheel={(e) => e.stopPropagation()}
          className="custom-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6"
        >
          {/* 1. Transaction Type (Liquid Component) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-foreground">
                Acquisition Purpose
              </label>
              <span className="text-xs font-medium text-accent">
                {filters.purpose === "all"
                  ? "All Modes"
                  : filters.purpose === "buy"
                    ? "Purchase Only"
                    : "Lease Only"}
              </span>
            </div>
            <LiquidPurposeSelector
              value={filters.purpose}
              onChange={handlePurpose}
            />
          </div>

          {/* 2. Keyword Search */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">
              Search Keyword
            </label>
            <div className="relative">
              <Search className="absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => onFilterChange("search", e.target.value)}
                placeholder="Search title, location, architectural features..."
                className="h-10 w-full rounded-md border border-border/80 bg-background py-2 pr-9 pl-9 text-xs text-foreground transition-colors placeholder:text-muted-foreground focus:border-accent focus:outline-none sm:text-sm"
              />
              {filters.search && (
                <Button
                  type="button"
                  variant="secondary"
                  size="icon-xs"
                  onClick={() => onFilterChange("search", "")}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg"
                  aria-label="Clear search"
                >
                  <X className="size-3.5" />
                </Button>
              )}
            </div>
          </div>

          {/* 3. Classification & Region */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* Property Type Select */}
            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                <Building2 className="size-3.5 text-muted-foreground" />
                <span>Property Type</span>
              </label>
              <Select
                value={filters.propertyType}
                onValueChange={(val) =>
                  onFilterChange(
                    "propertyType",
                    val as PropertyFilters["propertyType"]
                  )
                }
              >
                <SelectTrigger className="h-10 w-full rounded-lg border-border bg-background py-2 text-xs text-foreground">
                  <SelectValue placeholder="All Property Types" />
                </SelectTrigger>
                <SelectContent className="z-50 rounded-lg border-border bg-popover text-xs text-popover-foreground shadow-lg">
                  {PROPERTY_TYPE_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Region Select */}
            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                <MapPin className="size-3.5 text-muted-foreground" />
                <span>Region / Location</span>
              </label>
              <Select
                value={filters.location}
                onValueChange={(val) => onFilterChange("location", val)}
              >
                <SelectTrigger className="h-10 w-full rounded-lg border-border bg-background py-2 text-xs text-foreground">
                  <SelectValue placeholder="All Locations" />
                </SelectTrigger>
                <SelectContent className="z-50 rounded-lg border-border bg-popover text-xs text-popover-foreground shadow-lg">
                  {LOCATION_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* 4. Budget Range Slider */}
          <div className="space-y-3 border-t border-border/70 pt-4">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-foreground">
                Budget Range
              </label>
              <span className="text-xs font-semibold text-foreground tabular-nums">
                <MorphText>{formattedBudgetDisplay}</MorphText>
              </span>
            </div>

            <Slider
              min={budgetMin}
              max={budgetMax}
              step={budgetStep}
              value={currentBudgetRange}
              onValueChange={handleBudgetChange}
            />

            <div className="flex flex-wrap gap-2 pt-1">
              {(isRent ? RENT_BUDGET_PRESETS : BUY_BUDGET_PRESETS).map((p) => {
                const isSelected =
                  filters.minBudget === p.min && filters.maxBudget === p.max;
                return (
                  <Button
                    key={p.label}
                    type="button"
                    size="sm"
                    variant={isSelected ? "primary" : "outline"}
                    aria-pressed={isSelected}
                    onClick={() => {
                      onFilterChange("minBudget", p.min);
                      onFilterChange("maxBudget", p.max);
                    }}
                    className={cn(
                      "h-8 cursor-pointer rounded-lg px-2.5 text-xs font-medium transition-colors",
                      isSelected &&
                        "border-primary bg-primary text-primary-foreground"
                    )}
                  >
                    {p.label}
                  </Button>
                );
              })}
            </div>
          </div>

          {/* Progressively Reveal Advanced Filters */}
          <div className="border-t border-border/70 pt-3">
            <button
              type="button"
              onClick={() => setShowMoreFilters((prev) => !prev)}
              aria-expanded={showMoreFilters}
              className="flex h-9 w-full cursor-pointer items-center justify-between rounded-lg px-1 text-left text-xs font-semibold text-foreground hover:text-accent"
            >
              <span>More filters</span>
              <ChevronDown
                className={cn(
                  "size-4 text-muted-foreground transition-transform duration-200",
                  showMoreFilters && "rotate-180"
                )}
              />
            </button>
          </div>

          {showMoreFilters && (
            <div className="space-y-4 border-t border-border/70 pt-4">
              {/* Bedrooms & Bathrooms */}
              <div className="space-y-3">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <BedDouble className="size-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs font-medium text-foreground">
                          Bedrooms
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          <MorphText>
                            {filters.bhk === "all"
                              ? "Any bedroom count"
                              : `Minimum ${filters.bhk} BHK`}
                          </MorphText>
                        </p>
                      </div>
                    </div>
                  </div>
                  <ClampedSlider
                    size="sm"
                    value={bhkNumber}
                    onValueChange={handleBhkChange}
                    min={0}
                    max={5}
                    step={1}
                    minPillPercent={36}
                    ariaLabel="Minimum bedrooms"
                    formatValue={(val) =>
                      val === 0 ? "Any" : val >= 5 ? "5+ BHK" : `${val} BHK`
                    }
                    formatMax={() => "5+ BHK"}
                  />
                </div>

                <div className="space-y-2.5 border-t border-border/70 pt-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <Bath className="size-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs font-medium text-foreground">
                          Bathrooms
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          <MorphText>
                            {filters.bathrooms === 0
                              ? "Any bathroom count"
                              : `Minimum ${filters.bathrooms}+ baths`}
                          </MorphText>
                        </p>
                      </div>
                    </div>
                  </div>
                  <ClampedSlider
                    size="sm"
                    value={filters.bathrooms}
                    onValueChange={(val) => onFilterChange("bathrooms", val)}
                    min={0}
                    max={6}
                    step={1}
                    minPillPercent={36}
                    ariaLabel="Minimum bathrooms"
                    formatValue={(val) =>
                      val === 0 ? "Any" : `${val}+ Baths`
                    }
                    formatMax={() => "6+ Baths"}
                  />
                </div>
              </div>

              {/* Area Specifications */}
              <div className="space-y-3.5 border-t border-border/70 pt-3.5">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-medium text-foreground">
                      Home Living Area
                    </label>
                    <span className="text-xs font-medium text-foreground tabular-nums">
                      <MorphNumber>{filters.minHomeArea}</MorphNumber> m² -{" "}
                      <MorphNumber>{filters.maxHomeArea}</MorphNumber> m²
                    </span>
                  </div>
                  <Slider
                    min={0}
                    max={2000}
                    step={25}
                    value={[filters.minHomeArea, filters.maxHomeArea]}
                    onValueChange={handleHomeAreaChange}
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-medium text-foreground">
                      Land Parcel Area
                    </label>
                    <span className="text-xs font-medium text-foreground tabular-nums">
                      <MorphNumber>{filters.minLandArea}</MorphNumber> m² -{" "}
                      <MorphNumber>{filters.maxLandArea}</MorphNumber> m²
                    </span>
                  </div>
                  <Slider
                    min={0}
                    max={10000}
                    step={100}
                    value={[filters.minLandArea, filters.maxLandArea]}
                    onValueChange={handleLandAreaChange}
                  />
                </div>
              </div>

              {/* Featured & Luxury Toggles */}
              <div className="space-y-2.5 border-t border-border/70 pt-3.5">
                <div className="flex items-center justify-between py-1">
                  <span className="text-xs font-medium text-foreground">
                    Featured Properties Only
                  </span>
                  <Switch
                    checked={filters.featuredOnly}
                    onCheckedChange={(checked) =>
                      onFilterChange("featuredOnly", Boolean(checked))
                    }
                  />
                </div>

                <div className="flex items-center justify-between py-1">
                  <span className="text-xs font-medium text-foreground">
                    Signature Portfolio Only
                  </span>
                  <Switch
                    checked={filters.luxuryOnly}
                    onCheckedChange={(checked) =>
                      onFilterChange("luxuryOnly", Boolean(checked))
                    }
                  />
                </div>

                <div className="flex items-center justify-between py-1">
                  <span className="text-xs font-medium text-foreground">
                    Waterfront &amp; Coastal Setting
                  </span>
                  <Switch
                    checked={Boolean(filters.waterfrontOnly)}
                    onCheckedChange={(checked) =>
                      onFilterChange("waterfrontOnly", Boolean(checked))
                    }
                  />
                </div>
              </div>

              {/* Commercial Property Filters */}
              {(filters.propertyType === "commercial" ||
                filters.propertyType === "all") && (
                <div className="space-y-3 border-t border-border/70 pt-3.5">
                  <span className="block text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                    Commercial Criteria
                  </span>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-foreground">
                        Use Type
                      </label>
                      <Select
                        value={filters.commercialUseType || "all"}
                        onValueChange={(val) =>
                          onFilterChange("commercialUseType", val)
                        }
                      >
                        <SelectTrigger className="h-9 rounded-lg border-border bg-background text-xs">
                          <SelectValue placeholder="All Use Types" />
                        </SelectTrigger>
                        <SelectContent className="z-90 rounded-lg border-border bg-popover text-xs">
                          {COMMERCIAL_USE_TYPES.map((useType) => (
                            <SelectItem key={useType} value={useType}>
                              {useType === "all" ? "All Use Types" : useType}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-medium text-foreground">
                        Lease / Ownership Term
                      </label>
                      <Select
                        value={filters.commercialLeaseTerm || "all"}
                        onValueChange={(val) =>
                          onFilterChange("commercialLeaseTerm", val)
                        }
                      >
                        <SelectTrigger className="h-9 rounded-lg border-border bg-background text-xs">
                          <SelectValue placeholder="Any Term" />
                        </SelectTrigger>
                        <SelectContent className="z-90 rounded-lg border-border bg-popover text-xs">
                          {COMMERCIAL_LEASE_TERMS.map((term) => (
                            <SelectItem key={term} value={term}>
                              {term === "all" ? "Any Term" : term}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-medium text-foreground">
                        Zoning Code
                      </label>
                      <input
                        type="text"
                        value={filters.commercialZoning || ""}
                        onChange={(e) =>
                          onFilterChange("commercialZoning", e.target.value)
                        }
                        placeholder="e.g. C-2, MU-1"
                        className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-foreground">
                        Min Parking Spaces
                      </label>
                      <ClampedSlider
                        size="sm"
                        min={0}
                        max={20}
                        step={1}
                        unit="spots"
                        minPillPercent={40}
                        ariaLabel="Minimum parking spaces"
                        value={Math.min(20, filters.minParking || 0)}
                        onValueChange={(val) =>
                          onFilterChange("minParking", val)
                        }
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sticky Touch-Friendly Footer Actions */}
        <SheetFooter className="shrink-0 border-t border-border bg-card px-5 py-3.5 sm:px-6">
          <div className="flex w-full items-center gap-2.5">
            <Button
              type="button"
              variant="secondary"
              size="lg"
              onClick={onReset}
              className="h-10 flex-1 cursor-pointer gap-1.5 text-xs font-semibold transition-transform active:scale-[0.98]"
            >
              <RotateCcw className="size-3.5" />
              <span>Reset All</span>
            </Button>
            <Button
              type="button"
              variant="primary"
              size="lg"
              onClick={() => onOpenChange?.(false)}
              className="h-10 flex-[1.4] cursor-pointer text-xs font-semibold shadow-md transition-transform active:scale-[0.98]"
            >
              Apply Filters (<MorphNumber>{filteredCount}</MorphNumber>{" "}
              <MorphLabel>
                {filteredCount === 1 ? "Match" : "Matches"}
              </MorphLabel>
              )
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

export default PropertyFiltersSheet;
