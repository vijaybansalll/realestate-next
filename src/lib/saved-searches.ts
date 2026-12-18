import type {
  CommercialDetails,
  ListingStatus,
  Property,
  PropertyFilters,
  SavedSearch,
} from "@/types";
import { INITIAL_FILTERS } from "@/components/properties/constants";
import { getListingTimestamps, resolveListingStatus } from "@/lib/freshness";

export function getEffectiveCommercialDetails(
  property: Property
): CommercialDetails | null {
  if (property.type !== "commercial" || !property.commercialDetails) {
    return null;
  }
  const details = property.commercialDetails;
  const hasAny =
    Boolean(details.useType) ||
    Boolean(details.zoning?.trim()) ||
    details.parkingSpaces !== undefined ||
    Boolean(details.leaseTerm?.trim());
  return hasAny ? details : null;
}

export function isWaterfrontProperty(property: Property): boolean {
  const haystack = [
    property.title,
    property.location,
    property.description || "",
    ...(property.features || []),
  ]
    .join(" ")
    .toLowerCase();
  return (
    haystack.includes("ocean") ||
    haystack.includes("waterfront") ||
    haystack.includes("beach") ||
    haystack.includes("lake") ||
    haystack.includes("coast") ||
    haystack.includes("muskoka") ||
    haystack.includes("georgian bay") ||
    haystack.includes("harbour") ||
    haystack.includes("okanagan") ||
    haystack.includes("vancouver") ||
    haystack.includes("malibu")
  );
}

export interface SavedSearchPropertyChange {
  property: Property;
  kind: "new" | "price-drop" | "price-increase" | "status-update" | "updated";
  summary: string;
  previousPrice?: number;
  previousStatus?: ListingStatus;
}

export interface SavedSearchDiffResult {
  matches: Property[];
  newListings: SavedSearchPropertyChange[];
  priceChanges: SavedSearchPropertyChange[];
  statusUpdates: SavedSearchPropertyChange[];
  totalChanges: number;
}

