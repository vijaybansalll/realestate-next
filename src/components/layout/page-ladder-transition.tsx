"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { registerLadderNavigationHandler } from "@/lib/transition-chrome";

const LADDER_RUNGS = 5;
const RUNG_STAGGER = 0.038;
const COVER_DURATION = 0.34;
const REVEAL_DURATION = 0.42;
const LADDER_EASE = [0.76, 0, 0.24, 1] as const;

const TOTAL_COVER_MS = Math.round(
  (COVER_DURATION + (LADDER_RUNGS - 1) * RUNG_STAGGER) * 1000
);
const TOTAL_REVEAL_MS = Math.round(
  (REVEAL_DURATION + (LADDER_RUNGS - 1) * RUNG_STAGGER) * 1000
);
const ROUTE_WAIT_FALLBACK_MS = 4000;

type LadderPhase = "idle" | "covering" | "waiting" | "revealing";

/**
 * Synchronized 5-column architectural ladder transition.
 *
 * Lifecycle (strictly locked, no render-time setState, no key-remount jitter):
 *   1. Click intercepts internal navigation -> prefetches immediately -> "covering"
 *   2. Once all 5 columns reach y: 0% -> calls router.push(href) -> "waiting"
 *      (curtain holds seamlessly closed while the new route loads)
 *   3. When usePathname() matches the destination -> scrolls to top behind the
 *      closed curtain -> waits 2 RAFs for paint -> "revealing"
 *   4. Once all 5 columns exit y: -100% -> "idle"
 */
