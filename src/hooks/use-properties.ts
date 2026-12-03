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

    Promise.resolve().then(() => {
      if (!isMounted || resolvedNetwork) return;
      const cached = getInitialProperties();
      if (cached.length > 0) {
        setInternalProperties(cached);
      }
    });

    const syncFromRemote = () => {
      fetchProperties()
        .then((res) => {
          resolvedNetwork = true;
          if (!isMounted) return;
          if (Array.isArray(res.data)) {
            setInternalProperties(res.data);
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
        setInternalProperties(updatedList);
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
