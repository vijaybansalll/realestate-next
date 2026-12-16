"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  Property,
  SavedHomeMeta,
  SavedSearch,
  VisitorInquiryReceipt,
} from "@/types";
import { readStoredConsentPreferences } from "@/lib/consent-preferences";
import { buildSearchSnapshot } from "@/lib/saved-searches";

const SAVED_KEY = "realestate_saved_ids";
const RECENT_KEY = "realestate_recently_viewed";
const SAVED_SEARCHES_KEY = "realestate_saved_searches";
const SAVED_HOME_META_KEY = "realestate_saved_home_meta";
const VISITOR_INQUIRIES_KEY = "realestate_visitor_inquiries";
const LAST_VISIT_KEY = "realestate_last_visit_at";
const CURRENT_SESSION_VISIT_KEY = "realestate_session_prev_visit";

export const MAX_RECENT_ITEMS = 6;

export interface VisitorPreferencesSnapshot {
  savedIds: string[];
  recentIds: string[];
  savedSearches: SavedSearch[];
  savedHomeMeta: Record<string, SavedHomeMeta>;
  inquiries: VisitorInquiryReceipt[];
  previousVisitAt: string | null;
}

function readJson<T>(storage: Storage | undefined, key: string, fallback: T): T {
  if (!storage) return fallback;
  try {
    const raw = storage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(storage: Storage | undefined, key: string, value: unknown) {
  if (!storage) return;
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function readIdList(storage: Storage | undefined, key: string): string[] {
  const parsed = readJson<unknown>(storage, key, []);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((item): item is string => typeof item === "string");
}

function resolvePreviousVisitTimestamp(): string | null {
  if (typeof window === "undefined") return null;
  const sessionCached = window.sessionStorage.getItem(CURRENT_SESSION_VISIT_KEY);
  if (sessionCached) return sessionCached;

  const stored = window.localStorage.getItem(LAST_VISIT_KEY);
  const nowIso = new Date().toISOString();
  const prevValue = stored || "2026-11-01T00:00:00Z";
  window.sessionStorage.setItem(CURRENT_SESSION_VISIT_KEY, prevValue);
  window.localStorage.setItem(LAST_VISIT_KEY, nowIso);
  return prevValue;
}

export function getVisitorSnapshot(): VisitorPreferencesSnapshot {
  if (typeof window === "undefined") {
    return {
      savedIds: [],
      recentIds: [],
      savedSearches: [],
      savedHomeMeta: {},
      inquiries: [],
      previousVisitAt: null,
    };
  }
  const rawSearches = readJson<unknown>(
    window.localStorage,
    SAVED_SEARCHES_KEY,
    []
  );
  const rawMeta = readJson<unknown>(
    window.localStorage,
    SAVED_HOME_META_KEY,
    {}
  );
  const rawInquiries = readJson<unknown>(
    window.localStorage,
    VISITOR_INQUIRIES_KEY,
    []
  );

  return {
    savedIds: readIdList(window.localStorage, SAVED_KEY),
    recentIds: readIdList(window.sessionStorage, RECENT_KEY),
    savedSearches: Array.isArray(rawSearches)
      ? (rawSearches as SavedSearch[]).filter(
          (item) => item && typeof item.id === "string"
        )
      : [],
    savedHomeMeta:
      rawMeta && typeof rawMeta === "object"
        ? (rawMeta as Record<string, SavedHomeMeta>)
        : {},
    inquiries: Array.isArray(rawInquiries)
      ? (rawInquiries as VisitorInquiryReceipt[])
      : [],
    previousVisitAt: resolvePreviousVisitTimestamp(),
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
  writeJson(window.localStorage, SAVED_KEY, next);
  emitPreferencesChanged();
  return { saved: !exists, savedIds: next };
}

export function clearSavedPropertyIds(): void {
  if (typeof window === "undefined") return;
  writeJson(window.localStorage, SAVED_KEY, []);
  emitPreferencesChanged();
}

export function saveHomeNoteAndLabels(
  propertyId: string,
  meta: { note: string; labels: string[] }
): void {
  if (typeof window === "undefined") return;
  const current = readJson<Record<string, SavedHomeMeta>>(
    window.localStorage,
    SAVED_HOME_META_KEY,
    {}
  );
  const cleanLabels = Array.from(
    new Set(meta.labels.map((l) => l.trim()).filter(Boolean))
  ).slice(0, 8);
  const cleanNote = meta.note.trim().slice(0, 400);

  const next = {
    ...current,
    [propertyId]: {
      note: cleanNote,
      labels: cleanLabels,
      updatedAt: new Date().toISOString(),
    },
  };
  writeJson(window.localStorage, SAVED_HOME_META_KEY, next);
  emitPreferencesChanged();
}

export function recordVisitorInquiryReceipt(
  receipt: VisitorInquiryReceipt
): void {
  if (typeof window === "undefined") return;
  const current = readJson<VisitorInquiryReceipt[]>(
    window.localStorage,
    VISITOR_INQUIRIES_KEY,
    []
  );
  const next = [receipt, ...current.filter((i) => i.id !== receipt.id)].slice(
    0,
    25
  );
  writeJson(window.localStorage, VISITOR_INQUIRIES_KEY, next);
  emitPreferencesChanged();
}

export function updateVisitorInquiryStatus(
  id: string,
  status: VisitorInquiryReceipt["status"]
): void {
  if (typeof window === "undefined") return;
  const current = readJson<VisitorInquiryReceipt[]>(
    window.localStorage,
    VISITOR_INQUIRIES_KEY,
    []
  );
  const next = current.map((item) =>
    item.id === id ? { ...item, status } : item
  );
  writeJson(window.localStorage, VISITOR_INQUIRIES_KEY, next);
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
  writeJson(window.sessionStorage, RECENT_KEY, next);
  emitPreferencesChanged();
  return next;
}

export function saveNamedSearch(
  input: Omit<
    SavedSearch,
    "id" | "createdAt" | "lastCheckedAt" | "snapshot"
  >,
  properties: Property[] = []
): SavedSearch {
  const now = new Date().toISOString();
  const entry: SavedSearch = {
    ...input,
    id: `search-${crypto.randomUUID()}`,
    createdAt: now,
    lastCheckedAt: now,
    snapshot: buildSearchSnapshot(properties, input),
  };

  if (typeof window !== "undefined") {
    const current = readJson<SavedSearch[]>(
      window.localStorage,
      SAVED_SEARCHES_KEY,
      []
    );
    const next = [entry, ...current].slice(0, 20);
    writeJson(window.localStorage, SAVED_SEARCHES_KEY, next);
    emitPreferencesChanged();
  }
  return entry;
}

export function updateSavedSearchFrequency(
  id: string,
  frequency: SavedSearch["frequency"]
): void {
  if (typeof window === "undefined") return;
  const current = readJson<SavedSearch[]>(
    window.localStorage,
    SAVED_SEARCHES_KEY,
    []
  );
  const next = current.map((s) => (s.id === id ? { ...s, frequency } : s));
  writeJson(window.localStorage, SAVED_SEARCHES_KEY, next);
  emitPreferencesChanged();
}

export function markSavedSearchChecked(
  id: string,
  properties: Property[]
): void {
  if (typeof window === "undefined") return;
  const now = new Date().toISOString();
  const current = readJson<SavedSearch[]>(
    window.localStorage,
    SAVED_SEARCHES_KEY,
    []
  );
  const next = current.map((s) =>
    s.id === id
      ? {
          ...s,
          lastCheckedAt: now,
          snapshot: buildSearchSnapshot(properties, s),
        }
      : s
  );
  writeJson(window.localStorage, SAVED_SEARCHES_KEY, next);
  emitPreferencesChanged();
}

export function deleteSavedSearch(id: string): void {
  if (typeof window === "undefined") return;
  const current = readJson<SavedSearch[]>(
    window.localStorage,
    SAVED_SEARCHES_KEY,
    []
  );
  const next = current.filter((s) => s.id !== id);
  writeJson(window.localStorage, SAVED_SEARCHES_KEY, next);
  emitPreferencesChanged();
}

export function useVisitorPreferences() {
  const [snapshot, setSnapshot] = useState<VisitorPreferencesSnapshot>({
    savedIds: [],
    recentIds: [],
    savedSearches: [],
    savedHomeMeta: {},
    inquiries: [],
    previousVisitAt: null,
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

  const updateSavedHomeMeta = useCallback(
    (propertyId: string, meta: { note: string; labels: string[] }) => {
      saveHomeNoteAndLabels(propertyId, meta);
    },
    []
  );

  const addInquiryReceipt = useCallback((receipt: VisitorInquiryReceipt) => {
    recordVisitorInquiryReceipt(receipt);
  }, []);

  const markInquiryCancelled = useCallback((id: string) => {
    updateVisitorInquiryStatus(id, "cancelled");
  }, []);

  const recordViewed = useCallback((id: string) => {
    return recordRecentlyViewedId(id);
  }, []);

  const addSavedSearch = useCallback(
    (
      input: Omit<
        SavedSearch,
        "id" | "createdAt" | "lastCheckedAt" | "snapshot"
      >,
      properties: Property[] = []
    ) => saveNamedSearch(input, properties),
    []
  );

  const setSavedSearchFrequency = useCallback(
    (id: string, frequency: SavedSearch["frequency"]) => {
      updateSavedSearchFrequency(id, frequency);
    },
    []
  );

  const checkSavedSearch = useCallback(
    (id: string, properties: Property[]) => {
      markSavedSearchChecked(id, properties);
    },
    []
  );

  const removeSavedSearch = useCallback((id: string) => {
    deleteSavedSearch(id);
  }, []);

  return {
    ...snapshot,
    toggleSaved,
    clearSaved,
    updateSavedHomeMeta,
    addInquiryReceipt,
    markInquiryCancelled,
    recordViewed,
    addSavedSearch,
    setSavedSearchFrequency,
    checkSavedSearch,
    removeSavedSearch,
  };
}
