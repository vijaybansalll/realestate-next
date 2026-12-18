"use client";

import { useState, useMemo, useCallback } from "react";
import { useProperties } from "@/hooks";
import type { PropertyFilters, PropertyType } from "@/types";
import { INITIAL_FILTERS } from "./constants";
import {
  getEffectiveCommercialDetails,
  isWaterfrontProperty,
} from "@/lib/saved-searches";

const VALID_TYPES = new Set<PropertyType>([
  "estate",
  "villa",
  "penthouse",
  "townhouse",
  "apartment",
  "commercial",
]);

const VALID_BHK = new Set(["all", "1", "2", "3", "4", "5+"]);

export function parsePropertyFilterParams(
  params: Pick<URLSearchParams, "get">,
  base: PropertyFilters = INITIAL_FILTERS
): PropertyFilters {
  const next: PropertyFilters = { ...base };

  const rawPurpose = params.get("purpose")?.toLowerCase().trim();
  if (rawPurpose === "buy" || rawPurpose === "rent" || rawPurpose === "all") {
    next.purpose = rawPurpose;
    if (rawPurpose === "rent" && next.maxBudget > 100000) {
      next.minBudget = 0;
      next.maxBudget = 50000;
    } else if (
      (rawPurpose === "buy" || rawPurpose === "all") &&
      next.maxBudget <= 50000
    ) {
      next.minBudget = 0;
      next.maxBudget = 50000000;
    }
  }

  const rawSearch = (params.get("search") ?? params.get("q") ?? "").trim();
  if (rawSearch) {
    next.search = rawSearch;
  }

  const rawType = (params.get("type") ?? params.get("propertyType") ?? "")
    .toLowerCase()
    .trim();
  if (rawType === "all" || VALID_TYPES.has(rawType as PropertyType)) {
    next.propertyType = rawType as PropertyFilters["propertyType"];
  }

  const rawLocation = (
    params.get("location") ??
    params.get("area") ??
    ""
  ).trim();
  if (rawLocation) {
    next.location = rawLocation.toLowerCase() === "all" ? "all" : rawLocation;
  }

  const rawBhk = params.get("bhk")?.trim();
  if (rawBhk && VALID_BHK.has(rawBhk)) {
    next.bhk = rawBhk;
  }

  const numParam = (key: string) => {
    const raw = params.get(key);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : null;
  };

  const bathrooms = numParam("bathrooms");
  if (bathrooms !== null && bathrooms >= 0) next.bathrooms = bathrooms;
  const minBudget = numParam("minBudget");
  if (minBudget !== null && minBudget >= 0) next.minBudget = minBudget;
  const maxBudget = numParam("maxBudget");
  if (maxBudget !== null && maxBudget > 0) next.maxBudget = maxBudget;
  const minHomeArea = numParam("minHomeArea");
  if (minHomeArea !== null && minHomeArea >= 0) next.minHomeArea = minHomeArea;
  const maxHomeArea = numParam("maxHomeArea");
  if (maxHomeArea !== null && maxHomeArea > 0) next.maxHomeArea = maxHomeArea;
  const minLandArea = numParam("minLandArea");
  if (minLandArea !== null && minLandArea >= 0) next.minLandArea = minLandArea;
  const maxLandArea = numParam("maxLandArea");
  if (maxLandArea !== null && maxLandArea > 0) next.maxLandArea = maxLandArea;

  if (params.get("luxuryOnly") === "1") next.luxuryOnly = true;
  if (params.get("featuredOnly") === "1") next.featuredOnly = true;
  if (params.get("hasPool") === "1") next.hasPool = true;
  if (params.get("waterfront") === "1") next.waterfrontOnly = true;

  const commUse = params.get("commercialUseType")?.trim();
  if (commUse) next.commercialUseType = commUse;
  const commZoning = params.get("commercialZoning")?.trim();
  if (commZoning) next.commercialZoning = commZoning;
  const commTerm = params.get("commercialLeaseTerm")?.trim();
  if (commTerm) next.commercialLeaseTerm = commTerm;
  const minParking = numParam("minParking");
  if (minParking !== null && minParking >= 0) next.minParking = minParking;

  const sortBy = params.get("sortBy")?.trim();
  if (
    sortBy === "featured" ||
    sortBy === "newest" ||
    sortBy === "price-asc" ||
    sortBy === "price-desc" ||
    sortBy === "homeArea-desc"
  ) {
    next.sortBy = sortBy;
  }

  const preset = params.get("preset")?.trim().toLowerCase();
  if (preset === "waterfront") next.waterfrontOnly = true;
  if (preset === "recently-added") next.sortBy = "newest";
  if (preset === "under-budget") {
    next.maxBudget = next.purpose === "rent" ? 20000 : 10000000;
  }

  return next;
}

