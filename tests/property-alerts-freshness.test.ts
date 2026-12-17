import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { ADMIN_SESSION_COOKIE, createAdminSessionToken } from "@/lib/auth";
import {
  isAlertDueForDispatch,
  resetAlertsStoreForTests,
} from "@/lib/alerts-store";
import {
  evaluateListingFreshness,
  getEffectiveNearbyPois,
  STALE_LISTING_THRESHOLD_DAYS,
} from "@/lib/freshness";
import { resetRateLimiter } from "@/lib/rate-limit";
import { createProperty, resetSupabaseCacheForTests } from "@/lib/supabase";
import { mapPropertyToRow, mapRowToProperty } from "@/lib/supabase-mapper";
import {
  GET as listAlerts,
  POST as subscribeAlert,
} from "@/app/api/alerts/route";
import { POST as dispatchAlertsRoute } from "@/app/api/alerts/dispatch/route";
import type { Property } from "@/types";

const FIXTURE_PROPERTY: Property = {
  id: "test-alert-prop-1",
  title: "Canyon Ridge Estate",
  location: "Beverly Hills, California",
  latitude: 34.0901,
  longitude: -118.4065,
  purpose: "buy",
  type: "estate",
  bhk: 5,
  bedrooms: 5,
  bathrooms: 6,
  garage: 4,
  price: 14500000,
  formattedPrice: "$14,500,000",
  isLuxury: true,
  homeAreaSqM: 650,
  landAreaSqM: 2200,
  size: "650 m²",
  image: "/images/estates/canyon-ridge-estate.jpg",
  images: ["/images/estates/canyon-ridge-estate.jpg"],
  description: "Architectural hillside residence.",
  features: ["Infinity Pool"],
  featured: true,
};

const originalSupabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const originalAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const originalServiceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;

describe("POIs and listing freshness", () => {
  it("returns only supplied nearby points of interest without fabricating dummy POIs", () => {
    expect(getEffectiveNearbyPois(FIXTURE_PROPERTY)).toEqual([]);
    const withPois = getEffectiveNearbyPois({
      ...FIXTURE_PROPERTY,
      nearbyPointsOfInterest: [
        { name: "Stanley Park", category: "Parks", distance: "0.8 km" },
      ],
    });
    expect(withPois.length).toBe(1);
    expect(withPois[0].name).toBe("Stanley Park");
  });

  it("evaluates listing freshness and flags stale listings", () => {
    const staleProp = {
      ...FIXTURE_PROPERTY,
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-15T00:00:00Z",
    };
    const nowMs = new Date("2026-04-01T00:00:00Z").getTime();
    const staleSummary = evaluateListingFreshness(staleProp, nowMs);
    expect(staleSummary.daysSinceUpdate).toBeGreaterThanOrEqual(
      STALE_LISTING_THRESHOLD_DAYS
    );
    expect(staleSummary.isStale).toBe(true);
    expect(staleSummary.status).toBe("stale");

    const freshProp = {
      ...FIXTURE_PROPERTY,
      updatedAt: "2026-03-28T00:00:00Z",
    };
    const freshSummary = evaluateListingFreshness(freshProp, nowMs);
    expect(freshSummary.isStale).toBe(false);
    expect(freshSummary.status).toBe("fresh");
  });

  it("round-trips verification and POIs through Supabase mapper", () => {
    const row = mapPropertyToRow({
      title: "Skyline Penthouse",
      location: "Tribeca, New York",
      purpose: "buy",
      type: "penthouse",
      price: 12000000,
      verified: true,
      verifiedNote: "Deed & Escrow Verified",
      nearbyPointsOfInterest: [
        { name: "Hudson Pier 26", category: "Parks", distance: "0.3 km" },
      ],
    });

    const mapped = mapRowToProperty({ id: "test-1", ...row });
    expect(mapped.verified).toBe(true);
    expect(mapped.verifiedNote).toBe("Deed & Escrow Verified");
    expect(mapped.nearbyPointsOfInterest?.[0].name).toBe("Hudson Pier 26");
  });
});

