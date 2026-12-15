"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { publishLadderPhase, setChromeHidden } from "@/lib/transition-chrome";

const LADDER_RUNGS = 5;
const RUNG_STAGGER = 0.028;
const COVER_DURATION = 0.16;
const REVEAL_DURATION = 0.36;
const COVER_EASE = [0.32, 0, 0.2, 1] as const;
const REVEAL_EASE = [0.22, 1, 0.36, 1] as const;

type LadderPhase = "idle" | "covering" | "revealing";

/**
 * Multi-column architectural ladder page transition rendered once per route change
 * via motion/react without disturbing persistent navbars or scroll wrappers.
 */
export function PageLadderTransition() {
  const pathname = usePathname();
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
  const phaseRef = useRef<LadderPhase>("idle");
  const routeArrivedRef = useRef(true);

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
  }

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    routeArrivedRef.current = routeArrived;
  }, [routeArrived]);

  useEffect(() => {
    if (reducedMotion) return;

    const clearSafetyTimer = () => {
      if (safetyTimerRef.current !== null) {
        window.clearTimeout(safetyTimerRef.current);
        safetyTimerRef.current = null;
      }
    };

    const handleClick = (event: MouseEvent) => {
      if (
        phaseRef.current !== "idle" ||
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
          clearSafetyTimer();
          setSafetyTriggered(false);
          setEntryMode("from-bottom");
          setRouteArrived(false);
          setCoverFinished(false);
          setPhase("covering");
          setCycleId((id) => id + 1);

          safetyTimerRef.current = window.setTimeout(() => {
            setSafetyTriggered(true);
            setRouteArrived(true);
            setCoverFinished(true);
            setPhase((curr) => (curr === "covering" ? "revealing" : curr));
          }, 1500);
        }
      } catch {
        // Ignore malformed URLs
      }
    };

    document.addEventListener("click", handleClick, true);
    return () => {
      document.removeEventListener("click", handleClick, true);
      clearSafetyTimer();
    };
  }, [reducedMotion]);

  useEffect(() => {
    const activePhase = reducedMotion ? "idle" : phase;
    publishLadderPhase(activePhase);
    setChromeHidden("ladder-transition", activePhase !== "idle");
    if (phase === "revealing" || phase === "idle") {
      if (safetyTimerRef.current !== null) {
        window.clearTimeout(safetyTimerRef.current);
        safetyTimerRef.current = null;
      }
    }
    return () => {
      publishLadderPhase("idle");
      setChromeHidden("ladder-transition", false);
    };
  }, [phase, reducedMotion]);

  if (phase === "idle" || reducedMotion) {
    return null;
  }

  const isRevealing = phase === "revealing";

  return (
    <div
      key={cycleId}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[200] grid grid-cols-5 overflow-hidden"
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
              ease: isRevealing ? REVEAL_EASE : COVER_EASE,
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
                if (routeArrivedRef.current) {
                  setPhase("revealing");
                }
              } else if (
                targetY === "-100%" &&
                phaseRef.current === "revealing"
              ) {
                setPhase("idle");
                setCoverFinished(false);
              }
            }}
            className="relative h-full w-full transform-gpu border-r border-border bg-card will-change-transform last:border-r-0"
          >
            <div className="absolute inset-x-0 top-0 h-[2px] bg-accent/70" />
            <div className="absolute inset-x-0 bottom-0 h-[2px] bg-accent/40" />
          </motion.div>
        );
      })}
    </div>
  );
}

export default PageLadderTransition;
