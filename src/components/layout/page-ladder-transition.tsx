"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { EASE_OUT } from "@/lib/ease";

const LADDER_RUNGS = 5;
const RUNG_STAGGER = 0.024;
const COVER_DURATION = 0.17;
const REVEAL_DURATION = 0.28;
const COVER_EASE = [0.32, 0, 0.2, 1] as const;

type LadderPhase = "idle" | "covering" | "revealing";

/**
 * Multi-column architectural ladder page transition rendered across all routes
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
  const [cycleId, setCycleId] = useState(0);
  const safetyTimerRef = useRef<number | null>(null);
  const routeArrivedRef = useRef(true);

  if (pathname !== trackedPath) {
    setTrackedPath(pathname);
    if (reducedMotion) {
      setPhase("idle");
      setRouteArrived(true);
      setCoverFinished(false);
    } else if (phase === "covering") {
      setRouteArrived(true);
      if (coverFinished) {
        setPhase("revealing");
      }
    } else {
      setEntryMode("from-cover");
      setRouteArrived(true);
      setCoverFinished(true);
      setPhase("revealing");
      setCycleId((id) => id + 1);
    }
  }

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
          setEntryMode("from-bottom");
          setRouteArrived(false);
          setCoverFinished(false);
          setPhase("covering");
          setCycleId((id) => id + 1);

          // Safety unlock if navigation cancels or fails
          safetyTimerRef.current = window.setTimeout(() => {
            setPhase("revealing");
            setRouteArrived(true);
            setCoverFinished(true);
          }, 900);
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
    if (phase === "idle" && safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
  }, [phase]);

  if (phase === "idle" || reducedMotion) {
    return null;
  }

  const isRevealing = phase === "revealing";

  return (
    <div
      key={cycleId}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[115] grid grid-cols-5 overflow-hidden"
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
              ease: isRevealing ? EASE_OUT : COVER_EASE,
            }}
            onAnimationComplete={() => {
              if (!isLastRung) return;

              if (phase === "covering") {
                setCoverFinished(true);
                if (routeArrivedRef.current) {
                  setPhase("revealing");
                } else {
                  window.setTimeout(() => setPhase("revealing"), 40);
                }
              } else if (phase === "revealing") {
                setPhase("idle");
                setCoverFinished(false);
              }
            }}
            className="relative h-full w-full transform-gpu border-r border-[#F1EEE8]/10 bg-[#171716] will-change-transform last:border-r-0"
          >
            <div className="absolute inset-x-0 top-0 h-[2px] bg-[#C8A26A]/75" />
            <div className="absolute inset-x-0 bottom-0 h-[2px] bg-[#C8A26A]/45" />
          </motion.div>
        );
      })}
    </div>
  );
}

export default PageLadderTransition;
