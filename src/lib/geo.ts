import type { NearbyPoi, NearbyPoiCategory, Property } from "@/types";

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
  lat: 56.1304,
  lng: -106.3468,
};

/**
 * Known city/neighborhood coordinates for fallback resolution when a
 * property record does not yet store explicit latitude/longitude.
 */
const KNOWN_LOCATION_COORDINATES: Array<{
  keywords: string[];
  coords: Coordinates;
}> = [
  {
    keywords: ["yorkville", "rosedale", "bridle path", "toronto"],
    coords: { lat: 43.6532, lng: -79.3832 },
  },
  { keywords: ["oakville"], coords: { lat: 43.4675, lng: -79.6877 } },
  { keywords: ["muskoka"], coords: { lat: 45.0543, lng: -79.3168 } },
  { keywords: ["ottawa"], coords: { lat: 45.4215, lng: -75.6972 } },
  { keywords: ["ontario"], coords: { lat: 43.6532, lng: -79.3832 } },
  { keywords: ["west vancouver"], coords: { lat: 49.3286, lng: -123.1602 } },
  { keywords: ["vancouver"], coords: { lat: 49.2827, lng: -123.1207 } },
  { keywords: ["whistler"], coords: { lat: 50.1163, lng: -122.9574 } },
  { keywords: ["victoria"], coords: { lat: 48.4284, lng: -123.3656 } },
  { keywords: ["kelowna", "okanagan"], coords: { lat: 49.888, lng: -119.496 } },
  {
    keywords: ["british columbia", "bc"],
    coords: { lat: 49.2827, lng: -123.1207 },
  },
  {
    keywords: ["westmount", "montreal"],
    coords: { lat: 45.5017, lng: -73.5673 },
  },
  {
    keywords: ["mont-tremblant", "tremblant"],
    coords: { lat: 46.1185, lng: -74.5962 },
  },
  {
    keywords: ["quebec city", "quebec"],
    coords: { lat: 46.8139, lng: -71.208 },
  },
  { keywords: ["banff"], coords: { lat: 51.1784, lng: -115.5708 } },
  { keywords: ["canmore"], coords: { lat: 51.0884, lng: -115.3479 } },
  { keywords: ["calgary"], coords: { lat: 51.0447, lng: -114.0719 } },
  {
    keywords: ["edmonton", "alberta"],
    coords: { lat: 53.5461, lng: -113.4938 },
  },
  {
    keywords: ["halifax", "mahone bay", "nova scotia"],
    coords: { lat: 44.6488, lng: -63.5752 },
  },
  {
    keywords: ["winnipeg", "manitoba"],
    coords: { lat: 49.8951, lng: -97.1384 },
  },
  { keywords: ["canada"], coords: { lat: 56.1304, lng: -106.3468 } },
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

export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const r = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return 2 * r * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function inferKnownLocationLabel(
  lat: number,
  lng: number
): string | null {
  if (!hasValidCoordinates(lat, lng)) return null;
  let bestKeyword: string | null = null;
  let bestDist = Infinity;
  for (const entry of KNOWN_LOCATION_COORDINATES) {
    const dist = calculateDistanceKm(
      lat,
      lng,
      entry.coords.lat,
      entry.coords.lng
    );
    if (dist < 35 && dist < bestDist) {
      bestDist = dist;
      bestKeyword = entry.keywords[0] || null;
    }
  }
  return bestKeyword;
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

export type CurrencyCode = "USD" | "CAD" | "GBP" | "EUR";

export function inferListingCurrency(formattedPrice?: string): CurrencyCode {
  const s = (formattedPrice || "").trim();
  if (s.startsWith("£")) return "GBP";
  if (s.startsWith("€")) return "EUR";
  if (s.startsWith("US$")) return "USD";
  if (s.startsWith("CA$")) return "CAD";
  return "CAD";
}

export function resolveListingCurrency(
  property?: Pick<Property, "currency" | "formattedPrice">
): CurrencyCode {
  if (
    property?.currency === "USD" ||
    property?.currency === "CAD" ||
    property?.currency === "GBP" ||
    property?.currency === "EUR"
  ) {
    return property.currency;
  }
  return inferListingCurrency(property?.formattedPrice);
}

export function stripCaCurrencyPrefix(value?: string): string {
  if (!value) return "";
  return value.trim().replace(/^CA\s*\$/i, "$");
}

export function getCurrencySymbol(currency: CurrencyCode): string {
  switch (currency) {
    case "GBP":
      return "£";
    case "CAD":
      return "$";
    case "EUR":
      return "€";
    default:
      return "$";
  }
}

export function formatMoneyAmount(
  amount: number,
  currency: CurrencyCode = "CAD"
): string {
  if (!Number.isFinite(amount)) return `${getCurrencySymbol(currency)}0`;
  const rounded = Math.round(amount);
  const symbol = getCurrencySymbol(currency);
  return `${symbol}${rounded.toLocaleString("en-CA")}`;
}

export function formatShortPrice(
  price: number,
  purpose: "buy" | "rent",
  formattedPrice?: string,
  explicitCurrency?: CurrencyCode
): string {
  const currency = explicitCurrency ?? inferListingCurrency(formattedPrice);
  const symbol = getCurrencySymbol(currency);
  if (!Number.isFinite(price) || price <= 0) return `${symbol}0`;
  const suffix = purpose === "rent" ? "/mo" : "";
  if (price >= 1_000_000) {
    const val = price / 1_000_000;
    return `${symbol}${val >= 10 ? val.toFixed(1).replace(/\.0$/, "") : val.toFixed(2).replace(/\.?0+$/, "")}M${suffix}`;
  }
  if (price >= 1_000) {
    return `${symbol}${Math.round(price / 1_000)}K${suffix}`;
  }
  return `${symbol}${price.toLocaleString("en-US")}${suffix}`;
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

export function classifyOsmTags(
  tags?: Record<string, string>
): NearbyPoiCategory | null {
  if (!tags) return null;
  if (
    tags.leisure === "park" ||
    tags.leisure === "garden" ||
    tags.leisure === "nature_reserve" ||
    tags.natural === "beach"
  ) {
    return "Parks";
  }
  if (
    tags.amenity === "restaurant" ||
    tags.amenity === "cafe" ||
    tags.amenity === "bistro"
  ) {
    return "Dining";
  }
  if (
    tags.railway === "station" ||
    tags.railway === "subway_entrance" ||
    tags.railway === "tram_stop" ||
    tags.railway === "halt" ||
    tags.amenity === "bus_station" ||
    tags.amenity === "ferry_terminal" ||
    tags.aeroway === "aerodrome" ||
    tags.public_transport === "station"
  ) {
    return "Transit";
  }
  if (
    tags.amenity === "school" ||
    tags.amenity === "college" ||
    tags.amenity === "university" ||
    tags.amenity === "kindergarten"
  ) {
    return "Schools";
  }
  if (
    tags.shop === "mall" ||
    tags.shop === "supermarket" ||
    tags.shop === "department_store" ||
    tags.shop === "bakery"
  ) {
    return "Shopping";
  }
  if (
    tags.amenity === "hospital" ||
    tags.amenity === "clinic" ||
    tags.amenity === "pharmacy" ||
    tags.amenity === "doctors"
  ) {
    return "Healthcare";
  }
  return null;
}

const GENERIC_POI_NAMES = new Set([
  "park",
  "garden",
  "restaurant",
  "cafe",
  "coffee",
  "school",
  "college",
  "hospital",
  "clinic",
  "pharmacy",
  "mall",
  "supermarket",
  "station",
  "bus stop",
  "bus station",
  "subway",
  "toilets",
  "parking",
  "atm",
  "fuel",
]);

export function isGenericPoiName(name: string): boolean {
  const normalized = name.trim().toLowerCase();
  if (!normalized || normalized.length < 2) return true;
  const withoutTrailingIndex = normalized.replace(/\s+#?\d+$/, "").trim();
  return (
    GENERIC_POI_NAMES.has(normalized) ||
    GENERIC_POI_NAMES.has(withoutTrailingIndex)
  );
}

export function formatPoiTravelEstimate(distanceKm: number): {
  distance: string;
  travelTime: string;
} {
  const roundedKm = Math.max(0.1, Number(distanceKm.toFixed(1)));
  const distance = `${roundedKm} km`;
  if (roundedKm <= 0.8) {
    const walkMins = Math.max(2, Math.round(roundedKm * 12));
    return { distance, travelTime: `${walkMins} min walk` };
  }
  const driveMins = Math.max(3, Math.round(roundedKm * 2.5));
  return { distance, travelTime: `${driveMins} min drive` };
}

export interface PoiCandidate extends NearbyPoi {
  distKm: number;
}

export function selectBalancedNearbyPois(
  candidates: PoiCandidate[],
  limit = 6
): NearbyPoi[] {
  const sorted = [...candidates].sort((a, b) => a.distKm - b.distKm);
  const selected: NearbyPoi[] = [];
  const usedCategories = new Set<NearbyPoiCategory>();
  const usedNames = new Set<string>();

  // First pass: pick closest item per category for balanced highlights
  for (const item of sorted) {
    if (selected.length >= limit) break;
    if (usedCategories.has(item.category)) continue;
    usedCategories.add(item.category);
    usedNames.add(item.name.toLowerCase());
    selected.push({
      name: item.name,
      category: item.category,
      distance: item.distance,
      travelTime: item.travelTime,
    });
  }

  // Second pass: fill remaining slots with closest remaining POIs
  for (const item of sorted) {
    if (selected.length >= limit) break;
    if (usedNames.has(item.name.toLowerCase())) continue;
    usedNames.add(item.name.toLowerCase());
    selected.push({
      name: item.name,
      category: item.category,
      distance: item.distance,
      travelTime: item.travelTime,
    });
  }

  return selected;
}

/**
 * Fetches real nearby points of interest around exact map coordinates.
 * In browser sessions, routes through /api/nearby-pois so multi-provider
 * lookups run server-side with compliant headers and caching.
 */
export async function fetchNearbyPoisByCoordinates(
  lat: number,
  lng: number,
  options: { signal?: AbortSignal; limit?: number } = {}
): Promise<NearbyPoi[]> {
  if (!hasValidCoordinates(lat, lng)) return [];
  const limit = options.limit ?? 6;

  if (typeof window !== "undefined") {
    try {
      const apiRes = await fetch(
        `/api/nearby-pois?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}&limit=${limit}`,
        { signal: options.signal }
      );
      if (apiRes.ok) {
        const apiJson = (await apiRes.json()) as { pois?: NearbyPoi[] };
        if (Array.isArray(apiJson.pois) && apiJson.pois.length > 0) {
          return apiJson.pois.slice(0, limit);
        }
      }
    } catch {
      if (options.signal?.aborted) return [];
    }
  }

  const query = `[out:json][timeout:5];
(
  nwr["leisure"~"^(park|garden|nature_reserve)$"]["name"](around:3000,${lat},${lng});
  nwr["amenity"~"^(restaurant|cafe|school|college|university|hospital|clinic|pharmacy|bus_station|ferry_terminal)$"]["name"](around:3000,${lat},${lng});
  nwr["railway"~"^(station|subway_entrance|tram_stop)$"]["name"](around:3000,${lat},${lng});
  nwr["shop"~"^(mall|supermarket|department_store)$"]["name"](around:3000,${lat},${lng});
);
out center 40;`;

  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => timeoutController.abort(), 5500);
  const onExternalAbort = () => timeoutController.abort();
  options.signal?.addEventListener("abort", onExternalAbort, { once: true });

  try {
    const res = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
        Accept: "application/json",
      },
      body: `data=${encodeURIComponent(query)}`,
      signal: timeoutController.signal,
    });

    if (!res.ok) return [];

    const payload = (await res.json()) as {
      elements?: Array<{
        lat?: number;
        lon?: number;
        center?: { lat?: number; lon?: number };
        tags?: Record<string, string>;
      }>;
    };

    const candidates: PoiCandidate[] = [];
    const seenNames = new Set<string>();

    for (const el of payload.elements || []) {
      const name = (el.tags?.["name:en"] || el.tags?.name || "").trim();
      if (!name || isGenericPoiName(name)) continue;
      const normalized = name.toLowerCase();
      if (seenNames.has(normalized)) continue;

      const category = classifyOsmTags(el.tags);
      if (!category) continue;

      const elLat = el.lat ?? el.center?.lat;
      const elLng = el.lon ?? el.center?.lon;
      if (typeof elLat !== "number" || typeof elLng !== "number") continue;

      seenNames.add(normalized);
      const distKm = calculateDistanceKm(lat, lng, elLat, elLng);
      const { distance, travelTime } = formatPoiTravelEstimate(distKm);

      candidates.push({
        name: name.slice(0, 120),
        category,
        distance: distance.slice(0, 40),
        travelTime: travelTime.slice(0, 40),
        distKm,
      });
    }

    return selectBalancedNearbyPois(candidates, limit);
  } catch {
    return [];
  } finally {
    clearTimeout(timeoutId);
    options.signal?.removeEventListener("abort", onExternalAbort);
  }
}

