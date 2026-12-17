import type { PropertyFilters } from "@/types";

export const INITIAL_FILTERS: PropertyFilters = {
  purpose: "all",
  bhk: "all",
  search: "",
  propertyType: "all",
  location: "all",
  bathrooms: 0,
  luxuryOnly: false,
  featuredOnly: false,
  hasPool: false,
  waterfrontOnly: false,
  commercialUseType: "all",
  commercialZoning: "",
  commercialLeaseTerm: "all",
  minParking: 0,
  minBudget: 0,
  maxBudget: 50000000,
  minHomeArea: 0,
  maxHomeArea: 2000,
  minLandArea: 0,
  maxLandArea: 10000,
  sortBy: "featured",
};

export const SORT_OPTIONS = [
  { value: "featured", label: "Featured First" },
  { value: "newest", label: "Recently Added" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "homeArea-desc", label: "Area: Largest First" },
] as const;

export const PROPERTY_TYPE_OPTIONS = [
  { value: "all", label: "All Property Types" },
  { value: "estate", label: "Signature Estate" },
  { value: "villa", label: "Luxury Villa" },
  { value: "penthouse", label: "Architectural Penthouse" },
  { value: "townhouse", label: "Modern Townhouse" },
  { value: "apartment", label: "Luxury Apartment" },
  { value: "commercial", label: "Commercial / Mixed-Use" },
] as const;

export const COMMERCIAL_USE_TYPES = [
  "all",
  "Retail",
  "Office",
  "Mixed-Use",
  "Hospitality",
  "Gallery",
] as const;

export const COMMERCIAL_LEASE_TERMS = [
  "all",
  "Fee Simple",
  "1-3 Year",
  "5-10 Year NNN",
  "Long-Term Ground Lease",
] as const;

export const SEARCH_PRESETS = [
  { id: "recently-added", label: "Recently Added" },
  { id: "waterfront", label: "Waterfront" },
  { id: "under-budget", label: "Under CA$10M" },
] as const;

export const LOCATION_OPTIONS = [
  { value: "all", label: "All Canadian Regions" },
  { value: "ontario", label: "Ontario (Toronto, Muskoka, Ottawa)" },
  {
    value: "british columbia",
    label: "British Columbia (Vancouver, Whistler, Victoria)",
  },
  { value: "quebec", label: "Quebec (Montreal, Mont-Tremblant)" },
  { value: "alberta", label: "Alberta (Calgary, Banff, Canmore)" },
  { value: "nova scotia", label: "Nova Scotia (Halifax, Mahone Bay)" },
] as const;

export const RENT_BUDGET_PRESETS = [
  { label: "Under CA$10k", min: 0, max: 10000 },
  { label: "CA$10k - CA$25k", min: 10000, max: 25000 },
  { label: "CA$25k - CA$50k", min: 25000, max: 50000 },
] as const;

export const BUY_BUDGET_PRESETS = [
  { label: "< CA$5M", min: 0, max: 5000000 },
  { label: "CA$5M - CA$15M", min: 5000000, max: 15000000 },
  { label: "CA$15M - CA$30M", min: 15000000, max: 30000000 },
  { label: "CA$30M+", min: 30000000, max: 50000000 },
] as const;
