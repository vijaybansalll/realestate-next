export interface NavItem {
  title: string;
  href: string;
}

export type PropertyPurpose = "buy" | "rent";
export type PropertyType =
  | "estate"
  | "villa"
  | "penthouse"
  | "townhouse"
  | "apartment"
  | "commercial";

export interface OpenHouseEvent {
  id: string;
  date: string; // YYYY-MM-DD
  startTime: string; // e.g., "13:00"
  endTime: string; // e.g., "16:00"
  mode: "in-person" | "virtual";
  hostName?: string;
  notes?: string;
}

export type VirtualTourFormat =
  | "3d-tour"
  | "video-walkthrough"
  | "floor-plan"
  | "live-viewing";

export interface CarryingCosts {
  monthlyTax?: number;
  monthlyMaintenance?: number;
  monthlyUtilities?: number;
  isEstimated?: boolean;
}

export type AccessibilityFeature =
  | "step-free-entry"
  | "elevator-access"
  | "accessible-bathroom"
  | "wide-doorways"
  | "main-level-suite";

export interface RentalDetails {
  leaseDuration?: string;
  utilitiesIncluded?: string;
  furnished?: "Furnished" | "Unfurnished" | "Optional";
  depositRequirement?: string;
  petPolicy?: string;
}

export interface CommercialDetails {
  useType?: "Retail" | "Office" | "Mixed-Use" | "Hospitality" | "Gallery";
  zoning?: string;
  parkingSpaces?: number;
  leaseTerm?: string;
}

export interface LeadContext {
  landingPath?: string;
  searchQuery?: string;
  preset?: string;
  campaign?: string;
  referrer?: string;
}

export interface SavedHomeMeta {
  note: string;
  labels: string[];
  updatedAt: string;
}

export interface VisitorInquiryReceipt {
  id: string;
  confirmationCode: string;
  cancelToken?: string;
  email: string;
  propertyId?: string;
  propertyTitle?: string;
  propertyLocation?: string;
  propertyPrice?: string;
  preferredDate?: string;
  preferredTimeSlot?: string;
  viewingMode?: ViewingMode;
  message?: string;
  source?: "contact-page" | "property-inquiry-modal" | "property-detail-page";
  status: "active" | "cancelled";
  createdAt: string;
}

export interface PropertyIssueReport {
  id: string;
  propertyId: string;
  propertyTitle: string;
  issueType:
    | "incorrect-details"
    | "broken-photo"
    | "outdated-availability"
    | "map-pin";
  description: string;
  reporterEmail?: string;
  status: "open" | "resolved";
  createdAt: string;
}

export interface PropertySpecs {
  homeAreaSqM: number;
  landAreaSqM: number;
  bedrooms: number;
  bathrooms: number;
  livingRooms: number | string;
  pantry: boolean | string;
  alfrescoOutdoor: string | boolean;
  garage: number;
  garden: boolean | string;
  pool?: boolean | string;
  wineCellar?: boolean | string;
  smartHome?: boolean | string;
}

export type NearbyPoiCategory =
  | "Transit"
  | "Dining"
  | "Parks"
  | "Schools"
  | "Shopping"
  | "Healthcare";

export interface NearbyPoi {
  name: string;
  category: NearbyPoiCategory;
  distance: string;
  travelTime?: string;
}

export type ListingStatus =
  | "active"
  | "under-offer"
  | "sold"
  | "leased"
  | "price-reduced";

export interface ListingActivityEvent {
  id: string;
  type: "listed" | "price-change" | "status-change" | "updated";
  date: string;
  title: string;
  detail?: string;
  price?: number;
  previousPrice?: number;
  status?: ListingStatus;
}

export type CurrencyCode = "USD" | "CAD" | "GBP" | "EUR";

export interface OpenHouseReminder {
  id: string;
  propertyId: string;
  propertyTitle: string;
  propertyLocation: string;
  date: string;
  startTime: string;
  endTime: string;
  mode: "in-person" | "virtual";
  email?: string;
  emailSent?: boolean;
  googleCalendarUrl?: string;
  createdAt: string;
}

export interface ListingAlertSubscription {
  id: string;
  name?: string;
  email: string;
  purpose: "all" | PropertyPurpose;
  propertyType: "all" | PropertyType;
  location: string;
  maxPrice?: number;
  minBedrooms?: number;
  frequency: "instant" | "daily" | "weekly";
  lastDispatchedAt?: string;
  createdAt: string;
}