export function buildPropertiesSearchHref(filters: {
  purpose?: "all" | "buy" | "rent";
  search?: string;
  propertyType?: string;
  location?: string;
  bhk?: string;
}): string {
  const params = new URLSearchParams();

  if (filters.purpose && filters.purpose !== "all") {
    params.set("purpose", filters.purpose);
  }
  const trimmedSearch = filters.search?.trim();
  if (trimmedSearch) {
    params.set("search", trimmedSearch);
  }
  if (filters.propertyType && filters.propertyType !== "all") {
    params.set("type", filters.propertyType);
  }
  if (filters.location && filters.location !== "all") {
    params.set("location", filters.location);
  }
  if (filters.bhk && filters.bhk !== "all") {
    params.set("bhk", filters.bhk);
  }

  const query = params.toString();
  return query ? `/properties?${query}` : "/properties";
}

export interface ActiveChip {
  id: string;
  label: string;
  onRemove: () => void;
}

export function usePropertyFilters(
  initial = INITIAL_FILTERS,
  onAfterReset?: () => void
) {
  const { properties: propertiesList } = useProperties({
    refreshOnFocus: true,
  });
  const [filters, setFilters] = useState<PropertyFilters>(initial);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(6);

  const handleFilterChange = useCallback(
    <K extends keyof PropertyFilters>(key: K, value: PropertyFilters[K]) => {
      setFilters((prev) => ({
        ...prev,
        [key]: value,
      }));
      setPage(1);
    },
    []
  );

  const handleReset = useCallback(() => {
    setFilters(INITIAL_FILTERS);
    setPage(1);
    onAfterReset?.();
  }, [onAfterReset]);

  const handlePurposeChange = useCallback((mode: "all" | "buy" | "rent") => {
    setFilters((prev) => {
      const next = { ...prev, purpose: mode };
      if (mode === "rent" && prev.maxBudget > 100000) {
        next.minBudget = 0;
        next.maxBudget = 50000;
      } else if (
        (mode === "buy" || mode === "all") &&
        prev.maxBudget <= 50000
      ) {
        next.minBudget = 0;
        next.maxBudget = 50000000;
      }
      return next;
    });
    setPage(1);
  }, []);

  // Filtered & Sorted properties
  const filteredProperties = useMemo(() => {
    const dataSource = propertiesList;
    return dataSource
      .filter((property) => {
        // 1. Purpose filter (Buy vs Rent)
        if (filters.purpose !== "all" && property.purpose !== filters.purpose) {
          return false;
        }

        // 2. Search query (ID, Name, Address/Location, Type, Size/Area, Features, or Overview)
        if (filters.search.trim()) {
          const q = filters.search.toLowerCase().trim();
          const matchId = property.id.toLowerCase().includes(q);
          const matchTitle = property.title.toLowerCase().includes(q);
          const matchLocation = property.location.toLowerCase().includes(q);
          const matchType = property.type.toLowerCase().includes(q);
          const matchSize = property.size.toLowerCase().includes(q);
          const matchDescription = (property.description || "")
            .toLowerCase()
            .includes(q);
          const matchFeature = property.features?.some((f) =>
            f.toLowerCase().includes(q)
          );
          if (
            !matchId &&
            !matchTitle &&
            !matchLocation &&
            !matchType &&
            !matchSize &&
            !matchDescription &&
            !matchFeature
          ) {
            return false;
          }
        }

        // 3. Property Type filter
        if (
          filters.propertyType !== "all" &&
          property.type !== filters.propertyType
        ) {
          return false;
        }

        // 4. Location / Region filter
        if (
          filters.location !== "all" &&
          !property.location
            .toLowerCase()
            .includes(filters.location.toLowerCase())
        ) {
          return false;
        }

        // 5. BHK Bedrooms filter
        if (filters.bhk !== "all") {
          if (filters.bhk === "5+") {
            if (property.bhk < 5) return false;
          } else {
            if (property.bhk !== Number(filters.bhk)) return false;
          }
        }

        // 6. Bathrooms filter
        if (filters.bathrooms > 0 && property.bathrooms < filters.bathrooms) {
          return false;
        }

        // 7. Luxury Only
        if (filters.luxuryOnly && !property.isLuxury) {
          return false;
        }

        // 8. Featured Only
        if (filters.featuredOnly && !property.featured) {
          return false;
        }

        // 9. Pool / Spa
        if (
          filters.hasPool &&
          !property.features?.some((f) => f.toLowerCase().includes("pool"))
        ) {
          return false;
        }

        // 9B. Waterfront
        if (filters.waterfrontOnly && !isWaterfrontProperty(property)) {
          return false;
        }

        // 9C. Commercial Criteria
        if (
          property.type === "commercial" ||
          filters.propertyType === "commercial"
        ) {
          const comm = getEffectiveCommercialDetails(property);
          if (
            filters.commercialUseType &&
            filters.commercialUseType !== "all" &&
            comm?.useType !== filters.commercialUseType
          ) {
            return false;
          }
          if (
            filters.commercialZoning?.trim() &&
            !(comm?.zoning || "")
              .toLowerCase()
              .includes(filters.commercialZoning.trim().toLowerCase())
          ) {
            return false;
          }
          if (
            filters.commercialLeaseTerm &&
            filters.commercialLeaseTerm !== "all" &&
            !(comm?.leaseTerm || "")
              .toLowerCase()
              .includes(filters.commercialLeaseTerm.toLowerCase())
          ) {
            return false;
          }
          if (
            filters.minParking &&
            filters.minParking > 0 &&
            (comm?.parkingSpaces ?? property.garage) < filters.minParking
          ) {
            return false;
          }
        }

        // 10. Budget Range
        if (
          property.price < filters.minBudget ||
          property.price > filters.maxBudget
        ) {
          return false;
        }

        // 11. Home Area (m²)
        if (
          property.homeAreaSqM < filters.minHomeArea ||
          property.homeAreaSqM > filters.maxHomeArea
        ) {
          return false;
        }

        // 12. Land Area (m²)
        if (
          property.landAreaSqM < filters.minLandArea ||
          property.landAreaSqM > filters.maxLandArea
        ) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (filters.sortBy === "newest") {
          const ta = new Date(a.updatedAt || a.createdAt || 0).getTime();
          const tb = new Date(b.updatedAt || b.createdAt || 0).getTime();
          return tb - ta;
        }
        if (filters.sortBy === "price-asc") return a.price - b.price;
        if (filters.sortBy === "price-desc") return b.price - a.price;
        if (filters.sortBy === "homeArea-desc")
          return b.homeAreaSqM - a.homeAreaSqM;

        // Default "featured":
        if (a.featured && !b.featured) return -1;
        if (!a.featured && b.featured) return 1;
        return b.price - a.price;
      });
  }, [filters, propertiesList]);

  // Active filter count
  const activeFiltersCount = useMemo(() => {
    return [
      filters.purpose !== "all",
      filters.bhk !== "all",
      filters.search.trim().length > 0,
      filters.propertyType !== "all",
      filters.location !== "all",
      filters.bathrooms > 0,
      filters.luxuryOnly,
      filters.featuredOnly,
      filters.waterfrontOnly,
      Boolean(filters.commercialUseType && filters.commercialUseType !== "all"),
      Boolean(filters.commercialZoning?.trim()),
      Boolean(
        filters.commercialLeaseTerm && filters.commercialLeaseTerm !== "all"
      ),
      Boolean(filters.minParking && filters.minParking > 0),
      filters.minBudget > 0,
      filters.purpose === "rent"
        ? filters.maxBudget < 50000
        : filters.maxBudget < 50000000,
      filters.minHomeArea > 0,
      filters.maxHomeArea < 2000,
      filters.minLandArea > 0,
      filters.maxLandArea < 10000,
    ].filter(Boolean).length;
  }, [filters]);

  // Active filter chips for quick removal
  const activeChips = useMemo<ActiveChip[]>(() => {
    const chips: ActiveChip[] = [];

    if (filters.purpose !== "all") {
      chips.push({
        id: "purpose",
        label: filters.purpose === "buy" ? "For Sale" : "For Lease",
        onRemove: () => handleFilterChange("purpose", "all"),
      });
    }

    if (filters.search.trim()) {
      chips.push({
        id: "search",
        label: `"${filters.search}"`,
        onRemove: () => handleFilterChange("search", ""),
      });
    }

    if (filters.propertyType !== "all") {
      chips.push({
        id: "propertyType",
        label: `Type: ${filters.propertyType}`,
        onRemove: () => handleFilterChange("propertyType", "all"),
      });
    }

    if (filters.location !== "all") {
      chips.push({
        id: "location",
        label: `Location: ${filters.location}`,
        onRemove: () => handleFilterChange("location", "all"),
      });
    }

    if (filters.bhk !== "all") {
      chips.push({
        id: "bhk",
        label: `${filters.bhk} BHK`,
        onRemove: () => handleFilterChange("bhk", "all"),
      });
    }

    if (filters.bathrooms > 0) {
      chips.push({
        id: "bathrooms",
        label: `${filters.bathrooms}+ Baths`,
        onRemove: () => handleFilterChange("bathrooms", 0),
      });
    }

    if (filters.luxuryOnly) {
      chips.push({
        id: "luxuryOnly",
        label: "Luxury Only",
        onRemove: () => handleFilterChange("luxuryOnly", false),
      });
    }

    if (filters.featuredOnly) {
      chips.push({
        id: "featuredOnly",
        label: "Featured Only",
        onRemove: () => handleFilterChange("featuredOnly", false),
      });
    }

    if (filters.waterfrontOnly) {
      chips.push({
        id: "waterfrontOnly",
        label: "Waterfront",
        onRemove: () => handleFilterChange("waterfrontOnly", false),
      });
    }

    if (filters.commercialUseType && filters.commercialUseType !== "all") {
      chips.push({
        id: "commercialUseType",
        label: `Use: ${filters.commercialUseType}`,
        onRemove: () => handleFilterChange("commercialUseType", "all"),
      });
    }

    if (filters.minParking && filters.minParking > 0) {
      chips.push({
        id: "minParking",
        label: `${filters.minParking}+ Parking`,
        onRemove: () => handleFilterChange("minParking", 0),
      });
    }

    if (
      filters.minBudget > 0 ||
      (filters.purpose === "rent"
        ? filters.maxBudget < 50000
        : filters.maxBudget < 50000000)
    ) {
      const isRent = filters.purpose === "rent";
      const budgetLabel = isRent
        ? `$${filters.minBudget.toLocaleString()} - $${filters.maxBudget.toLocaleString()}/mo`
        : `$${(filters.minBudget / 1000000).toFixed(1)}M - $${(filters.maxBudget / 1000000).toFixed(1)}M`;
      chips.push({
        id: "budget",
        label: `Budget: ${budgetLabel}`,
        onRemove: () => {
          handleFilterChange("minBudget", 0);
          handleFilterChange("maxBudget", isRent ? 50000 : 50000000);
        },
      });
    }

    if (filters.minHomeArea > 0 || filters.maxHomeArea < 2000) {
      chips.push({
        id: "homeArea",
        label: `Home: ${filters.minHomeArea}m² - ${filters.maxHomeArea}m²`,
        onRemove: () => {
          handleFilterChange("minHomeArea", 0);
          handleFilterChange("maxHomeArea", 2000);
        },
      });
    }

    if (filters.minLandArea > 0 || filters.maxLandArea < 10000) {
      chips.push({
        id: "landArea",
        label: `Land: ${filters.minLandArea}m² - ${filters.maxLandArea}m²`,
        onRemove: () => {
          handleFilterChange("minLandArea", 0);
          handleFilterChange("maxLandArea", 10000);
        },
      });
    }

    return chips;
  }, [filters, handleFilterChange]);

  // Pagination calculation and clamping
  const totalPages = Math.max(
    1,
    Math.ceil(filteredProperties.length / pageSize)
  );
  const safePage = Math.min(Math.max(1, page), totalPages);

  const paginatedProperties = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredProperties.slice(start, start + pageSize);
  }, [filteredProperties, safePage, pageSize]);

  const handlePageChange = useCallback((newPage: number) => {
    setPage(newPage);
    if (typeof window !== "undefined") {
      const gridElem = document.getElementById("properties-grid");
      if (gridElem) {
        gridElem.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  }, []);

  const handlePageSizeChange = useCallback((newSize: number) => {
    setPageSize(newSize);
    setPage(1);
  }, []);

  return {
    properties: propertiesList,
    filters,
    filterSheetOpen,
    setFilterSheetOpen,
    handleFilterChange,
    handlePurposeChange,
    handleReset,
    filteredProperties,
    paginatedProperties,
    page: safePage,
    pageSize,
    totalPages,
    setPage: handlePageChange,
    setPageSize: handlePageSizeChange,
    totalCount: propertiesList.length,
    filteredCount: filteredProperties.length,
    activeChips,
    activeFiltersCount,
  };
}
