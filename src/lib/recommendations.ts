import { extractRegionLabel } from "@/lib/geo";
import type { Property } from "@/types";

export interface PropertyRecommendation {
  property: Property;
  score: number;
  matchReasons: string[];
}

/**
 * Recommends similar properties scored by location, budget proximity,
 * architecture type, purpose, and shared features.
 */
export function getRecommendedProperties(
  target: Property,
  candidates: Property[],
  limit = 3
): PropertyRecommendation[] {
  const targetRegion = extractRegionLabel(target.location).toLowerCase();
  const targetCity = target.location.split(",")[0]?.trim().toLowerCase() || "";
  const targetFeatures = new Set(
    (target.features || []).map((f) => f.trim().toLowerCase())
  );

  const scored: PropertyRecommendation[] = [];

  for (const candidate of candidates) {
    if (candidate.id === target.id) continue;

    let score = 0;
    const matchReasons: string[] = [];

    if (candidate.purpose === target.purpose) {
      score += 25;
    }

    const candRegion = extractRegionLabel(candidate.location).toLowerCase();
    const candCity =
      candidate.location.split(",")[0]?.trim().toLowerCase() || "";

    if (targetCity && candCity === targetCity) {
      score += 45;
      matchReasons.push(`In ${candidate.location.split(",")[0]?.trim()}`);
    } else if (targetRegion && candRegion === targetRegion) {
      score += 30;
      matchReasons.push(
        `Same region (${extractRegionLabel(candidate.location)})`
      );
    }

    if (target.price > 0 && candidate.price > 0) {
      const ratioDiff =
        Math.abs(candidate.price - target.price) / Math.max(target.price, 1);
      if (ratioDiff <= 0.25) {
        score += 30;
        matchReasons.push("Similar budget");
      } else if (ratioDiff <= 0.45) {
        score += 18;
        matchReasons.push("Comparable price tier");
      }
    }

    if (candidate.type === target.type) {
      score += 15;
      matchReasons.push(`Matching ${candidate.type}`);
    }

    const sharedFeatures = (candidate.features || []).filter((f) =>
      targetFeatures.has(f.trim().toLowerCase())
    );
    if (sharedFeatures.length > 0) {
      score += Math.min(24, sharedFeatures.length * 8);
      matchReasons.push(
        sharedFeatures.length === 1
          ? `Has ${sharedFeatures[0]}`
          : `${sharedFeatures.length} shared features`
      );
    }

    if (Math.abs(candidate.bedrooms - target.bedrooms) <= 1) {
      score += 8;
    }

    if (matchReasons.length === 0) {
      matchReasons.push(
        candidate.purpose === "buy" ? "For Acquisition" : "Luxury Lease"
      );
    }

    scored.push({
      property: candidate,
      score,
      matchReasons: matchReasons.slice(0, 3),
    });
  }

  return scored.sort((a, b) => b.score - a.score).slice(0, limit);
}

/**
 * Returns properties ordered from newest creation/update timestamp first.
 */
export function getRecentProperties(
  properties: Property[],
  limit = 6
): Property[] {
  return [...properties]
    .sort((a, b) => {
      const ta = new Date(a.createdAt || a.updatedAt || 0).getTime() || 0;
      const tb = new Date(b.createdAt || b.updatedAt || 0).getTime() || 0;
      return tb - ta;
    })
    .slice(0, limit);
}