export function matchesSavedSearch(
  property: Property,
  search: Pick<
    SavedSearch,
    | "purpose"
    | "propertyType"
    | "location"
    | "searchQuery"
    | "bhk"
    | "bathrooms"
    | "minBudget"
    | "maxPrice"
    | "minBedrooms"
    | "minHomeArea"
    | "maxHomeArea"
    | "minLandArea"
    | "maxLandArea"
    | "luxuryOnly"
    | "featuredOnly"
    | "hasPool"
    | "waterfrontOnly"
    | "commercialUseType"
    | "commercialZoning"
    | "commercialLeaseTerm"
    | "minParking"
  >
): boolean {
  if (search.purpose !== "all" && property.purpose !== search.purpose) {
    return false;
  }
  if (search.propertyType !== "all" && property.type !== search.propertyType) {
    return false;
  }
  const normalizedLocation = (search.location || "").trim().toLowerCase();
  if (
    normalizedLocation &&
    normalizedLocation !== "all" &&
    !property.location.toLowerCase().includes(normalizedLocation)
  ) {
    return false;
  }
  const q = (search.searchQuery || "").trim().toLowerCase();
  if (q) {
    const hits =
      property.id.toLowerCase().includes(q) ||
      property.title.toLowerCase().includes(q) ||
      property.location.toLowerCase().includes(q) ||
      property.type.toLowerCase().includes(q) ||
      (property.description || "").toLowerCase().includes(q);
    if (!hits) return false;
  }
  if (search.bhk && search.bhk !== "all") {
    if (search.bhk === "5+") {
      if (property.bhk < 5) return false;
    } else if (property.bhk !== Number(search.bhk)) {
      return false;
    }
  }
  if (search.bathrooms && search.bathrooms > 0) {
    if (property.bathrooms < search.bathrooms) return false;
  }
  if (search.minBudget && property.price < search.minBudget) {
    return false;
  }
  if (search.maxPrice && property.price > search.maxPrice) {
    return false;
  }
  if (search.minBedrooms && property.bedrooms < search.minBedrooms) {
    return false;
  }
  if (search.minHomeArea && property.homeAreaSqM < search.minHomeArea) {
    return false;
  }
  if (
    search.maxHomeArea &&
    search.maxHomeArea < INITIAL_FILTERS.maxHomeArea &&
    property.homeAreaSqM > search.maxHomeArea
  ) {
    return false;
  }
  if (search.minLandArea && property.landAreaSqM < search.minLandArea) {
    return false;
  }
  if (
    search.maxLandArea &&
    search.maxLandArea < INITIAL_FILTERS.maxLandArea &&
    property.landAreaSqM > search.maxLandArea
  ) {
    return false;
  }
  if (search.luxuryOnly && !property.isLuxury) return false;
  if (search.featuredOnly && !property.featured) return false;
  if (
    search.hasPool &&
    !property.features?.some((f) => f.toLowerCase().includes("pool"))
  ) {
    return false;
  }
  if (search.waterfrontOnly && !isWaterfrontProperty(property)) {
    return false;
  }
  if (
    search.commercialUseType &&
    search.commercialUseType !== "all" &&
    getEffectiveCommercialDetails(property)?.useType !==
      search.commercialUseType
  ) {
    return false;
  }
  if (search.commercialZoning?.trim()) {
    const zoning = getEffectiveCommercialDetails(property)?.zoning || "";
    if (
      !zoning
        .toLowerCase()
        .includes(search.commercialZoning.trim().toLowerCase())
    ) {
      return false;
    }
  }
  if (search.commercialLeaseTerm && search.commercialLeaseTerm !== "all") {
    const term = getEffectiveCommercialDetails(property)?.leaseTerm || "";
    if (
      !term.toLowerCase().includes(search.commercialLeaseTerm.toLowerCase())
    ) {
      return false;
    }
  }
  if (search.minParking && search.minParking > 0) {
    const spaces =
      getEffectiveCommercialDetails(property)?.parkingSpaces ?? property.garage;
    if (spaces < search.minParking) return false;
  }
  return true;
}

export function buildSearchSnapshot(
  properties: Property[],
  search: Parameters<typeof matchesSavedSearch>[1]
): SavedSearch["snapshot"] {
  const snapshot: SavedSearch["snapshot"] = {};
  for (const prop of properties) {
    if (!matchesSavedSearch(prop, search)) continue;
    const { updatedAt } = getListingTimestamps(prop);
    snapshot[prop.id] = {
      price: prop.price,
      status: resolveListingStatus(prop),
      updatedAt,
    };
  }
  return snapshot;
}

export function diffSavedSearchMatches(
  savedSearch: SavedSearch,
  properties: Property[]
): SavedSearchDiffResult {
  const matches = properties.filter((prop) =>
    matchesSavedSearch(prop, savedSearch)
  );
  const newListings: SavedSearchPropertyChange[] = [];
  const priceChanges: SavedSearchPropertyChange[] = [];
  const statusUpdates: SavedSearchPropertyChange[] = [];

  const lastCheckedMs = new Date(savedSearch.lastCheckedAt).getTime();

  for (const prop of matches) {
    const prev = savedSearch.snapshot?.[prop.id];
    const currentStatus = resolveListingStatus(prop);
    const { updatedAt } = getListingTimestamps(prop);

    if (!prev) {
      newListings.push({
        property: prop,
        kind: "new",
        summary: `New matching listing in ${prop.location} at ${prop.formattedPrice}`,
      });
      continue;
    }

    if (prev.price !== prop.price) {
      const diff = prop.price - prev.price;
      const isDrop = diff < 0;
      const deltaLabel = `$${Math.abs(diff).toLocaleString("en-US")}`;
      priceChanges.push({
        property: prop,
        kind: isDrop ? "price-drop" : "price-increase",
        summary: isDrop
          ? `Price reduced by ${deltaLabel} (now ${prop.formattedPrice})`
          : `Price adjusted +${deltaLabel} (now ${prop.formattedPrice})`,
        previousPrice: prev.price,
      });
    }

    const updatedMs = updatedAt ? new Date(updatedAt).getTime() : NaN;
    const statusChanged = prev.status !== currentStatus;
    const timestampNewer =
      !Number.isNaN(updatedMs) &&
      (!Number.isNaN(lastCheckedMs) ? updatedMs > lastCheckedMs : false) &&
      updatedAt !== prev.updatedAt;

    if (statusChanged) {
      statusUpdates.push({
        property: prop,
        kind: "status-update",
        summary: `Status updated from ${prev.status.replace("-", " ")} to ${currentStatus.replace("-", " ")}`,
        previousStatus: prev.status,
      });
    } else if (timestampNewer && prev.price === prop.price) {
      statusUpdates.push({
        property: prop,
        kind: "updated",
        summary: "Listing details or availability refreshed",
      });
    }
  }

  return {
    matches,
    newListings,
    priceChanges,
    statusUpdates,
    totalChanges:
      newListings.length + priceChanges.length + statusUpdates.length,
  };
}

