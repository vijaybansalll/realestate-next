import type {
  ListingActivityEvent,
  ListingStatus,
  NearbyPoi,
  Property,
} from "@/types";
import { hasValidCoordinates, inferKnownLocationLabel } from "@/lib/geo";

export const STALE_LISTING_THRESHOLD_DAYS = 45;

export interface ListingFreshnessSummary {
  createdAtIso: string;
  updatedAtIso: string;
  createdDateFormatted: string;
  updatedDateFormatted: string;
  daysSinceUpdate: number;
  status: "fresh" | "recent" | "stale";
  badgeLabel: string;
  isStale: boolean;
}

export function getListingTimestamps(property: Property): {
  createdAt: string;
  updatedAt: string;
} {
  const createdAt = property.createdAt || "";
  const updatedAt = property.updatedAt || property.createdAt || "";
  return { createdAt, updatedAt };
}

function formatShortUtcDate(iso: string): string {
  if (!iso) return "Not recorded";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "Not recorded";
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function evaluateListingFreshness(
  property: Property,
  referenceTimestampMs: number
): ListingFreshnessSummary {
  const { createdAt, updatedAt } = getListingTimestamps(property);
  if (!updatedAt) {
    return {
      createdAtIso: createdAt,
      updatedAtIso: "",
      createdDateFormatted: formatShortUtcDate(createdAt),
      updatedDateFormatted: "Not recorded",
      daysSinceUpdate: 0,
      status: "stale",
      badgeLabel: "Review timestamp missing",
      isStale: true,
    };
  }

  const updatedMs = new Date(updatedAt).getTime();
  const diffMs = Number.isNaN(updatedMs)
    ? 0
    : Math.max(0, referenceTimestampMs - updatedMs);
  const daysSinceUpdate = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  const isStale = daysSinceUpdate >= STALE_LISTING_THRESHOLD_DAYS;
  const status: ListingFreshnessSummary["status"] = isStale
    ? "stale"
    : daysSinceUpdate <= 14
      ? "fresh"
      : "recent";

  const badgeLabel = isStale
    ? `Needs Review (${daysSinceUpdate}d)`
    : daysSinceUpdate === 0
      ? "Updated today"
      : daysSinceUpdate === 1
        ? "Updated yesterday"
        : `Updated ${daysSinceUpdate}d ago`;

  return {
    createdAtIso: createdAt,
    updatedAtIso: updatedAt,
    createdDateFormatted: formatShortUtcDate(createdAt),
    updatedDateFormatted: formatShortUtcDate(updatedAt),
    daysSinceUpdate,
    status,
    badgeLabel,
    isStale,
  };
}

export function getSuggestedNearbyPoisForLocation(
  location: string,
  latitude?: number,
  longitude?: number
): NearbyPoi[] {
  const coordMatchedLabel = hasValidCoordinates(latitude, longitude)
    ? inferKnownLocationLabel(Number(latitude), Number(longitude))
    : null;
  const loc = (coordMatchedLabel || location || "").toLowerCase();

  if (
    loc.includes("beverly hills") ||
    loc.includes("bel air") ||
    loc.includes("palisades")
  ) {
    return [
      {
        name: "Rodeo Drive Luxury Corridor",
        category: "Shopping",
        distance: "1.4 km",
        travelTime: "5 min drive",
      },
      {
        name: "Franklin Canyon Park",
        category: "Parks",
        distance: "2.1 km",
        travelTime: "6 min drive",
      },
      {
        name: "Spago & Polo Lounge Dining",
        category: "Dining",
        distance: "1.6 km",
        travelTime: "5 min drive",
      },
      {
        name: "Harvard-Westlake Campus",
        category: "Schools",
        distance: "3.8 km",
        travelTime: "9 min drive",
      },
      {
        name: "Wilshire Transit Purple Extension",
        category: "Transit",
        distance: "2.3 km",
        travelTime: "7 min drive",
      },
      {
        name: "Cedars-Sinai Medical Center",
        category: "Healthcare",
        distance: "3.1 km",
        travelTime: "8 min drive",
      },
    ];
  }

  if (loc.includes("malibu") || loc.includes("venice")) {
    return [
      {
        name: "Pacific Coast Waterfront Access",
        category: "Parks",
        distance: "0.4 km",
        travelTime: "4 min walk",
      },
      {
        name: "Nobu & Soho Warehouse Coastal",
        category: "Dining",
        distance: "1.8 km",
        travelTime: "5 min drive",
      },
      {
        name: "Malibu Country Mart",
        category: "Shopping",
        distance: "2.0 km",
        travelTime: "6 min drive",
      },
      {
        name: "Cross Creek Transit Hub",
        category: "Transit",
        distance: "1.9 km",
        travelTime: "5 min drive",
      },
      {
        name: "Pepperdine & Private Academies",
        category: "Schools",
        distance: "3.4 km",
        travelTime: "8 min drive",
      },
    ];
  }

  if (loc.includes("san francisco") || loc.includes("presidio")) {
    return [
      {
        name: "Presidio National Park & Crissy Field",
        category: "Parks",
        distance: "0.5 km",
        travelTime: "6 min walk",
      },
      {
        name: "Sacramento Street Boutiques",
        category: "Shopping",
        distance: "0.4 km",
        travelTime: "5 min walk",
      },
      {
        name: "Laurel Heights Fine Dining",
        category: "Dining",
        distance: "0.7 km",
        travelTime: "8 min walk",
      },
      {
        name: "San Francisco University High School",
        category: "Schools",
        distance: "0.8 km",
        travelTime: "9 min walk",
      },
      {
        name: "California St Transit Corridor",
        category: "Transit",
        distance: "0.6 km",
        travelTime: "7 min walk",
      },
    ];
  }

  if (
    loc.includes("tribeca") ||
    loc.includes("soho") ||
    loc.includes("new york") ||
    loc.includes("manhattan") ||
    loc.includes("jersey city")
  ) {
    return [
      {
        name: "Hudson River Park Greenway",
        category: "Parks",
        distance: "0.3 km",
        travelTime: "4 min walk",
      },
      {
        name: "Subway 1/2/3/A/C/E Express",
        category: "Transit",
        distance: "0.2 km",
        travelTime: "3 min walk",
      },
      {
        name: "Locanda Verde & Balthazar",
        category: "Dining",
        distance: "0.4 km",
        travelTime: "5 min walk",
      },
      {
        name: "Trinity & PS 234 Academies",
        category: "Schools",
        distance: "0.6 km",
        travelTime: "7 min walk",
      },
      {
        name: "Brookfield Place Boutique Plaza",
        category: "Shopping",
        distance: "0.7 km",
        travelTime: "8 min walk",
      },
    ];
  }

  if (
    loc.includes("london") ||
    loc.includes("chelsea") ||
    loc.includes("kensington")
  ) {
    return [
      {
        name: "Sloane Square Underground",
        category: "Transit",
        distance: "0.5 km",
        travelTime: "6 min walk",
      },
      {
        name: "Hyde Park & Chelsea Embankment",
        category: "Parks",
        distance: "0.6 km",
        travelTime: "7 min walk",
      },
      {
        name: "King's Road Flagship Boutiques",
        category: "Shopping",
        distance: "0.2 km",
        travelTime: "2 min walk",
      },
      {
        name: "Michelin-Starred Dining Quarter",
        category: "Dining",
        distance: "0.4 km",
        travelTime: "5 min walk",
      },
      {
        name: "Garden House & Hill House Schools",
        category: "Schools",
        distance: "0.5 km",
        travelTime: "6 min walk",
      },
    ];
  }

  if (loc.includes("aspen") || loc.includes("colorado")) {
    return [
      {
        name: "Aspen Mountain Gondola & Trails",
        category: "Parks",
        distance: "0.6 km",
        travelTime: "7 min walk",
      },
      {
        name: "Matsuhisa & Element 47 Dining",
        category: "Dining",
        distance: "0.9 km",
        travelTime: "3 min drive",
      },
      {
        name: "Cooper Avenue Luxury Boutiques",
        category: "Shopping",
        distance: "1.1 km",
        travelTime: "4 min drive",
      },
      {
        name: "Aspen/Pitkin Private Aviation Terminal",
        category: "Transit",
        distance: "5.2 km",
        travelTime: "10 min drive",
      },
      {
        name: "Aspen Valley Hospital",
        category: "Healthcare",
        distance: "2.4 km",
        travelTime: "6 min drive",
      },
    ];
  }

  if (
    loc.includes("scottsdale") ||
    loc.includes("paradise valley") ||
    loc.includes("arizona")
  ) {
    return [
      {
        name: "Camelback Mountain Echo Trailhead",
        category: "Parks",
        distance: "1.5 km",
        travelTime: "4 min drive",
      },
      {
        name: "Scottsdale Fashion Square",
        category: "Shopping",
        distance: "2.8 km",
        travelTime: "7 min drive",
      },
      {
        name: "Steak 44 & Elements Resort Dining",
        category: "Dining",
        distance: "1.9 km",
        travelTime: "5 min drive",
      },
      {
        name: "Phoenix Country Day School",
        category: "Schools",
        distance: "2.2 km",
        travelTime: "6 min drive",
      },
      {
        name: "HonorHealth Scottsdale Medical",
        category: "Healthcare",
        distance: "3.4 km",
        travelTime: "8 min drive",
      },
    ];
  }

  if (loc.includes("austin") || loc.includes("texas")) {
    return [
      {
        name: "Barton Creek Greenbelt Trailhead",
        category: "Parks",
        distance: "0.8 km",
        travelTime: "9 min walk",
      },
      {
        name: "South Congress Dining Promenade",
        category: "Dining",
        distance: "2.1 km",
        travelTime: "6 min drive",
      },
      {
        name: "Domain & Westlake Boutiques",
        category: "Shopping",
        distance: "3.2 km",
        travelTime: "8 min drive",
      },
      {
        name: "St. Stephen's Episcopal School",
        category: "Schools",
        distance: "4.5 km",
        travelTime: "10 min drive",
      },
      {
        name: "Austin-Bergstrom Executive Terminal",
        category: "Transit",
        distance: "14.0 km",
        travelTime: "16 min drive",
      },
    ];
  }

  if (
    loc.includes("miami") ||
    loc.includes("palm beach") ||
    loc.includes("florida")
  ) {
    return [
      {
        name: "Bayfront & Coastal Marina Access",
        category: "Parks",
        distance: "0.5 km",
        travelTime: "6 min walk",
      },
      {
        name: "Design District & Bal Harbour Shops",
        category: "Shopping",
        distance: "2.4 km",
        travelTime: "7 min drive",
      },
      {
        name: "Oceanfront Fine Dining Quarter",
        category: "Dining",
        distance: "1.3 km",
        travelTime: "4 min drive",
      },
      {
        name: "Ransom Everglades Academy",
        category: "Schools",
        distance: "3.5 km",
        travelTime: "9 min drive",
      },
      {
        name: "Brightline & Executive Airfield",
        category: "Transit",
        distance: "6.8 km",
        travelTime: "12 min drive",
      },
    ];
  }

  return [
    {
      name: "Central Botanical & Civic Park",
      category: "Parks",
      distance: "0.9 km",
      travelTime: "4 min drive",
    },
    {
      name: "Fine Dining & Café Promenade",
      category: "Dining",
      distance: "1.1 km",
      travelTime: "4 min drive",
    },
    {
      name: "Private Aviation & Rail Terminal",
      category: "Transit",
      distance: "4.2 km",
      travelTime: "10 min drive",
    },
    {
      name: "International Preparatory Academy",
      category: "Schools",
      distance: "2.3 km",
      travelTime: "6 min drive",
    },
    {
      name: "Designer Village & Wellness Club",
      category: "Shopping",
      distance: "1.7 km",
      travelTime: "5 min drive",
    },
  ];
}

export function getEffectiveNearbyPois(property: Property): NearbyPoi[] {
  if (
    Array.isArray(property.nearbyPointsOfInterest) &&
    property.nearbyPointsOfInterest.length > 0
  ) {
    return property.nearbyPointsOfInterest;
  }

  return getSuggestedNearbyPoisForLocation(
    property.location,
    property.latitude,
    property.longitude
  );
}

export const LISTING_STATUS_META: Record<
  ListingStatus,
  { label: string; tone: "neutral" | "accent" | "warning" | "muted" }
> = {
  active: { label: "Active", tone: "neutral" },
  "price-reduced": { label: "Price Adjusted", tone: "accent" },
  "under-offer": { label: "Under Offer", tone: "warning" },
  sold: { label: "Sold", tone: "muted" },
  leased: { label: "Leased", tone: "muted" },
};

export function resolveListingStatus(property: Property): ListingStatus {
  if (property.listingStatus) return property.listingStatus;
  if (
    Array.isArray(property.activityHistory) &&
    property.activityHistory.length > 0
  ) {
    const latestWithStatus = [...property.activityHistory]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .find((event) => Boolean(event.status));
    if (latestWithStatus?.status) {
      return latestWithStatus.status;
    }
  }
  return "active";
}

export function formatListingStatusLabel(status: ListingStatus): string {
  return LISTING_STATUS_META[status]?.label ?? "Active";
}

export interface TimelineEntry {
  id: string;
  type: ListingActivityEvent["type"];
  dateIso: string;
  dateFormatted: string;
  title: string;
  detail?: string;
  price?: number;
  previousPrice?: number;
  status?: ListingStatus;
}

export function buildListingActivityTimeline(
  property: Property
): TimelineEntry[] {
  const { createdAt, updatedAt } = getListingTimestamps(property);
  const stored = Array.isArray(property.activityHistory)
    ? property.activityHistory
    : [];

  const entries: TimelineEntry[] = stored.map((item) => ({
    id: item.id,
    type: item.type,
    dateIso: item.date,
    dateFormatted: formatShortUtcDate(item.date),
    title: item.title,
    detail: item.detail,
    price: item.price,
    previousPrice: item.previousPrice,
    status: item.status,
  }));

  const hasListedEvent = entries.some((item) => item.type === "listed");
  if (!hasListedEvent && createdAt) {
    entries.push({
      id: `listed-${property.id}`,
      type: "listed",
      dateIso: createdAt,
      dateFormatted: formatShortUtcDate(createdAt),
      title:
        property.purpose === "rent"
          ? "Offered for Private Lease"
          : "Listed on Market",
      detail: `Asking price recorded at ${property.formattedPrice}`,
      price: property.price,
      status: "active",
    });
  }

  const createdMs = createdAt ? new Date(createdAt).getTime() : NaN;
  const updatedMs = updatedAt ? new Date(updatedAt).getTime() : NaN;
  const hasSignificantUpdate =
    !Number.isNaN(updatedMs) &&
    (Number.isNaN(createdMs) || updatedMs - createdMs > 60 * 60 * 1000);

  if (hasSignificantUpdate && entries.length <= 1) {
    const status = resolveListingStatus(property);
    entries.push({
      id: `updated-${property.id}`,
      type: status !== "active" ? "status-change" : "updated",
      dateIso: updatedAt,
      dateFormatted: formatShortUtcDate(updatedAt),
      title:
        status !== "active"
          ? `Status: ${formatListingStatusLabel(status)}`
          : "Listing Updated",
      detail: `Current offering: ${property.formattedPrice}`,
      price: property.price,
      status,
    });
  }

  return entries.sort(
    (a, b) => new Date(b.dateIso).getTime() - new Date(a.dateIso).getTime()
  );
}
