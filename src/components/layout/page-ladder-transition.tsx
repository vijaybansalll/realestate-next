"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import {
  publishLadderPhase,
  registerLadderNavigationHandler,
} from "@/lib/transition-chrome";

const LADDER_RUNGS = 5;
const RUNG_STAGGER = 0.055;
const COVER_DURATION = 0.42;
const REVEAL_DURATION = 0.62;
const LADDER_EASE = [0.76, 0, 0.24, 1] as const;

type LadderPhase = "idle" | "covering" | "revealing";

/**
 * Multi-column architectural ladder page transition rendered once per route change
 * via motion/react without disturbing persistent navbars or scroll wrappers.
 */
export function PageLadderTransition() {
  const pathname = usePathname();
  const router = useRouter();
  const reducedMotion = useReducedMotion();

  const [trackedPath, setTrackedPath] = useState(pathname);
  const [phase, setPhase] = useState<LadderPhase>("idle");
  const [entryMode, setEntryMode] = useState<"from-bottom" | "from-cover">(
    "from-cover"
  );
  const [routeArrived, setRouteArrived] = useState(true);
  const [coverFinished, setCoverFinished] = useState(false);
  const [safetyTriggered, setSafetyTriggered] = useState(false);
  const [cycleId, setCycleId] = useState(0);

  const safetyTimerRef = useRef<number | null>(null);
  const postPushTimerRef = useRef<number | null>(null);
  const pendingHrefRef = useRef<string | null>(null);
  const hasPushedPendingRef = useRef(false);
  const phaseRef = useRef<LadderPhase>("idle");
  const routeArrivedRef = useRef(true);
  const lastScrolledPathRef = useRef(pathname);

  useEffect(() => {
    if (lastScrolledPathRef.current === pathname) return;
    lastScrolledPathRef.current = pathname;
    if (!window.location.hash) {
      window.scrollTo({
        top: 0,
        left: 0,
        behavior: "instant" as ScrollBehavior,
      });
    }
  }, [pathname]);

  if (pathname !== trackedPath) {
    setTrackedPath(pathname);
    if (reducedMotion) {
      setPhase("idle");
      setRouteArrived(true);
      setCoverFinished(false);
      setSafetyTriggered(false);
    } else if (phase === "covering") {
      setRouteArrived(true);
      if (coverFinished) {
        setPhase("revealing");
      }
    } else if (phase === "revealing") {
      // Reveal is already in flight (e.g. from safety timer); do not start a second cycle.
      setRouteArrived(true);
    } else if (safetyTriggered) {
      // Late route completion right after safety unlock already revealed; skip duplicate animation.
      setSafetyTriggered(false);
      setRouteArrived(true);
    } else {
      setEntryMode("from-cover");
      setRouteArrived(true);
      setCoverFinished(true);
      setPhase("revealing");
      setCycleId((id) => id + 1);
    }
  } else if (phase === "covering" && coverFinished && routeArrived) {
    setPhase("revealing");
  }

  const clearTimers = useCallback(() => {
    if (safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
    if (postPushTimerRef.current !== null) {
      window.clearTimeout(postPushTimerRef.current);
      postPushTimerRef.current = null;
    }
  }, []);

  const startCoveringNavigation = useCallback(
    (targetHref: string) => {
      if (reducedMotion || phaseRef.current !== "idle") return false;

      clearTimers();
      pendingHrefRef.current = targetHref;
      hasPushedPendingRef.current = false;
      router.prefetch(targetHref);

      setSafetyTriggered(false);
      setEntryMode("from-bottom");
      setRouteArrived(false);
      setCoverFinished(false);
      setPhase("covering");
      setCycleId((id) => id + 1);

      safetyTimerRef.current = window.setTimeout(() => {
        if (pendingHrefRef.current && !hasPushedPendingRef.current) {
          const fallbackHref = pendingHrefRef.current;
          hasPushedPendingRef.current = true;
          router.push(fallbackHref);
        }
        setSafetyTriggered(true);
        setRouteArrived(true);
        setCoverFinished(true);
        setPhase((curr) => (curr === "covering" ? "revealing" : curr));
      }, 2200);

      return true;
    },
    [clearTimers, reducedMotion, router]
  );

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    routeArrivedRef.current = routeArrived;
  }, [routeArrived]);

  useEffect(() => {
    if (reducedMotion) {
      registerLadderNavigationHandler(null);
      return;
    }

    registerLadderNavigationHandler((href: string) => {
      try {
        const nextUrl = new URL(href, window.location.href);
        if (
          nextUrl.origin === window.location.origin &&
          nextUrl.pathname !== window.location.pathname
        ) {
          return startCoveringNavigation(
            nextUrl.pathname + nextUrl.search + nextUrl.hash
          );
        }
      } catch {
        // Ignore malformed URLs
      }
      return false;
    });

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

      try {
        const nextUrl = new URL(anchor.href, window.location.href);
        if (
          nextUrl.origin === window.location.origin &&
          nextUrl.pathname !== window.location.pathname
        ) {
          // Prevent immediate Next.js <Link> route swap so the upcoming page
          // does not appear until the ladder curtain has completely covered the screen.
          event.preventDefault();
          if (phaseRef.current === "idle") {
            startCoveringNavigation(
              nextUrl.pathname + nextUrl.search + nextUrl.hash
            );
          }
        }
      } catch {
        // Ignore malformed URLs
      }
    };

    document.addEventListener("click", handleClick, true);
    return () => {
      document.removeEventListener("click", handleClick, true);
      registerLadderNavigationHandler(null);
      clearTimers();
    };
  }, [clearTimers, reducedMotion, startCoveringNavigation]);

  useEffect(() => {
    const activePhase = reducedMotion ? "idle" : phase;
    publishLadderPhase(activePhase);
    if (phase === "revealing" || phase === "idle") {
      clearTimers();
      pendingHrefRef.current = null;
      hasPushedPendingRef.current = false;
    }
    return () => {
      publishLadderPhase("idle");
    };
  }, [clearTimers, phase, reducedMotion]);

  if (phase === "idle" || reducedMotion) {
    return null;
  }

  const isRevealing = phase === "revealing";

  return (
    <div
      key={cycleId}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-200 grid grid-cols-5 overflow-hidden"
    >
      {Array.from({ length: LADDER_RUNGS }, (_, index) => {
        const isLastRung = index === LADDER_RUNGS - 1;
        const delay = index * RUNG_STAGGER;

        return (
          <motion.div
            key={index}
            initial={{ y: entryMode === "from-bottom" ? "100%" : "0%" }}
            animate={{ y: isRevealing ? "-100%" : "0%" }}
            transition={{
              duration: isRevealing ? REVEAL_DURATION : COVER_DURATION,
              delay,
              ease: LADDER_EASE,
            }}
            onAnimationComplete={(definition) => {
              if (!isLastRung) return;
              const targetY =
                typeof definition === "object" &&
                definition !== null &&
                "y" in definition
                  ? (definition as { y?: string }).y
                  : undefined;

              if (targetY === "0%" && phaseRef.current === "covering") {
                setCoverFinished(true);
                if (pendingHrefRef.current && !hasPushedPendingRef.current) {
                  const targetHref = pendingHrefRef.current;
                  hasPushedPendingRef.current = true;
                  router.push(targetHref);

                  // Safety reveal if route redirects back onto the same pathname.
                  postPushTimerRef.current = window.setTimeout(() => {
                    setRouteArrived(true);
                    setPhase((curr) =>
                      curr === "covering" ? "revealing" : curr
                    );
                  }, 700);
                } else if (routeArrivedRef.current) {
                  setPhase("revealing");
                }
              } else if (
                targetY === "-100%" &&
                phaseRef.current === "revealing"
              ) {
                pendingHrefRef.current = null;
                hasPushedPendingRef.current = false;
                setPhase("idle");
                setCoverFinished(false);
              }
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
