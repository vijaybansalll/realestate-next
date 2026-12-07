import type { Property } from "@/types";

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface ResolvedCoordinates extends Coordinates {
  isApproximate: boolean;
}

export interface GeocodeResult {
  displayName: string;
  lat: number;
  lng: number;
}

export const DEFAULT_MAP_CENTER: Coordinates = {
  lat: 34.0901,
  lng: -118.4065,
};

/**
 * Known city/neighborhood coordinates for fallback resolution when a
 * property record does not yet store explicit latitude/longitude.
 */
const KNOWN_LOCATION_COORDINATES: Array<{
  keywords: string[];
  coords: Coordinates;
}> = [
  { keywords: ["beverly hills"], coords: { lat: 34.0901, lng: -118.4065 } },
  { keywords: ["malibu"], coords: { lat: 34.0259, lng: -118.7798 } },
  { keywords: ["bel air"], coords: { lat: 34.1002, lng: -118.4595 } },
  { keywords: ["pacific palisades"], coords: { lat: 34.0489, lng: -118.5264 } },
  {
    keywords: ["venice beach", "venice"],
    coords: { lat: 33.985, lng: -118.4695 },
  },
  { keywords: ["los angeles"], coords: { lat: 34.0522, lng: -118.2437 } },
  {
    keywords: ["presidio heights", "san francisco"],
    coords: { lat: 37.7885, lng: -122.4581 },
  },
  { keywords: ["california"], coords: { lat: 34.0522, lng: -118.2437 } },
  { keywords: ["tribeca"], coords: { lat: 40.7163, lng: -74.0086 } },
  { keywords: ["soho"], coords: { lat: 40.7233, lng: -74.003 } },
  {
    keywords: ["manhattan", "new york"],
    coords: { lat: 40.758, lng: -73.9855 },
  },
  {
    keywords: ["jersey city", "new jersey"],
    coords: { lat: 40.7178, lng: -74.0431 },
  },
  { keywords: ["paradise valley"], coords: { lat: 33.5312, lng: -111.9426 } },
  { keywords: ["scottsdale"], coords: { lat: 33.4942, lng: -111.9261 } },
  { keywords: ["arizona"], coords: { lat: 33.4484, lng: -112.074 } },
  { keywords: ["aspen"], coords: { lat: 39.1911, lng: -106.8175 } },
  { keywords: ["colorado"], coords: { lat: 39.5501, lng: -105.7821 } },
  {
    keywords: ["chelsea", "kensington", "london"],
    coords: { lat: 51.4875, lng: -0.1687 },
  },
  { keywords: ["austin", "texas"], coords: { lat: 30.2672, lng: -97.7431 } },
  { keywords: ["miami", "florida"], coords: { lat: 25.7617, lng: -80.1918 } },
  { keywords: ["palm beach"], coords: { lat: 26.7056, lng: -80.0364 } },
];

export const SEED_COORDINATES_BY_ID: Record<string, Coordinates> = {
  "prop-1": { lat: 34.0901, lng: -118.4065 },
  "prop-2": { lat: 34.0259, lng: -118.7798 },
  "prop-3": { lat: 40.7163, lng: -74.0086 },
  "prop-4": { lat: 33.5312, lng: -111.9426 },
  "prop-5": { lat: 39.1911, lng: -106.8175 },
  "prop-6": { lat: 33.4942, lng: -111.9261 },
  "prop-7": { lat: 40.7233, lng: -74.003 },
  "prop-8": { lat: 33.985, lng: -118.4695 },
  "prop-9": { lat: 51.4875, lng: -0.1687 },
  "prop-10": { lat: 40.7178, lng: -74.0431 },
  "prop-11": { lat: 34.1002, lng: -118.4595 },
  "prop-12": { lat: 30.2672, lng: -97.7431 },
  "prop-13": { lat: 34.0489, lng: -118.5264 },
  "prop-14": { lat: 37.7885, lng: -122.4581 },
};

export function hasValidCoordinates(
  lat?: number | null,
  lng?: number | null
): boolean {
  return (
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180 &&
    !(lat === 0 && lng === 0)
  );
}

/**
 * Deterministic tiny spread for fallback city-matched pins so properties in the
 * same city remain distinguishable if exact coordinates were not stored yet.
 */
function deterministicOffset(seed: string): Coordinates {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  const latOffset = ((hash & 0xff) / 255 - 0.5) * 0.012;
  const lngOffset = (((hash >> 8) & 0xff) / 255 - 0.5) * 0.012;
  return { lat: latOffset, lng: lngOffset };
}

