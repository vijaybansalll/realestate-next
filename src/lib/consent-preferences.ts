"use client";

import { useCallback, useEffect, useState } from "react";
import type { ConsentPreferences } from "@/types";

const CONSENT_STORAGE_KEY = "realestate_consent_preferences_v1";

export const DEFAULT_CONSENT_PREFERENCES: ConsentPreferences = {
  essential: true,
  personalization: true,
  analytics: false,
  marketingAlerts: false,
  updatedAt: "",
};

export function readStoredConsentPreferences(): {
  hasResponded: boolean;
  preferences: ConsentPreferences;
} {
  if (typeof window === "undefined") {
    return {
      hasResponded: true,
      preferences: DEFAULT_CONSENT_PREFERENCES,
    };
  }

  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) {
      return {
        hasResponded: false,
        preferences: DEFAULT_CONSENT_PREFERENCES,
      };
    }
    const parsed = JSON.parse(raw) as Partial<ConsentPreferences>;
    return {
      hasResponded: true,
      preferences: {
        essential: true,
        personalization:
          typeof parsed.personalization === "boolean"
            ? parsed.personalization
            : true,
        analytics: Boolean(parsed.analytics),
        marketingAlerts: Boolean(parsed.marketingAlerts),
        updatedAt:
          typeof parsed.updatedAt === "string" ? parsed.updatedAt : "",
      },
    };
  } catch {
    return {
      hasResponded: false,
      preferences: DEFAULT_CONSENT_PREFERENCES,
    };
  }
}

export function saveConsentPreferences(
  partial: Partial<Omit<ConsentPreferences, "essential" | "updatedAt">>
): ConsentPreferences {
  const current = readStoredConsentPreferences().preferences;
  const next: ConsentPreferences = {
    essential: true,
    personalization: partial.personalization ?? current.personalization,
    analytics: partial.analytics ?? current.analytics,
    marketingAlerts: partial.marketingAlerts ?? current.marketingAlerts,
    updatedAt: new Date().toISOString(),
  };

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(
        new CustomEvent("consent-preferences-updated", { detail: next })
      );
    } catch {
      // Ignore storage quota errors
    }
  }

  return next;
}

export function useConsentPreferences() {
  const [hasResponded, setHasResponded] = useState(true);
  const [preferences, setPreferences] = useState<ConsentPreferences>(
    DEFAULT_CONSENT_PREFERENCES
  );

  useEffect(() => {
    const sync = () => {
      const state = readStoredConsentPreferences();
      setHasResponded(state.hasResponded);
      setPreferences(state.preferences);
    };

    Promise.resolve().then(sync);
    window.addEventListener("consent-preferences-updated", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("consent-preferences-updated", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const updatePreferences = useCallback(
    (partial: Partial<Omit<ConsentPreferences, "essential" | "updatedAt">>) => {
      const saved = saveConsentPreferences(partial);
      setPreferences(saved);
      setHasResponded(true);
      return saved;
    },
    []
  );

  const acceptAll = useCallback(() => {
    return updatePreferences({
      personalization: true,
      analytics: true,
      marketingAlerts: true,
    });
  }, [updatePreferences]);

  const acceptEssentialOnly = useCallback(() => {
    return updatePreferences({
      personalization: false,
      analytics: false,
      marketingAlerts: false,
    });
  }, [updatePreferences]);

  return {
    hasResponded,
    preferences,
    updatePreferences,
    acceptAll,
    acceptEssentialOnly,
  };
}