export function pointInPolygon(
  point: Coordinates,
  polygon: Coordinates[]
): boolean {
  if (polygon.length < 3) return false;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].lat;
    const yi = polygon[i].lng;
    const xj = polygon[j].lat;
    const yj = polygon[j].lng;

    const intersect =
      yi > point.lng !== yj > point.lng &&
      point.lat < ((xj - xi) * (point.lng - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export interface PropertyMapCluster {
  id: string;
  center: Coordinates;
  properties: Property[];
  minPriceLabel: string;
}

export function clusterPropertiesForZoom(
  properties: Property[],
  zoom: number
): PropertyMapCluster[] {
  // Cluster only at distant zoom levels (country / multi-state view)
  if (zoom > 6 || properties.length <= 1) {
    return properties.map((prop) => ({
      id: prop.id,
      center: resolvePropertyCoordinates(prop),
      properties: [prop],
      minPriceLabel: formatShortPrice(
        prop.price,
        prop.purpose,
        prop.formattedPrice,
        prop.currency
      ),
    }));
  }

  const thresholdKm = zoom <= 3 ? 280 : zoom <= 4 ? 140 : zoom <= 5 ? 70 : 35;
  const assigned = new Set<string>();
  const clusters: PropertyMapCluster[] = [];

  for (const prop of properties) {
    if (assigned.has(prop.id)) continue;
    const coords = resolvePropertyCoordinates(prop);
    const group: Property[] = [prop];
    assigned.add(prop.id);

    for (const candidate of properties) {
      if (assigned.has(candidate.id)) continue;
      const candCoords = resolvePropertyCoordinates(candidate);
      if (
        calculateDistanceKm(
          coords.lat,
          coords.lng,
          candCoords.lat,
          candCoords.lng
        ) <= thresholdKm
      ) {
        group.push(candidate);
        assigned.add(candidate.id);
      }
    }

    const avgLat =
      group.reduce((sum, p) => sum + resolvePropertyCoordinates(p).lat, 0) /
      group.length;
    const avgLng =
      group.reduce((sum, p) => sum + resolvePropertyCoordinates(p).lng, 0) /
      group.length;
    const cheapest = [...group].sort((a, b) => a.price - b.price)[0];

    clusters.push({
      id:
        group.length === 1
          ? prop.id
          : `cluster-${group.map((g) => g.id).join("-")}`,
      center: { lat: avgLat, lng: avgLng },
      properties: group,
      minPriceLabel: formatShortPrice(
        cheapest.price,
        cheapest.purpose,
        cheapest.formattedPrice,
        cheapest.currency
      ),
    });
  }

  return clusters;
}
