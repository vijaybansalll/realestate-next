import { beforeEach, describe, expect, it } from "bun:test";
import { ADMIN_SESSION_COOKIE, createAdminSessionToken } from "@/lib/auth";
import { resetAlertsStoreForTests } from "@/lib/alerts-store";
import { ALL_PROPERTIES } from "@/data/properties";
import {
  evaluateListingFreshness,
  getEffectiveNearbyPois,
  STALE_LISTING_THRESHOLD_DAYS,
} from "@/lib/freshness";
import { resetRateLimiter } from "@/lib/rate-limit";
import { mapPropertyToRow, mapRowToProperty } from "@/lib/supabase-mapper";
import {
  GET as listAlerts,
  POST as subscribeAlert,
} from "@/app/api/alerts/route";

describe("POIs and listing freshness", () => {
  it("provides nearby points of interest for properties", () => {
    const pois = getEffectiveNearbyPois(ALL_PROPERTIES[0]);
    expect(pois.length).toBeGreaterThanOrEqual(5);
  });

  it("evaluates listing freshness and flags stale listings", () => {
    const staleProp = {
      ...ALL_PROPERTIES[0],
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
      ...ALL_PROPERTIES[0],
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
  beforeEach(() => {
    resetRateLimiter();
    resetAlertsStoreForTests();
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
      alert: { location: string };
    };
    expect(json.success).toBe(true);
    expect(json.alert.location).toBe("");
    expect(json.matchingCount).toBe(ALL_PROPERTIES.length);
  });
});
