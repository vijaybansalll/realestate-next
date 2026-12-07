import type { NearbyPoi, NearbyPoiCategory } from "@/types";
import {
  calculateDistanceKm,
  classifyOsmTags,
  formatPoiTravelEstimate,
  hasValidCoordinates,
  isGenericPoiName,
  selectBalancedNearbyPois,
  type PoiCandidate,
} from "@/lib/geo";

const POI_SERVER_USER_AGENT =
  "RealEstateNextPortfolio/1.0 (https://estate-portfolio.local)";

const PHOTON_POI_TAGS = [
  "leisure:park",
  "leisure:garden",
  "leisure:nature_reserve",
  "amenity:restaurant",
  "amenity:cafe",
  "amenity:school",
  "amenity:college",
  "amenity:university",
  "amenity:hospital",
  "amenity:clinic",
  "amenity:pharmacy",
  "amenity:bus_station",
  "amenity:ferry_terminal",
  "railway:station",
  "railway:subway_entrance",
  "railway:tram_stop",
  "shop:mall",
  "shop:supermarket",
  "shop:department_store",
];

const NOMINATIM_CATEGORY_QUERIES: Array<{
  category: NearbyPoiCategory;
  query: string;
}> = [
  { category: "Parks", query: "park" },
  { category: "Dining", query: "restaurant" },
  { category: "Transit", query: "station" },
  { category: "Schools", query: "school" },
  { category: "Shopping", query: "supermarket" },
  { category: "Healthcare", query: "hospital" },
];

interface CacheEntry {
  pois: NearbyPoi[];
  expiresAt: number;
}

const CACHE_TTL_MS = 10 * 60 * 1000;
const poiCache = new Map<string, CacheEntry>();

export function clearNearbyPoiCacheForTests() {
  poiCache.clear();
}

function getCacheKey(lat: number, lng: number): string {
  return `${lat.toFixed(3)},${lng.toFixed(3)}`;
}

function addCandidate(
  candidates: PoiCandidate[],
  seenNames: Set<string>,
  originLat: number,
  originLng: number,
  name: string,
  category: NearbyPoiCategory,
  itemLat: number,
  itemLng: number,
  maxDistanceKm = 12
) {
  const cleaned = name.trim();
  if (!cleaned || isGenericPoiName(cleaned)) return;
  const normalized = cleaned.toLowerCase();
  if (seenNames.has(normalized)) return;
  if (!hasValidCoordinates(itemLat, itemLng)) return;

  const distKm = calculateDistanceKm(originLat, originLng, itemLat, itemLng);
  if (!Number.isFinite(distKm) || distKm > maxDistanceKm) return;

  seenNames.add(normalized);
  const { distance, travelTime } = formatPoiTravelEstimate(distKm);
  candidates.push({
    name: cleaned.slice(0, 120),
    category,
    distance: distance.slice(0, 40),
    travelTime: travelTime.slice(0, 40),
    distKm,
  });
}

