import type {
  ListingActivityEvent,
  ListingStatus,
  NearbyPoi,
  Property,
} from "@/types";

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
  return parsed.toLocaleDateString("en-CA", {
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

export function getEffectiveNearbyPois(property: Property): NearbyPoi[] {
  return Array.isArray(property.nearbyPointsOfInterest)
    ? property.nearbyPointsOfInterest
    : [];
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
