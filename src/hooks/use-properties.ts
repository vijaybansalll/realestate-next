"use client";

import { useEffect, useState } from "react";
import { ALL_PROPERTIES } from "@/data/properties";
import {
  fetchProperties,
  getInitialProperties,
  subscribeToProperties,
} from "@/lib/supabase";
import type { Property } from "@/types";

export interface UsePropertiesOptions {
  /** Optional pre-supplied properties (skips client fetching/subscription when set). */
  externalProperties?: Property[];
  /** Disable loading until needed (e.g., when a tray or drawer is empty). */
  enabled?: boolean;
  /** Re-fetch live data when the browser window regains focus. */
  refreshOnFocus?: boolean;
}

function arePropertyListsEquivalent(a: Property[], b: Property[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const p1 = a[i];
    const p2 = b[i];
    if (
      p1.id !== p2.id ||
      p1.updatedAt !== p2.updatedAt ||
      p1.price !== p2.price ||
      p1.title !== p2.title ||
      p1.location !== p2.location ||
      p1.purpose !== p2.purpose ||
      p1.image !== p2.image ||
      p1.latitude !== p2.latitude ||
      p1.longitude !== p2.longitude ||
      p1.featured !== p2.featured
    ) {
      return false;
    }
  }
  return true;
}

/**
 * Loads, caches, and subscribes to the active properties catalog with identical
 * SSR/client initial output so hydration never mismatches.
 */
export function useProperties({
  externalProperties,
  enabled = true,
  refreshOnFocus = false,
}: UsePropertiesOptions = {}) {
  const [internalProperties, setInternalProperties] =
    useState<Property[]>(ALL_PROPERTIES);
  const [isLoaded, setIsLoaded] = useState(Boolean(externalProperties));

  useEffect(() => {
    if (externalProperties || !enabled) return;

    let isMounted = true;
    let resolvedNetwork = false;

    const commitList = (nextList: Property[]) => {
      setInternalProperties((prev) =>
        arePropertyListsEquivalent(prev, nextList) ? prev : nextList
      );
    };

    Promise.resolve().then(() => {
      if (!isMounted || resolvedNetwork) return;
      const cached = getInitialProperties();
      if (cached.length > 0) {
        commitList(cached);
      }
    });

    const syncFromRemote = () => {
      fetchProperties()
        .then((res) => {
          resolvedNetwork = true;
          if (!isMounted) return;
          if (Array.isArray(res.data)) {
            commitList(res.data);
          }
          setIsLoaded(true);
        })
        .catch(() => {
          if (isMounted) setIsLoaded(true);
        });
    };

    syncFromRemote();

    const unsubscribe = subscribeToProperties((updatedList) => {
      resolvedNetwork = true;
      if (isMounted) {
        commitList(updatedList);
        setIsLoaded(true);
      }
    });

    if (refreshOnFocus) {
      window.addEventListener("focus", syncFromRemote);
    }

    return () => {
      isMounted = false;
      unsubscribe();
      if (refreshOnFocus) {
        window.removeEventListener("focus", syncFromRemote);
      }
    };
  }, [externalProperties, enabled, refreshOnFocus]);

  return {
    properties: externalProperties ?? internalProperties,
    isLoaded: externalProperties ? true : isLoaded,
  };
}

/** Resolve ordered property records by ID in O(n + m) time. */
export function selectPropertiesByIds(
  ids: string[],
  properties: Property[]
): Property[] {
  if (ids.length === 0 || properties.length === 0) return [];
  const byId = new Map<string, Property>();
  for (const property of properties) {
    byId.set(property.id, property);
  }
  const resolved: Property[] = [];
  for (const id of ids) {
    const match = byId.get(id);
    if (match) resolved.push(match);
  }
  return resolved;
}