export function buildCatalogHrefForSavedSearch(
  savedSearch: SavedSearch
): string {
  const params = new URLSearchParams();
  if (savedSearch.purpose && savedSearch.purpose !== "all") {
    params.set("purpose", savedSearch.purpose);
  }
  if (savedSearch.propertyType && savedSearch.propertyType !== "all") {
    params.set("type", savedSearch.propertyType);
  }
  if (savedSearch.location && savedSearch.location !== "all") {
    params.set("location", savedSearch.location);
  }
  if (savedSearch.searchQuery?.trim()) {
    params.set("search", savedSearch.searchQuery.trim());
  }
  if (savedSearch.bhk && savedSearch.bhk !== "all") {
    params.set("bhk", savedSearch.bhk);
  }
  if (savedSearch.bathrooms && savedSearch.bathrooms > 0) {
    params.set("bathrooms", String(savedSearch.bathrooms));
  }
  if (savedSearch.minBudget && savedSearch.minBudget > 0) {
    params.set("minBudget", String(savedSearch.minBudget));
  }
  if (savedSearch.maxPrice && savedSearch.maxPrice > 0) {
    params.set("maxBudget", String(savedSearch.maxPrice));
  }
  if (savedSearch.minHomeArea && savedSearch.minHomeArea > 0) {
    params.set("minHomeArea", String(savedSearch.minHomeArea));
  }
  if (
    savedSearch.maxHomeArea &&
    savedSearch.maxHomeArea < INITIAL_FILTERS.maxHomeArea
  ) {
    params.set("maxHomeArea", String(savedSearch.maxHomeArea));
  }
  if (savedSearch.minLandArea && savedSearch.minLandArea > 0) {
    params.set("minLandArea", String(savedSearch.minLandArea));
  }
  if (
    savedSearch.maxLandArea &&
    savedSearch.maxLandArea < INITIAL_FILTERS.maxLandArea
  ) {
    params.set("maxLandArea", String(savedSearch.maxLandArea));
  }
  if (savedSearch.luxuryOnly) params.set("luxuryOnly", "1");
  if (savedSearch.featuredOnly) params.set("featuredOnly", "1");
  if (savedSearch.hasPool) params.set("hasPool", "1");
  if (savedSearch.waterfrontOnly) params.set("waterfront", "1");
  if (
    savedSearch.commercialUseType &&
    savedSearch.commercialUseType !== "all"
  ) {
    params.set("commercialUseType", savedSearch.commercialUseType);
  }
  if (savedSearch.commercialZoning?.trim()) {
    params.set("commercialZoning", savedSearch.commercialZoning.trim());
  }
  if (
    savedSearch.commercialLeaseTerm &&
    savedSearch.commercialLeaseTerm !== "all"
  ) {
    params.set("commercialLeaseTerm", savedSearch.commercialLeaseTerm);
  }
  if (savedSearch.minParking && savedSearch.minParking > 0) {
    params.set("minParking", String(savedSearch.minParking));
  }
  if (savedSearch.sortBy && savedSearch.sortBy !== "featured") {
    params.set("sortBy", savedSearch.sortBy);
  }

  const q = params.toString();
  return q ? `/properties?${q}#properties-map` : "/properties#properties-map";
}

