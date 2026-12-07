import { describe, expect, it } from "bun:test";
import { ALL_PROPERTIES } from "@/data/properties";
import {
  buildGoogleMapsUrl,
  extractRegionLabel,
  findKnownLocationCoordinates,
  formatCoordinates,
  formatShortPrice,
  hasValidCoordinates,
  resolvePropertyCoordinates,
} from "@/lib/geo";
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
    expect(ALL_PROPERTIES.length).toBeGreaterThan(0);
    for (const property of ALL_PROPERTIES) {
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
});
