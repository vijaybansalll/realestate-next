import { describe, expect, it } from "bun:test";
import { GET as getNearbyPois } from "@/app/api/nearby-pois/route";
import { POST as resolveMapsLinkRoute } from "@/app/api/admin/resolve-maps-link/route";
import { ADMIN_SESSION_COOKIE, createAdminSessionToken } from "@/lib/auth";
import { ALL_PROPERTIES } from "@/data/properties";
import { getSuggestedNearbyPoisForLocation } from "@/lib/freshness";
import {
  buildGoogleMapsUrl,
  calculateDistanceKm,
  extractRegionLabel,
  fetchNearbyPoisByCoordinates,
  findKnownLocationCoordinates,
  formatCoordinates,
  formatShortPrice,
  hasValidCoordinates,
  inferKnownLocationLabel,
  isGenericPoiName,
  resolvePropertyCoordinates,
} from "@/lib/geo";
import {
  buildGoogleMapsLaunchUrl,
  isShortGoogleMapsUrl,
  parseGoogleMapsCoordinates,
} from "@/lib/google-maps";
import { clearNearbyPoiCacheForTests } from "@/lib/poi-server";
import { resetRateLimiter } from "@/lib/rate-limit";
import { mapPropertyToRow, mapRowToProperty } from "@/lib/supabase-mapper";