export interface SavedSearch {
  id: string;
  name: string;
  purpose: "all" | PropertyPurpose;
  propertyType: "all" | PropertyType;
  location: string;
  searchQuery?: string;
  bhk?: string;
  bathrooms?: number;
  minBudget?: number;
  maxPrice?: number;
  minBedrooms?: number;
  minHomeArea?: number;
  maxHomeArea?: number;
  minLandArea?: number;
  maxLandArea?: number;
  luxuryOnly?: boolean;
  featuredOnly?: boolean;
  hasPool?: boolean;
  waterfrontOnly?: boolean;
  commercialUseType?: string;
  commercialZoning?: string;
  commercialLeaseTerm?: string;
  minParking?: number;
  sortBy?: PropertyFilters["sortBy"];
  frequency: "instant" | "daily" | "weekly";
  email?: string;
  createdAt: string;
  lastCheckedAt: string;
  snapshot: Record<
    string,
    {
      price: number;
      status: ListingStatus;
      updatedAt: string;
    }
  >;
}

export interface ConsentPreferences {
  essential: true;
  personalization: boolean;
  analytics: boolean;
  marketingAlerts: boolean;
  updatedAt: string;
}

export type InquiryStatus = "new" | "contacted" | "scheduled" | "closed";
export type ViewingMode = "in-person" | "virtual";

export interface InquiryRecord {
  id: string;
  name: string;
  email: string;
  phone?: string;
  message?: string;
  propertyId?: string;
  propertyTitle?: string;
  propertyLocation?: string;
  propertyPrice?: string;
  preferredDate?: string;
  preferredTimeSlot?: string;
  viewingMode?: ViewingMode;
  source?: "contact-page" | "property-inquiry-modal" | "property-detail-page";
  leadContext?: LeadContext;
  status: InquiryStatus;
  assignedTo: string;
  notes: string;
  followUpDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface Property {
  id: string;
  title: string;
  location: string;
  latitude?: number;
  longitude?: number;
  purpose: PropertyPurpose;
  type: PropertyType;
  bhk: number;
  bedrooms: number;
  bathrooms: number;
  garage: number;
  price: number;
  currency?: CurrencyCode;
  formattedPrice: string;
  isLuxury: boolean;
  homeAreaSqM: number;
  landAreaSqM: number;
  size: string;
  image: string;
  images?: string[];
  description?: string;
  features?: string[];
  featured?: boolean;
  specs?: PropertySpecs;
  nearbyPointsOfInterest?: NearbyPoi[];
  verified?: boolean;
  verifiedNote?: string;
  advisorId?: string;
  listingStatus?: ListingStatus;
  activityHistory?: ListingActivityEvent[];
  openHouses?: OpenHouseEvent[];
  tourFormats?: VirtualTourFormat[];
  tourUrl?: string;
  floorPlanUrl?: string;
  carryingCosts?: CarryingCosts;
  accessibilityFeatures?: AccessibilityFeature[];
  rentalDetails?: RentalDetails;
  commercialDetails?: CommercialDetails;
  createdAt?: string;
  updatedAt?: string;
}

export interface PropertyFilters {
  purpose: "all" | PropertyPurpose;
  bhk: string; // "all" | "1" | "2" | "3" | "4" | "5+"
  search: string;
  propertyType: "all" | PropertyType;
  location: string;
  bathrooms: number; // 0 = any, 1, 2, 3, 4, 5, 6+
  luxuryOnly: boolean;
  featuredOnly: boolean;
  hasPool: boolean;
  waterfrontOnly?: boolean;
  commercialUseType?: string;
  commercialZoning?: string;
  commercialLeaseTerm?: string;
  minParking?: number;
  minBudget: number;
  maxBudget: number;
  minHomeArea: number;
  maxHomeArea: number;
  minLandArea: number;
  maxLandArea: number;
  sortBy: "featured" | "newest" | "price-asc" | "price-desc" | "homeArea-desc";
}

export interface StatItem {
  value: string;
  label: string;
  subtext?: string;
  icon?: string;
}

export interface FooterLink {
  title: string;
  href: string;
}

export interface FooterSection {
  title: string;
  links: FooterLink[];
}
