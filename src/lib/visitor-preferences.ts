"use client";

import { useCallback, useEffect, useState } from "react";
import { readStoredConsentPreferences } from "@/lib/consent-preferences";

const SAVED_KEY = "realestate_saved_ids";
const RECENT_KEY = "realestate_recently_viewed";
export const MAX_RECENT_ITEMS = 6;

export interface VisitorPreferencesSnapshot {
  savedIds: string[];
  recentIds: string[];
}

function readIdList(storage: Storage | undefined, key: string): string[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === "string");
  } catch {
    return [];
  }
}

function writeIdList(
  storage: Storage | undefined,
  key: string,
  ids: string[]
) {
  if (!storage) return;
  try {
    storage.setItem(key, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors
  }
}

export function getVisitorSnapshot(): VisitorPreferencesSnapshot {
  if (typeof window === "undefined") {
    return { savedIds: [], recentIds: [] };
  }
  return {
    savedIds: readIdList(window.localStorage, SAVED_KEY),
    recentIds: readIdList(window.sessionStorage, RECENT_KEY),
  };
}

type PrefsListener = (snapshot: VisitorPreferencesSnapshot) => void;
const listeners = new Set<PrefsListener>();

function emitPreferencesChanged() {
  const snapshot = getVisitorSnapshot();
  listeners.forEach((fn) => {
    try {
      fn(snapshot);
    } catch {}
  });
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("visitor-preferences-updated", { detail: snapshot })
    );
  }
}

export function toggleSavedPropertyId(id: string): {
  saved: boolean;
  savedIds: string[];
} {
  if (typeof window === "undefined") return { saved: false, savedIds: [] };
  const current = readIdList(window.localStorage, SAVED_KEY);
  const exists = current.includes(id);
  const next = exists ? current.filter((x) => x !== id) : [id, ...current];
  writeIdList(window.localStorage, SAVED_KEY, next);
  emitPreferencesChanged();
  return { saved: !exists, savedIds: next };
}

export function clearSavedPropertyIds(): void {
  if (typeof window === "undefined") return;
  writeIdList(window.localStorage, SAVED_KEY, []);
  emitPreferencesChanged();
}

export function recordRecentlyViewedId(id: string): string[] {
  if (typeof window === "undefined" || !id) return [];
  const consent = readStoredConsentPreferences();
  if (!consent.preferences.personalization) {
    return readIdList(window.sessionStorage, RECENT_KEY);
  }
  const current = readIdList(window.sessionStorage, RECENT_KEY);
  const next = [id, ...current.filter((x) => x !== id)].slice(
    0,
    MAX_RECENT_ITEMS
  );
  writeIdList(window.sessionStorage, RECENT_KEY, next);
  emitPreferencesChanged();
  return next;
}

export function useVisitorPreferences() {
  const [snapshot, setSnapshot] = useState<VisitorPreferencesSnapshot>({
    savedIds: [],
    recentIds: [],
  });

  useEffect(() => {
    const sync = () => setSnapshot(getVisitorSnapshot());
    const initTimer = setTimeout(sync, 0);
    listeners.add(setSnapshot);
    window.addEventListener("storage", sync);
    return () => {
      clearTimeout(initTimer);
      listeners.delete(setSnapshot);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const toggleSaved = useCallback((id: string) => {
    return toggleSavedPropertyId(id);
  }, []);

  const clearSaved = useCallback(() => {
    clearSavedPropertyIds();
  }, []);

  const recordViewed = useCallback((id: string) => {
    return recordRecentlyViewedId(id);
  }, []);

  return {
    ...snapshot,
    toggleSaved,
    clearSaved,
    recordViewed,
  };
}