export function PageLadderTransition() {
  const pathname = usePathname();
  const router = useRouter();
  const reducedMotion = Boolean(useReducedMotion());

  const [phase, setPhase] = useState<LadderPhase>("idle");

  const phaseRef = useRef<LadderPhase>("idle");
  const targetHrefRef = useRef<string | null>(null);
  const targetPathRef = useRef<string | null>(null);
  const hasPushedRef = useRef(false);
  const coverTimerRef = useRef<number | null>(null);
  const revealTimerRef = useRef<number | null>(null);
  const waitFallbackTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const currentPathnameRef = useRef(pathname);

  const setPhaseSync = useCallback((next: LadderPhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const clearAllTimers = useCallback(() => {
    if (coverTimerRef.current !== null) {
      window.clearTimeout(coverTimerRef.current);
      coverTimerRef.current = null;
    }
    if (revealTimerRef.current !== null) {
      window.clearTimeout(revealTimerRef.current);
      revealTimerRef.current = null;
    }
    if (waitFallbackTimerRef.current !== null) {
      window.clearTimeout(waitFallbackTimerRef.current);
      waitFallbackTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const startReveal = useCallback(() => {
    clearAllTimers();
    if (!window.location.hash) {
      window.scrollTo({
        top: 0,
        left: 0,
        behavior: "instant" as ScrollBehavior,
      });
    }

    // Wait 2 animation frames behind the closed curtain so the new page paints cleanly
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = window.requestAnimationFrame(() => {
        setPhaseSync("revealing");
        revealTimerRef.current = window.setTimeout(() => {
          targetHrefRef.current = null;
          targetPathRef.current = null;
          hasPushedRef.current = false;
          setPhaseSync("idle");
        }, TOTAL_REVEAL_MS + 40);
      });
    });
  }, [clearAllTimers, setPhaseSync]);

  const navigateWithLadder = useCallback(
    (href: string) => {
      if (reducedMotion) return false;

      let parsed: URL;
      try {
        parsed = new URL(href, window.location.href);
      } catch {
        return false;
      }

      if (
        parsed.origin !== window.location.origin ||
        parsed.pathname === window.location.pathname
      ) {
        return false;
      }

      const nextHref = parsed.pathname + parsed.search + parsed.hash;
      router.prefetch(nextHref);

      targetHrefRef.current = nextHref;
      targetPathRef.current = parsed.pathname;

      // Interruptible: if curtain is already covering or closed, update target and push immediately
      if (phaseRef.current === "waiting") {
        clearAllTimers();
        hasPushedRef.current = true;
        router.push(nextHref);
        waitFallbackTimerRef.current = window.setTimeout(() => {
          if (phaseRef.current === "waiting") startReveal();
        }, ROUTE_WAIT_FALLBACK_MS);
        return true;
      }

      if (phaseRef.current === "covering") {
        // Let the in-flight cover finish cleanly; the cover timer will push the latest targetHrefRef.
        return true;
      }

      if (phaseRef.current === "revealing") {
        // Curtain is already clearing — navigate directly without jumping or stacking a second wipe
        clearAllTimers();
        hasPushedRef.current = true;
        router.push(nextHref);
        setPhaseSync("idle");
        return true;
      }

      clearAllTimers();
      hasPushedRef.current = false;
      setPhaseSync("covering");

      coverTimerRef.current = window.setTimeout(() => {
        const finalHref = targetHrefRef.current;
        if (!finalHref) {
          setPhaseSync("idle");
          return;
        }

        setPhaseSync("waiting");
        if (!hasPushedRef.current) {
          hasPushedRef.current = true;
          router.push(finalHref);
        }

        // If the pathname already changed during cover (rare fast cache), reveal immediately
        if (currentPathnameRef.current === targetPathRef.current) {
          startReveal();
          return;
        }

        // Otherwise hold the curtain closed until pathname commits (with safe timeout)
        waitFallbackTimerRef.current = window.setTimeout(() => {
          if (phaseRef.current === "waiting") {
            startReveal();
          }
        }, ROUTE_WAIT_FALLBACK_MS);
      }, TOTAL_COVER_MS + 20);

      return true;
    },
    [clearAllTimers, reducedMotion, router, setPhaseSync, startReveal]
  );

  // Sync when Next.js finishes committing a route change
  useEffect(() => {
    currentPathnameRef.current = pathname;

    if (reducedMotion) {
      clearAllTimers();
      if (phaseRef.current !== "idle") setPhaseSync("idle");
      return;
    }

    if (phaseRef.current === "waiting") {
      // Reveal strictly AFTER the new route has committed into the DOM
      if (!targetPathRef.current || pathname === targetPathRef.current) {
        startReveal();
      }
    }
  }, [clearAllTimers, pathname, reducedMotion, setPhaseSync, startReveal]);

  // Register global link interceptor and programmatic navigation handler
  useEffect(() => {
    if (reducedMotion) {
      registerLadderNavigationHandler(null);
      return;
    }

    registerLadderNavigationHandler((href: string) => navigateWithLadder(href));

    const handleClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const anchor = (event.target as HTMLElement | null)?.closest("a");
      if (!anchor) return;

      const href = anchor.getAttribute("href");
      if (
        !href ||
        href.startsWith("#") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:") ||
        anchor.target === "_blank" ||
        anchor.hasAttribute("download")
      ) {
        return;
      }

      if (navigateWithLadder(anchor.href)) {
        event.preventDefault();
      }
    };

    document.addEventListener("click", handleClick, true);
    return () => {
      document.removeEventListener("click", handleClick, true);
      registerLadderNavigationHandler(null);
      clearAllTimers();
    };
  }, [clearAllTimers, navigateWithLadder, reducedMotion]);

  if (phase === "idle" || reducedMotion) {
    return null;
  }

  const targetY = phase === "revealing" ? "-100%" : "0%";
  const isAnimated = phase === "covering" || phase === "revealing";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-200 grid grid-cols-5 overflow-hidden"
    >
      {Array.from({ length: LADDER_RUNGS }, (_, index) => {
        const delay = isAnimated ? index * RUNG_STAGGER : 0;
        const duration =
          phase === "revealing"
            ? REVEAL_DURATION
            : phase === "covering"
              ? COVER_DURATION
              : 0;

        return (
          <motion.div
            key={index}
            initial={{ y: "100%" }}
            animate={{ y: targetY }}
            transition={{
              duration,
              delay,
              ease: LADDER_EASE,
            }}
            className="relative h-full w-full transform-gpu bg-card will-change-transform"
          >
            {index > 0 && (
              <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-px bg-border" />
            )}
            {index < LADDER_RUNGS - 1 && (
              <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-px bg-border" />
            )}
            <div className="absolute inset-x-0 top-0 h-0.5 bg-accent/70" />
            <div className="absolute inset-x-0 bottom-0 h-0.5 bg-accent/40" />
          </motion.div>
        );
      })}
    </div>
  );
}

export default PageLadderTransition;
