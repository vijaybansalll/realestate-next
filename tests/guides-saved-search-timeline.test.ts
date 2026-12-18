import { describe, expect, it } from "bun:test";
import {
  buildListingActivityTimeline,
  resolveListingStatus,
} from "@/lib/freshness";
import {
  buildCatalogHrefForSavedSearch,
  buildSearchSnapshot,
  diffSavedSearchMatches,
  matchesSavedSearch,
  suggestSavedSearchName,
} from "@/lib/saved-searches";
import { parsePropertyFilterParams } from "@/components/properties/use-property-filters";
import {
  decodeSharedShortlistToken,
  encodeSharedShortlistToken,
} from "@/lib/shortlist-share";
import {
  clusterPropertiesForZoom,
  formatShortPrice,
  inferListingCurrency,
  pointInPolygon,
  resolveListingCurrency,
} from "@/lib/geo";
import { renderSavedSearchAlertEmail } from "@/lib/email-templates";
import { createVisitorInquiryCancelToken } from "@/lib/auth";
import {
  createInquiryRecord,
  resetInquiriesStoreForTests,
} from "@/lib/inquiries-store";
import { PATCH as cancelInquiryRoute } from "@/app/api/inquiries/route";
import { mapPropertyToRow, mapRowToProperty } from "@/lib/supabase-mapper";
import { listingAlertCreateSchema } from "@/lib/alerts-store";
import type { Property, SavedSearch } from "@/types";

const BASE_PROPERTY: Property = {
  id: "prop-test-101",
  title: "Coldwater Ridge Pavilion",
  location: "Beverly Hills, California",
  latitude: 34.0901,
  longitude: -118.4065,
  purpose: "buy",
  type: "estate",
  bhk: 5,
  bedrooms: 5,
  bathrooms: 6,
  garage: 3,
  price: 12000000,
  formattedPrice: "$12,000,000",
  isLuxury: true,
  homeAreaSqM: 580,
  landAreaSqM: 2100,
  size: "580 m²",
  image: "/images/estates/canyon-ridge-estate.jpg",
  images: [
    "/images/estates/canyon-ridge-estate.jpg",
    "/images/estates/alpine-timber-retreat.jpg",
    "/images/estates/limestone-living-gallery.jpg",
  ],
  description:
    "Architectural limestone pavilion framed by mature olive groves and terrace views.",
  features: ["Infinity Pool"],
  featured: true,
  listingStatus: "active",
  createdAt: "2026-10-01T10:00:00Z",
  updatedAt: "2026-10-05T10:00:00Z",
};

