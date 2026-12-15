"use client";

import { useEffect, useState } from "react";

export type LadderPhaseState = "idle" | "covering" | "revealing";

const activeChromeLocks = new Set<string>();
let currentLadderPhase: LadderPhaseState = "idle";
const phaseListeners = new Set<(phase: LadderPhaseState) => void>();
let ladderNavigationHandler: ((href: string) => boolean) | null = null;

export function registerLadderNavigationHandler(
  handler: ((href: string) => boolean) | null
) {
  ladderNavigationHandler = handler;
}

/**
 * Triggers a ladder-covered navigation when navigating across pages, or falls
 * back immediately to the caller's router navigation when unnecessary.
 */
export function triggerLadderNavigation(
  href: string,
  fallbackNavigate: () => void
) {
  if (ladderNavigationHandler && ladderNavigationHandler(href)) {
    return;
  }
  fallbackNavigate();
}

/**
 * Coordinates hiding fixed site chrome (header and floating controls) while
 * initial preloaders or route transition animations are active.
 */
export function setChromeHidden(lockKey: string, hidden: boolean) {
  if (typeof document === "undefined") return;

  if (hidden) {
    activeChromeLocks.add(lockKey);
  } else {
    activeChromeLocks.delete(lockKey);
  }

  if (activeChromeLocks.size > 0) {
    document.documentElement.dataset.hideHeader = "true";
  } else {
    delete document.documentElement.dataset.hideHeader;
  }
}

export function publishLadderPhase(phase: LadderPhaseState) {
  if (currentLadderPhase === phase) return;
  currentLadderPhase = phase;
  phaseListeners.forEach((listener) => {
    try {
      listener(phase);
    } catch {
      // Ignore subscriber errors
    }
  });
}

export function useLadderPhase(): LadderPhaseState {
  const [phase, setPhase] = useState<LadderPhaseState>(currentLadderPhase);

  useEffect(() => {
    phaseListeners.add(setPhase);
    return () => {
      phaseListeners.delete(setPhase);
    };
  }, []);

  return phase;
}