describe("Listing alert subscription API", () => {
  beforeEach(async () => {
    resetRateLimiter();
    resetAlertsStoreForTests();
    resetSupabaseCacheForTests();
    process.env.NEXT_PUBLIC_SUPABASE_URL = "";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "";
    const payload: Omit<Property, "id"> = {
      title: FIXTURE_PROPERTY.title,
      location: FIXTURE_PROPERTY.location,
      latitude: FIXTURE_PROPERTY.latitude,
      longitude: FIXTURE_PROPERTY.longitude,
      purpose: FIXTURE_PROPERTY.purpose,
      type: FIXTURE_PROPERTY.type,
      bhk: FIXTURE_PROPERTY.bhk,
      bedrooms: FIXTURE_PROPERTY.bedrooms,
      bathrooms: FIXTURE_PROPERTY.bathrooms,
      garage: FIXTURE_PROPERTY.garage,
      price: FIXTURE_PROPERTY.price,
      formattedPrice: FIXTURE_PROPERTY.formattedPrice,
      isLuxury: FIXTURE_PROPERTY.isLuxury,
      homeAreaSqM: FIXTURE_PROPERTY.homeAreaSqM,
      landAreaSqM: FIXTURE_PROPERTY.landAreaSqM,
      size: FIXTURE_PROPERTY.size,
      image: FIXTURE_PROPERTY.image,
      images: FIXTURE_PROPERTY.images,
      description: FIXTURE_PROPERTY.description,
      features: FIXTURE_PROPERTY.features,
      featured: FIXTURE_PROPERTY.featured,
    };
    await createProperty(payload);
  });

  afterEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = originalSupabaseUrl;
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = originalAnonKey;
    process.env.SUPABASE_SERVICE_ROLE_KEY = originalServiceRole;
    resetSupabaseCacheForTests();
  });

  it("validates, stores, counts matching listings, and enforces admin access on alert listing", async () => {
    const badRes = await subscribeAlert(
      new Request("http://localhost:3000/api/alerts", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "198.51.100.88",
        },
        body: JSON.stringify({ email: "not-valid" }),
      })
    );
    expect(badRes.status).toBe(400);

    const okRes = await subscribeAlert(
      new Request("http://localhost:3000/api/alerts", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "198.51.100.88",
        },
        body: JSON.stringify({
          email: "investor@example.com",
          purpose: "buy",
          propertyType: "estate",
          location: "Beverly Hills",
          maxPrice: 20000000,
          minBedrooms: 4,
          frequency: "instant",
        }),
      })
    );
    expect(okRes.status).toBe(200);
    const created = (await okRes.json()) as {
      success: boolean;
      matchingCount: number;
      alert: { email: string };
    };
    expect(created.success).toBe(true);
    expect(created.alert.email).toBe("investor@example.com");
    expect(created.matchingCount).toBeGreaterThanOrEqual(1);

    const unauthGet = await listAlerts(
      new Request("http://localhost:3000/api/alerts")
    );
    expect(unauthGet.status).toBe(401);

    const token = await createAdminSessionToken("admin");
    const adminGet = await listAlerts(
      new Request("http://localhost:3000/api/alerts", {
        headers: { cookie: `${ADMIN_SESSION_COOKIE}=${token}` },
      })
    );
    expect(adminGet.status).toBe(200);
    const listBody = (await adminGet.json()) as {
      data: Array<{ email: string }>;
    };
    expect(listBody.data.some((a) => a.email === "investor@example.com")).toBe(
      true
    );
  });

  it("treats 'all' location as wildcard rather than substring filter", async () => {
    const res = await subscribeAlert(
      new Request("http://localhost:3000/api/alerts", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "198.51.100.89",
        },
        body: JSON.stringify({
          email: "wildcard@example.com",
          purpose: "all",
          propertyType: "all",
          location: "all",
          frequency: "weekly",
        }),
      })
    );
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      success: boolean;
      matchingCount: number;
      emailSent: boolean;
      alert: { location: string };
    };
    expect(json.success).toBe(true);
    expect(json.alert.location).toBe("");
    expect(json.matchingCount).toBe(1);
    expect(typeof json.emailSent).toBe("boolean");
  });

  it("enforces auth on /api/alerts/dispatch and respects frequency cadence windows", async () => {
    const prevUser = process.env.EMAIL_USER;
    const prevPass = process.env.EMAIL_PASS;
    const prevCron = process.env.CRON_SECRET;
    process.env.EMAIL_USER = "";
    process.env.EMAIL_PASS = "";
    process.env.CRON_SECRET = "cron-test-secret";

    try {
      const unauth = await dispatchAlertsRoute(
        new Request("http://localhost:3000/api/alerts/dispatch", {
          method: "POST",
        })
      );
      expect(unauth.status).toBe(401);

      const bearerRes = await dispatchAlertsRoute(
        new Request("http://localhost:3000/api/alerts/dispatch", {
          method: "POST",
          headers: { authorization: "Bearer cron-test-secret" },
        })
      );
      expect(bearerRes.status).toBe(200);
      const summary = (await bearerRes.json()) as {
        success: boolean;
        smtpConfigured: boolean;
      };
      expect(summary.success).toBe(true);
      expect(summary.smtpConfigured).toBe(false);

      const now = Date.UTC(2026, 11, 16, 12, 0, 0);
      expect(
        isAlertDueForDispatch(
          {
            id: "a1",
            email: "d@example.com",
            purpose: "buy",
            propertyType: "estate",
            location: "",
            frequency: "daily",
            createdAt: new Date(now - 3600_000).toISOString(),
            lastDispatchedAt: new Date(now - 2 * 3600_000).toISOString(),
          },
          now
        )
      ).toBe(false);
      expect(
        isAlertDueForDispatch(
          {
            id: "a2",
            email: "d2@example.com",
            purpose: "buy",
            propertyType: "estate",
            location: "",
            frequency: "daily",
            createdAt: new Date(now - 48 * 3600_000).toISOString(),
            lastDispatchedAt: new Date(now - 24 * 3600_000).toISOString(),
          },
          now
        )
      ).toBe(true);
    } finally {
      process.env.EMAIL_USER = prevUser;
      process.env.EMAIL_PASS = prevPass;
      process.env.CRON_SECRET = prevCron;
    }
  });
});