describe("Saved search diffing, shareable shortlists & visitor follow-ups", () => {
  it("preserves full catalog filters across SavedSearch match & URL round-trip", () => {
    const fullSavedSearch: SavedSearch = {
      id: "search-full",
      name: "Luxury Waterfront Estates",
      purpose: "buy",
      propertyType: "estate",
      location: "Beverly Hills",
      bhk: "5+",
      luxuryOnly: true,
      waterfrontOnly: true,
      sortBy: "price-desc",
      frequency: "daily",
      createdAt: "2026-10-05T10:00:00Z",
      lastCheckedAt: "2026-10-05T10:00:00Z",
      snapshot: {},
    };

    const withWaterfront: Property = {
      ...BASE_PROPERTY,
      features: ["Infinity Pool", "Waterfront Deck"],
    };
    expect(matchesSavedSearch(BASE_PROPERTY, fullSavedSearch)).toBe(false);
    expect(matchesSavedSearch(withWaterfront, fullSavedSearch)).toBe(true);

    const href = buildCatalogHrefForSavedSearch(fullSavedSearch);
    const queryStr = href.split("?")[1]?.split("#")[0] || "";
    const reparsed = parsePropertyFilterParams(new URLSearchParams(queryStr));
    expect(reparsed.bhk).toBe("5+");
    expect(reparsed.luxuryOnly).toBe(true);
    expect(reparsed.waterfrontOnly).toBe(true);
    expect(reparsed.sortBy).toBe("price-desc");
  });

  it("tracks new listings, price changes, and status updates since snapshot", () => {
    const initialCatalog: Property[] = [BASE_PROPERTY];
    const criteria = {
      purpose: "buy" as const,
      propertyType: "all" as const,
      location: "Beverly Hills",
      maxPrice: 15000000,
    };

    const savedSearch: SavedSearch = {
      id: "search-1",
      name: suggestSavedSearchName(criteria),
      ...criteria,
      frequency: "daily",
      createdAt: "2026-10-05T10:00:00Z",
      lastCheckedAt: "2026-10-05T10:00:00Z",
      snapshot: buildSearchSnapshot(initialCatalog, criteria),
    };

    const updatedCatalog: Property[] = [
      {
        ...BASE_PROPERTY,
        price: 11250000,
        formattedPrice: "$11,250,000",
        listingStatus: "price-reduced",
        updatedAt: "2026-10-12T10:00:00Z",
      },
      {
        ...BASE_PROPERTY,
        id: "prop-test-102",
        title: "Trousdale Glass Pavilion",
        price: 14000000,
        formattedPrice: "$14,000,000",
        updatedAt: "2026-10-13T10:00:00Z",
      },
    ];

    const diff = diffSavedSearchMatches(savedSearch, updatedCatalog);
    expect(diff.newListings.length).toBe(1);
    expect(diff.newListings[0].property.id).toBe("prop-test-102");
    expect(diff.priceChanges.length).toBe(1);
    expect(diff.priceChanges[0].kind).toBe("price-drop");
    expect(diff.statusUpdates.length).toBe(1);
    expect(diff.totalChanges).toBe(3);
  });

  it("round-trips shareable read-only shortlists without exposing private notes in URLs", () => {
    const token = encodeSharedShortlistToken({
      title: "Weekend Tour",
      ids: ["prop-test-101", "prop-test-102"],
    });
    const decoded = decodeSharedShortlistToken(token);
    expect(decoded?.title).toBe("Weekend Tour");
    expect(decoded?.ids).toEqual(["prop-test-101", "prop-test-102"]);
    expect("notes" in (decoded || {})).toBe(false);
  });

  it("requires a valid signed HMAC token for visitor inquiry cancellation", async () => {
    resetInquiriesStoreForTests();
    const created = await createInquiryRecord({
      name: "Jordan Patel",
      email: "jordan@example.com",
      message: "Is this still available?",
      propertyId: BASE_PROPERTY.id,
      propertyTitle: BASE_PROPERTY.title,
      source: "property-detail-page",
      leadContext: {
        landingPath: "/properties/prop-test-101",
        searchQuery: "Beverly Hills",
        preset: "open-houses",
      },
    });
    expect(created.data.notes).toContain('Search: "Beverly Hills"');

    const badCancel = await cancelInquiryRoute(
      new Request("http://localhost:3000/api/inquiries", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          inquiryId: created.data.id,
          email: "jordan@example.com",
          cancelToken: "forged-invalid-token-1234567890",
        }),
      })
    );
    expect(badCancel.status).toBe(403);

    const cancelToken = await createVisitorInquiryCancelToken(
      created.data.id,
      "jordan@example.com"
    );
    const validCancel = await cancelInquiryRoute(
      new Request("http://localhost:3000/api/inquiries", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          inquiryId: created.data.id,
          email: "jordan@example.com",
          cancelToken,
        }),
      })
    );
    expect(validCancel.status).toBe(200);
    const json = (await validCancel.json()) as {
      inquiry: { status: string };
    };
    expect(json.inquiry.status).toBe("closed");
  });

  it("validates named daily alerts in listingAlertCreateSchema", () => {
    const parsed = listingAlertCreateSchema.safeParse({
      name: "Westside Villas Daily",
      email: "buyer@example.com",
      purpose: "buy",
      propertyType: "commercial",
      location: "Beverly Hills",
      frequency: "daily",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.frequency).toBe("daily");
      expect(parsed.data.name).toBe("Westside Villas Daily");
    }
  });
});