async function queryPhotonReversePois(
  lat: number,
  lng: number,
  candidates: PoiCandidate[],
  seenNames: Set<string>,
  signal?: AbortSignal
): Promise<void> {
  const tagParams = PHOTON_POI_TAGS.map(
    (tag) => `osm_tag=${encodeURIComponent(tag)}`
  ).join("&");
  const url = `https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}&radius=5&limit=50&${tagParams}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1800);
  const onAbort = () => controller.abort();
  signal?.addEventListener("abort", onAbort, { once: true });

  try {
    const res = await fetch(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": POI_SERVER_USER_AGENT,
      },
      signal: controller.signal,
    });
    if (!res.ok) return;

    const json = (await res.json()) as {
      features?: Array<{
        geometry?: { coordinates?: [number, number] };
        properties?: {
          name?: string;
          osm_key?: string;
          osm_value?: string;
        };
      }>;
    };

    for (const feature of json.features || []) {
      const props = feature.properties;
      const coords = feature.geometry?.coordinates;
      if (!props?.name || !props.osm_key || !props.osm_value || !coords) {
        continue;
      }
      const category = classifyOsmTags({ [props.osm_key]: props.osm_value });
      if (!category) continue;
      const [itemLng, itemLat] = coords;
      addCandidate(
        candidates,
        seenNames,
        lat,
        lng,
        props.name,
        category,
        itemLat,
        itemLng
      );
    }
  } catch {
    // Provider failed or timed out; caller proceeds to Nominatim fallback.
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
}

async function queryNominatimBoundedCategory(
  lat: number,
  lng: number,
  query: string,
  category: NearbyPoiCategory,
  radiusKm: number,
  candidates: PoiCandidate[],
  seenNames: Set<string>,
  signal?: AbortSignal
): Promise<void> {
  const dLat = radiusKm / 111;
  const cosLat = Math.max(0.2, Math.abs(Math.cos((lat * Math.PI) / 180)));
  const dLng = radiusKm / (111 * cosLat);
  const viewbox = `${(lng - dLng).toFixed(5)},${(lat + dLat).toFixed(5)},${(lng + dLng).toFixed(5)},${(lat - dLat).toFixed(5)}`;
  const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
    query
  )}&bounded=1&viewbox=${viewbox}&limit=8`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  const onAbort = () => controller.abort();
  signal?.addEventListener("abort", onAbort, { once: true });

  try {
    const res = await fetch(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": POI_SERVER_USER_AGENT,
      },
      signal: controller.signal,
    });
    if (!res.ok) return;

    const items = (await res.json()) as Array<{
      name?: string;
      display_name?: string;
      class?: string;
      type?: string;
      lat?: string;
      lon?: string;
    }>;

    for (const item of items) {
      const label =
        item.name?.trim() || item.display_name?.split(",")[0]?.trim() || "";
      if (
        category === "Parks" &&
        (/\bindustrial\b|\btech park\b|\bbusiness park\b|\boffice park\b/i.test(
          label
        ) ||
          (item.class === "landuse" && item.type === "industrial"))
      ) {
        continue;
      }
      const itemLat = Number(item.lat);
      const itemLng = Number(item.lon);
      addCandidate(
        candidates,
        seenNames,
        lat,
        lng,
        label,
        category,
        itemLat,
        itemLng,
        radiusKm * 1.6
      );
    }
  } catch {
    // Ignore transient category lookup timeout.
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
}

/**
 * Resolves real nearby points of interest around map coordinates using
 * server-side OpenStreetMap providers (Photon reverse multi-tag + Nominatim
 * bounded category fallback), cached per ~110m coordinate grid cell.
 */
export async function fetchLiveNearbyPoisServer(
  lat: number,
  lng: number,
  options: { signal?: AbortSignal; limit?: number; skipCache?: boolean } = {}
): Promise<NearbyPoi[]> {
  if (!hasValidCoordinates(lat, lng)) return [];
  const limit = Math.max(1, Math.min(12, options.limit ?? 6));
  const key = getCacheKey(lat, lng);

  if (!options.skipCache) {
    const cached = poiCache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.pois.slice(0, limit);
    }
  }

  const candidates: PoiCandidate[] = [];
  const seenNames = new Set<string>();

  await queryPhotonReversePois(lat, lng, candidates, seenNames, options.signal);

  const presentCategories = new Set(candidates.map((c) => c.category));
  const missingCategories = NOMINATIM_CATEGORY_QUERIES.filter(
    (entry) => !presentCategories.has(entry.category)
  );

  // Fill any missing categories politely via bounded Nominatim queries
  if (missingCategories.length > 0 && !options.signal?.aborted) {
    const searchRadiusKm = candidates.length === 0 ? 3.5 : 2.8;
    for (let i = 0; i < missingCategories.length; i++) {
      if (options.signal?.aborted) break;
      const entry = missingCategories[i];
      await queryNominatimBoundedCategory(
        lat,
        lng,
        entry.query,
        entry.category,
        searchRadiusKm,
        candidates,
        seenNames,
        options.signal
      );
      if (i < missingCategories.length - 1 && !options.signal?.aborted) {
        await new Promise((resolve) => setTimeout(resolve, 120));
      }
    }

    // If coastal or rural area returned very few items inside 3.5km, widen once to 8km
    if (candidates.length < 3 && !options.signal?.aborted) {
      for (let i = 0; i < Math.min(4, NOMINATIM_CATEGORY_QUERIES.length); i++) {
        if (options.signal?.aborted) break;
        const entry = NOMINATIM_CATEGORY_QUERIES[i];
        await queryNominatimBoundedCategory(
          lat,
          lng,
          entry.query,
          entry.category,
          8,
          candidates,
          seenNames,
          options.signal
        );
      }
    }
  }

  const result = selectBalancedNearbyPois(candidates, Math.max(limit, 6));

  if (result.length > 0) {
    if (poiCache.size >= 200) {
      const oldestKey = poiCache.keys().next().value;
      if (oldestKey) poiCache.delete(oldestKey);
    }
    poiCache.set(key, {
      pois: result,
      expiresAt: Date.now() + CACHE_TTL_MS,
    });
  }

  return result.slice(0, limit);
}