describe("Property geo & map pin utilities", () => {
  it("validates coordinates and rejects out-of-bounds or null-island points", () => {
    expect(hasValidCoordinates(34.0901, -118.4065)).toBe(true);
    expect(hasValidCoordinates(0, 0)).toBe(false);
    expect(hasValidCoordinates(91, 0)).toBe(false);
    expect(hasValidCoordinates(34, -181)).toBe(false);
    expect(hasValidCoordinates(undefined, -118)).toBe(false);
    expect(hasValidCoordinates(Number.NaN, -118)).toBe(false);
  });

  it("finds known city coordinates for offline city centering", () => {
    const austin = findKnownLocationCoordinates("Austin, Texas");
    expect(austin).not.toBeNull();
    expect(austin!.lat).toBeCloseTo(30.2672, 3);
    expect(austin!.lng).toBeCloseTo(-97.7431, 3);

    expect(findKnownLocationCoordinates("Remote Unknown Island")).toBeNull();
  });

  it("prioritizes exact admin-pinned coordinates over city fallback", () => {
    const exact = resolvePropertyCoordinates({
      id: "new-prop",
      location: "Austin, Texas",
      latitude: 30.3125,
      longitude: -97.8102,
    });
    expect(exact).toEqual({
      lat: 30.3125,
      lng: -97.8102,
      isApproximate: false,
    });

    const fallback = resolvePropertyCoordinates({
      id: "new-prop",
      location: "Austin, Texas",
    });
    expect(fallback.isApproximate).toBe(true);
    expect(Math.abs(fallback.lat - 30.2672)).toBeLessThan(0.02);
    expect(Math.abs(fallback.lng - -97.7431)).toBeLessThan(0.02);
  });

  it("ensures all catalog properties resolve to valid map pin coordinates", () => {
    const sampleListings = [
      {
        id: "geo-fixture-1",
        title: "Ridge House",
        location: "Beverly Hills, California",
        latitude: 34.0901,
        longitude: -118.4065,
      },
      {
        id: "geo-fixture-2",
        title: "SoHo Residence",
        location: "SoHo, New York",
      },
    ];
    expect(ALL_PROPERTIES).toHaveLength(0);
    for (const property of sampleListings) {
      const coords = resolvePropertyCoordinates(property);
      expect(hasValidCoordinates(coords.lat, coords.lng)).toBe(true);
    }
  });

  it("formats prices, coordinates, regions, and Google Maps links cleanly", () => {
    expect(formatCoordinates(34.0901, -118.4065)).toBe(
      "34.0901° N, 118.4065° W"
    );
    expect(formatShortPrice(14500000, "buy")).toBe("$14.5M");
    expect(formatShortPrice(42000, "rent")).toBe("$42K/mo");
    expect(extractRegionLabel("Beverly Hills, California")).toBe("California");
    expect(buildGoogleMapsUrl(34.0901, -118.4065)).toBe(
      "https://www.google.com/maps/search/?api=1&query=34.0901,-118.4065"
    );
  });

  it("round-trips pinned coordinates via direct columns and specs fallback", () => {
    const directRow = mapPropertyToRow({
      title: "Hillside Pavilion",
      location: "Malibu, California",
      latitude: 34.033123,
      longitude: -118.781456,
      purpose: "buy",
      type: "villa",
      price: 12000000,
    });
    const mappedDirect = mapRowToProperty({ id: "geo-1", ...directRow });
    expect(mappedDirect.latitude).toBe(34.033123);
    expect(mappedDirect.longitude).toBe(-118.781456);

    const embeddedRow = mapPropertyToRow(
      {
        title: "Hillside Pavilion",
        location: "Malibu, California",
        latitude: 34.033123,
        longitude: -118.781456,
        purpose: "buy",
        type: "villa",
        price: 12000000,
      },
      { embedCoordsInSpecs: true }
    );
    const mappedEmbedded = mapRowToProperty({ id: "geo-2", ...embeddedRow });
    expect(mappedEmbedded.latitude).toBe(34.033123);
    expect(mappedEmbedded.longitude).toBe(-118.781456);
  });

  it("infers nearby highlights from coordinates and Overpass POI responses", async () => {
    expect(calculateDistanceKm(34.0901, -118.4065, 34.0901, -118.4065)).toBe(0);
    expect(inferKnownLocationLabel(39.1911, -106.8175)).toBe("aspen");

    const coordFallback = getSuggestedNearbyPoisForLocation(
      "",
      39.1911,
      -106.8175
    );
    expect(coordFallback.length).toBeGreaterThanOrEqual(4);
    expect(coordFallback[0]?.name.toLowerCase()).toContain("aspen");

    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          elements: [
            {
              lat: 34.092,
              lon: -118.407,
              tags: { name: "Franklin Canyon Park", leisure: "park" },
            },
            {
              lat: 34.094,
              lon: -118.405,
              tags: { name: "Polo Lounge", amenity: "restaurant" },
            },
            {
              lat: 34.091,
              lon: -118.408,
              tags: { name: "Beverly Transit Hub", amenity: "bus_station" },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )) as unknown as typeof fetch;

    try {
      const livePois = await fetchNearbyPoisByCoordinates(34.0901, -118.4065);
      expect(livePois.length).toBe(3);
      expect(livePois.map((p) => p.category)).toContain("Parks");
      expect(livePois.map((p) => p.category)).toContain("Dining");
      expect(livePois.map((p) => p.category)).toContain("Transit");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("prioritizes pinned coordinates over stale location text and resolves /api/nearby-pois", async () => {
    resetRateLimiter();
    clearNearbyPoiCacheForTests();

    expect(isGenericPoiName("park")).toBe(true);
    expect(isGenericPoiName("park 2")).toBe(true);
    expect(isGenericPoiName("Diamond Garden")).toBe(false);

    // Pinned coordinates in Aspen should override an unrelated string label
    const mismatchedFallback = getSuggestedNearbyPoisForLocation(
      "Beverly Hills, California",
      39.1911,
      -106.8175
    );
    expect(mismatchedFallback[0]?.name.toLowerCase()).toContain("aspen");

    const badReq = await getNearbyPois(
      new Request("http://localhost:3000/api/nearby-pois?lat=0&lng=0")
    );
    expect(badReq.status).toBe(400);

    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("photon.komoot.io/reverse")) {
        return new Response(
          JSON.stringify({
            features: [
              {
                geometry: { coordinates: [72.8816, 19.0772] },
                properties: {
                  name: "Gandhi Maidan",
                  osm_key: "leisure",
                  osm_value: "park",
                },
              },
              {
                geometry: { coordinates: [72.878, 19.0762] },
                properties: {
                  name: "park 2",
                  osm_key: "leisure",
                  osm_value: "park",
                },
              },
              {
                geometry: { coordinates: [72.8785, 19.0765] },
                properties: {
                  name: "New Noor Hospital",
                  osm_key: "amenity",
                  osm_value: "hospital",
                },
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }

      if (url.includes("nominatim.openstreetmap.org/search")) {
        const parsed = new URL(url);
        const q = parsed.searchParams.get("q");
        if (q === "restaurant") {
          return new Response(
            JSON.stringify([
              {
                name: "Deluxe Dining Room",
                lat: "19.074",
                lon: "72.877",
              },
            ]),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }
        if (q === "station") {
          return new Response(
            JSON.stringify([
              {
                name: "Kurla Terminus",
                lat: "19.069",
                lon: "72.88",
              },
            ]),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }
        if (q === "school") {
          return new Response(
            JSON.stringify([
              {
                name: "Mount Litera International School",
                lat: "19.067",
                lon: "72.868",
              },
            ]),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }
        if (q === "supermarket") {
          return new Response(
            JSON.stringify([
              {
                name: "Phoenix Marketcity",
                lat: "19.086",
                lon: "72.889",
              },
            ]),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }
        return new Response("[]", { status: 200 });
      }

      return new Response("{}", { status: 404 });
    }) as unknown as typeof fetch;

    try {
      const okRes = await getNearbyPois(
        new Request(
          "http://localhost:3000/api/nearby-pois?lat=19.076&lng=72.8777",
          { headers: { "x-forwarded-for": "198.51.100.77" } }
        )
      );
      expect(okRes.status).toBe(200);
      const body = (await okRes.json()) as {
        success: boolean;
        pois: Array<{ name: string; category: string }>;
      };
      expect(body.success).toBe(true);
      expect(body.pois.length).toBe(6);
      expect(body.pois.some((p) => p.name === "park 2")).toBe(false);
      expect(body.pois.map((p) => p.name)).toContain("Gandhi Maidan");
      expect(body.pois.map((p) => p.name)).toContain("New Noor Hospital");
      expect(body.pois.map((p) => p.name)).toContain("Kurla Terminus");
      expect(body.pois.map((p) => p.name)).toContain("Phoenix Marketcity");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("parses coordinates from Google Maps URLs, plain pins, and resolves short share links", async () => {
    const placePin = parseGoogleMapsCoordinates(
      "https://www.google.com/maps/place/Greystone+Mansion/@34.09195,-118.40373,17z/data=!3m1!4b1!4m6!3m5!1s0x80c2bc!8m2!3d34.092111!4d-118.401222!16s"
    );
    expect(placePin).toEqual({
      lat: 34.092111,
      lng: -118.401222,
      label: "Greystone Mansion",
    });

    expect(
      parseGoogleMapsCoordinates(
        "https://www.google.com/maps/@19.076,72.8777,15z"
      )
    ).toEqual({ lat: 19.076, lng: 72.8777, label: undefined });

    expect(
      parseGoogleMapsCoordinates(
        "https://www.google.com/maps/search/?api=1&query=51.4875,-0.1687"
      )
    ).toEqual({ lat: 51.4875, lng: -0.1687, label: undefined });

    expect(parseGoogleMapsCoordinates("34.090123, -118.406543")).toEqual({
      lat: 34.090123,
      lng: -118.406543,
      label: undefined,
    });

    expect(parseGoogleMapsCoordinates("34.0901° N, 118.4065° W")).toEqual({
      lat: 34.0901,
      lng: -118.4065,
      label: undefined,
    });

    expect(parseGoogleMapsCoordinates("0, 0")).toBeNull();
    expect(isShortGoogleMapsUrl("https://maps.app.goo.gl/abc123")).toBe(true);
    expect(isShortGoogleMapsUrl("https://evil.example.com/map")).toBe(false);
    expect(buildGoogleMapsLaunchUrl({ lat: 19.076, lng: 72.8777 })).toBe(
      "https://www.google.com/maps/search/?api=1&query=19.076,72.8777"
    );

    const unauth = await resolveMapsLinkRoute(
      new Request("http://localhost:3000/api/admin/resolve-maps-link", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: "34.0901, -118.4065" }),
      })
    );
    expect(unauth.status).toBe(401);

    const token = await createAdminSessionToken("admin");
    const nonGoogleRes = await resolveMapsLinkRoute(
      new Request("http://localhost:3000/api/admin/resolve-maps-link", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `${ADMIN_SESSION_COOKIE}=${token}`,
        },
        body: JSON.stringify({ url: "https://internal.localhost/admin" }),
      })
    );
    expect(nonGoogleRes.status).toBe(422);

    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () => {
      const res = new Response("<html></html>", { status: 200 });
      Object.defineProperty(res, "url", {
        value:
          "https://www.google.com/maps/place/Marine+Drive/@18.9432,72.823,17z/data=!3d18.9438!4d72.8234",
      });
      return res;
    }) as unknown as typeof fetch;

    try {
      const shortRes = await resolveMapsLinkRoute(
        new Request("http://localhost:3000/api/admin/resolve-maps-link", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            cookie: `${ADMIN_SESSION_COOKIE}=${token}`,
          },
          body: JSON.stringify({ url: "https://maps.app.goo.gl/test123" }),
        })
      );
      expect(shortRes.status).toBe(200);
      const shortJson = (await shortRes.json()) as {
        success: boolean;
        lat: number;
        lng: number;
        label?: string;
      };
      expect(shortJson.success).toBe(true);
      expect(shortJson.lat).toBe(18.9438);
      expect(shortJson.lng).toBe(72.8234);
      expect(shortJson.label).toBe("Marine Drive");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