describe("Currencies, clustering, mapper & alert email template", () => {
  it("infers listing currencies consistently across labels and short prices", () => {
    expect(inferListingCurrency("£4,200,000")).toBe("GBP");
    expect(inferListingCurrency("CA$3,500,000")).toBe("CAD");
    expect(inferListingCurrency("$12,000,000")).toBe("CAD");
    expect(inferListingCurrency("US$12,000,000")).toBe("USD");
    expect(formatShortPrice(4200000, "buy", "£4,200,000")).toBe("£4.2M");
    expect(formatShortPrice(3500000, "buy", "CA$3,500,000")).toBe("$3.5M");
    expect(formatShortPrice(3500000, "buy", "$3,500,000")).toBe("$3.5M");
  });

  it("clusters nearby properties at distant zoom and checks polygon containment", () => {
    const secondClose: Property = {
      ...BASE_PROPERTY,
      id: "prop-test-103",
      latitude: 34.095,
      longitude: -118.41,
      price: 9000000,
    };
    const distantClusters = clusterPropertiesForZoom(
      [BASE_PROPERTY, secondClose],
      4
    );
    expect(distantClusters.length).toBe(1);
    expect(distantClusters[0].properties.length).toBe(2);

    const closeClusters = clusterPropertiesForZoom(
      [BASE_PROPERTY, secondClose],
      11
    );
    expect(closeClusters.length).toBe(2);

    const box = [
      { lat: 34.0, lng: -118.5 },
      { lat: 34.0, lng: -118.3 },
      { lat: 34.2, lng: -118.3 },
      { lat: 34.2, lng: -118.5 },
    ];
    expect(pointInPolygon({ lat: 34.09, lng: -118.41 }, box)).toBe(true);
    expect(pointInPolygon({ lat: 40.71, lng: -74.0 }, box)).toBe(false);
  });

  it("round-trips status, currency, timeline & commercial details through mapper", () => {
    const history = [
      {
        id: "evt-1",
        type: "listed" as const,
        date: "2026-10-01T10:00:00Z",
        title: "Listed on Market",
        detail: "Introduced at $12,000,000",
        price: 12000000,
        status: "active" as const,
      },
      {
        id: "evt-2",
        type: "price-change" as const,
        date: "2026-10-15T10:00:00Z",
        title: "Price Reduced (-$500,000)",
        detail: "Updated from $12,000,000 to $11,500,000",
        price: 11500000,
        previousPrice: 12000000,
      },
    ];

    const row = mapPropertyToRow({
      ...BASE_PROPERTY,
      type: "commercial",
      currency: "GBP",
      price: 11500000,
      formattedPrice: "£11,500,000",
      listingStatus: "under-offer",
      activityHistory: history,
      commercialDetails: {
        useType: "Mixed-Use",
        zoning: "C-2",
        parkingSpaces: 18,
        leaseTerm: "Fee Simple",
      },
    });

    const restored = mapRowToProperty({ id: "prop-test-101", ...row });
    expect(resolveListingStatus(restored)).toBe("under-offer");
    expect(restored.currency).toBe("GBP");
    expect(resolveListingCurrency({ ...BASE_PROPERTY, currency: "CAD" })).toBe(
      "CAD"
    );
    expect(formatShortPrice(5500000, "buy", undefined, "EUR")).toBe("€5.5M");
    expect(restored.activityHistory?.length).toBe(2);
    expect(restored.commercialDetails?.zoning).toBe("C-2");

    const timeline = buildListingActivityTimeline(restored);
    expect(timeline.length).toBe(2);
    expect(timeline[0].id).toBe("evt-2");
  });

  it("renders saved-search alert email template", () => {
    const alertEmail = renderSavedSearchAlertEmail({
      recipientEmail: "buyer@example.com",
      searchName: "Mayfair Penthouses",
      location: "London",
      frequency: "daily",
      mode: "digest",
      matches: [
        {
          id: "prop-uk-1",
          title: "Mayfair Penthouse",
          location: "Mayfair, London",
          formattedPrice: "£9,200,000",
          purpose: "buy",
        },
      ],
    });
    expect(alertEmail.subject).toContain("1 Matching Listing");
    expect(alertEmail.html).toContain("Mayfair Penthouse");
    expect(alertEmail.text).toContain("prop-uk-1");
  });
});