export function findKnownLocationCoordinates(
  query: string
): Coordinates | null {
  const loc = query.trim().toLowerCase();
  if (!loc) return null;
  for (const entry of KNOWN_LOCATION_COORDINATES) {
    if (entry.keywords.some((kw) => loc.includes(kw))) {
      return { ...entry.coords };
    }
  }
  return null;
}

export function resolvePropertyCoordinates(
  property: Pick<Property, "id" | "location" | "latitude" | "longitude">
): ResolvedCoordinates {
  if (hasValidCoordinates(property.latitude, property.longitude)) {
    return {
      lat: Number(property.latitude),
      lng: Number(property.longitude),
      isApproximate: false,
    };
  }

  const seeded = SEED_COORDINATES_BY_ID[property.id];
  if (seeded) {
    return { ...seeded, isApproximate: false };
  }

  const known = findKnownLocationCoordinates(property.location || "");
  if (known) {
    const offset = deterministicOffset(property.id || property.location || "");
    return {
      lat: Number((known.lat + offset.lat).toFixed(6)),
      lng: Number((known.lng + offset.lng).toFixed(6)),
      isApproximate: true,
    };
  }

  const offset = deterministicOffset(property.id || "default");
  return {
    lat: Number((DEFAULT_MAP_CENTER.lat + offset.lat).toFixed(6)),
    lng: Number((DEFAULT_MAP_CENTER.lng + offset.lng).toFixed(6)),
    isApproximate: true,
  };
}

export function formatCoordinates(lat: number, lng: number): string {
  const latDir = lat >= 0 ? "N" : "S";
  const lngDir = lng >= 0 ? "E" : "W";
  return `${Math.abs(lat).toFixed(4)}° ${latDir}, ${Math.abs(lng).toFixed(4)}° ${lngDir}`;
}

export function formatShortPrice(
  price: number,
  purpose: "buy" | "rent"
): string {
  if (!Number.isFinite(price) || price <= 0) return "$0";
  const suffix = purpose === "rent" ? "/mo" : "";
  if (price >= 1_000_000) {
    const val = price / 1_000_000;
    return `$${val >= 10 ? val.toFixed(1).replace(/\.0$/, "") : val.toFixed(2).replace(/\.?0+$/, "")}M${suffix}`;
  }
  if (price >= 1_000) {
    return `$${Math.round(price / 1_000)}K${suffix}`;
  }
  return `$${price.toLocaleString()}${suffix}`;
}

export function buildGoogleMapsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}

let nominatimRequestQueue: Promise<void> = Promise.resolve();
let lastNominatimRequestAt = 0;

async function fetchNominatim(url: string): Promise<Response> {
  const request = nominatimRequestQueue.then(async () => {
    const waitMs = Math.max(0, 1100 - (Date.now() - lastNominatimRequestAt));
    if (waitMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
    lastNominatimRequestAt = Date.now();
    return fetch(url, { headers: { Accept: "application/json" } });
  });

  nominatimRequestQueue = request.then(
    () => undefined,
    () => undefined
  );
  return request;
}

export async function searchAddressNominatim(
  query: string
): Promise<GeocodeResult[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(
    trimmed
  )}`;

  const res = await fetchNominatim(url);

  if (!res.ok) {
    throw new Error(`Address lookup failed (${res.status})`);
  }

  const data = (await res.json()) as Array<{
    display_name?: string;
    lat?: string;
    lon?: string;
  }>;

  return data
    .map((item) => ({
      displayName: item.display_name || trimmed,
      lat: Number(item.lat),
      lng: Number(item.lon),
    }))
    .filter((item) => hasValidCoordinates(item.lat, item.lng));
}

export async function reverseGeocodeNominatim(
  lat: number,
  lng: number
): Promise<string | null> {
  if (!hasValidCoordinates(lat, lng)) return null;

  const url = `https://nominatim.openstreetmap.org/reverse?format=json&zoom=14&lat=${lat}&lon=${lng}`;
  const res = await fetchNominatim(url);

  if (!res.ok) return null;

  const data = (await res.json()) as {
    display_name?: string;
    address?: {
      neighbourhood?: string;
      suburb?: string;
      city?: string;
      town?: string;
      village?: string;
      state?: string;
      country?: string;
    };
  };

  const addr = data.address;
  if (addr) {
    const locality =
      addr.neighbourhood ||
      addr.suburb ||
      addr.city ||
      addr.town ||
      addr.village;
    const region = addr.state || addr.country;
    if (locality && region && locality !== region) {
      return `${locality}, ${region}`;
    }
    if (locality) return locality;
  }

  return data.display_name || null;
}

/**
 * Extracts a clean region/city label from a property location string for
 * location quick-jump filters on maps.
 */
export function extractRegionLabel(location: string): string {
  const parts = location
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    return parts[parts.length - 1];
  }
  return parts[0] || "Other";
}
