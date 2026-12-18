import { hasValidCoordinates } from "@/lib/geo";
import type { Property } from "@/types";

export interface DuplicateMatch {
  property: Property;
  score: number;
  reasons: string[];
}

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length >= 2)
  );
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const item of a) {
    if (b.has(item)) intersection++;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function normalizeImageKey(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("data:")) return trimmed.slice(0, 128);
  try {
    const parsed = new URL(trimmed);
    return `${parsed.hostname}${parsed.pathname}`.toLowerCase();
  } catch {
    return trimmed.toLowerCase();
  }
}

/**
 * Detects potential duplicate listings by comparing title, address/location,
 * map coordinates, and shared gallery image URLs.
 */
export function findPotentialDuplicates(
  candidate: Partial<Property>,
  existing: Property[],
  excludeId?: string
): DuplicateMatch[] {
  const candTitle = (candidate.title || "").trim().toLowerCase();
  const candLocation = (candidate.location || "").trim().toLowerCase();
  const candTitleTokens = tokenize(candTitle);
  const candLocationTokens = tokenize(candLocation);

  const candImages = new Set(
    [candidate.image, ...(candidate.images || [])]
      .filter((img): img is string => Boolean(img && img.trim()))
      .map(normalizeImageKey)
      .filter(Boolean)
  );

  const hasCandCoords = hasValidCoordinates(
    candidate.latitude,
    candidate.longitude
  );

  const matches: DuplicateMatch[] = [];

  for (const prop of existing) {
    if (excludeId && prop.id === excludeId) continue;

    let score = 0;
    const reasons: string[] = [];

    const propTitle = prop.title.trim().toLowerCase();
    const propLocation = prop.location.trim().toLowerCase();

    // 1. Title similarity
    if (candTitle.length >= 3) {
      const titleSim = jaccardSimilarity(candTitleTokens, tokenize(propTitle));
      if (candTitle === propTitle) {
        score += 60;
        reasons.push("Exact matching title");
      } else if (titleSim >= 0.65) {
        score += 40;
        reasons.push("Very similar listing title");
      }
    }

    // 2. Address / location similarity
    if (candLocation.length >= 3) {
      const locSim = jaccardSimilarity(
        candLocationTokens,
        tokenize(propLocation)
      );
      if (
        candLocation === propLocation &&
        (score > 0 || candTitle.length >= 3)
      ) {
        score += 30;
        reasons.push("Same address / city");
      } else if (locSim >= 0.75 && score > 0) {
        score += 20;
        reasons.push("Similar address");
      }
    }

    // 3. Coordinate proximity (within 150 meters)
    if (
      hasCandCoords &&
      hasValidCoordinates(prop.latitude, prop.longitude) &&
      (candTitle.length >= 3 || candLocation.length >= 3)
    ) {
      const meters = haversineMeters(
        Number(candidate.latitude),
        Number(candidate.longitude),
        Number(prop.latitude),
        Number(prop.longitude)
      );
      if (meters <= 150) {
        score += 35;
        reasons.push("Pin is within 150m of existing listing");
      }
    }

    // 4. Shared gallery images
    if (candImages.size > 0) {
      const propImages = [prop.image, ...(prop.images || [])]
        .filter((img): img is string => Boolean(img && img.trim()))
        .map(normalizeImageKey);

      const sharedCount = propImages.filter((img) =>
        candImages.has(img)
      ).length;
      if (sharedCount > 0) {
        score += Math.min(55, sharedCount * 35);
        reasons.push(
          sharedCount === 1
            ? "Uses the same photo"
            : `Shares ${sharedCount} gallery photos`
        );
      }
    }

    if (score >= 50) {
      matches.push({ property: prop, score, reasons });
    }
  }

  return matches.sort((a, b) => b.score - a.score).slice(0, 5);
}