export function suggestSavedSearchName(filters: {
  purpose?: "all" | "buy" | "rent";
  propertyType?: string;
  location?: string;
  searchQuery?: string;
  maxPrice?: number;
  waterfrontOnly?: boolean;
}): string {
  const parts: string[] = [];
  if (filters.location && filters.location !== "all") {
    parts.push(filters.location);
  } else if (filters.searchQuery?.trim()) {
    parts.push(filters.searchQuery.trim());
  } else {
    parts.push("All Markets");
  }

  if (filters.propertyType && filters.propertyType !== "all") {
    parts.push(
      filters.propertyType.charAt(0).toUpperCase() +
        filters.propertyType.slice(1) +
        "s"
    );
  }

  if (filters.purpose === "buy") parts.push("For Sale");
  else if (filters.purpose === "rent") parts.push("For Lease");
  if (filters.waterfrontOnly) parts.push("Waterfront");

  if (
    filters.maxPrice &&
    filters.maxPrice < INITIAL_FILTERS.maxBudget &&
    filters.maxPrice > 0
  ) {
    const inM = filters.maxPrice / 1_000_000;
    parts.push(
      inM >= 1
        ? `Under $${inM % 1 === 0 ? inM.toFixed(0) : inM.toFixed(1)}M`
        : `Under $${Math.round(filters.maxPrice / 1000)}K`
    );
  }

  return parts.join(" - ");
}

export function extractCriteriaFromCatalogFilters(
  filters: PropertyFilters
): Omit<
  SavedSearch,
  "id" | "name" | "frequency" | "createdAt" | "lastCheckedAt" | "snapshot"
> {
  const defaultMax =
    filters.purpose === "rent" ? 50000 : INITIAL_FILTERS.maxBudget;
  return {
    purpose: filters.purpose,
    propertyType: filters.propertyType,
    location: filters.location === "all" ? "" : filters.location,
    searchQuery: filters.search.trim() || undefined,
    bhk: filters.bhk !== "all" ? filters.bhk : undefined,
    bathrooms: filters.bathrooms > 0 ? filters.bathrooms : undefined,
    minBudget: filters.minBudget > 0 ? filters.minBudget : undefined,
    maxPrice: filters.maxBudget < defaultMax ? filters.maxBudget : undefined,
    minHomeArea: filters.minHomeArea > 0 ? filters.minHomeArea : undefined,
    maxHomeArea:
      filters.maxHomeArea < INITIAL_FILTERS.maxHomeArea
        ? filters.maxHomeArea
        : undefined,
    minLandArea: filters.minLandArea > 0 ? filters.minLandArea : undefined,
    maxLandArea:
      filters.maxLandArea < INITIAL_FILTERS.maxLandArea
        ? filters.maxLandArea
        : undefined,
    luxuryOnly: filters.luxuryOnly || undefined,
    featuredOnly: filters.featuredOnly || undefined,
    hasPool: filters.hasPool || undefined,
    waterfrontOnly: filters.waterfrontOnly || undefined,
    commercialUseType:
      filters.commercialUseType && filters.commercialUseType !== "all"
        ? filters.commercialUseType
        : undefined,
    commercialZoning: filters.commercialZoning?.trim() || undefined,
    commercialLeaseTerm:
      filters.commercialLeaseTerm && filters.commercialLeaseTerm !== "all"
        ? filters.commercialLeaseTerm
        : undefined,
    minParking:
      filters.minParking && filters.minParking > 0
        ? filters.minParking
        : undefined,
    sortBy: filters.sortBy !== "featured" ? filters.sortBy : undefined,
  };
}
