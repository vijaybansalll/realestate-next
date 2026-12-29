"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { EASE_OUT } from "@/lib/ease";
import { cn } from "@/lib/utils";
import { MotionSpinner } from "@/components/motion/primitives";

export function SimpleLoaderSpinner({ className }: { className?: string }) {
  return (
    <MotionSpinner
      className={cn(
        "size-8 rounded-full border-2 border-border border-t-accent",
        className
      )}
    />
  );
}

/**
 * Lightweight top progress indicator for client-side route transitions without blocking initial LCP.
 */
export function PageLoader() {
  const pathname = usePathname();
  const [isNavigating, setIsNavigating] = useState(false);
  const prevPathnameRef = useRef(pathname);
  const navTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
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
          setIsNavigating(true);
          if (navTimeoutRef.current) window.clearTimeout(navTimeoutRef.current);
          navTimeoutRef.current = window.setTimeout(
            () => setIsNavigating(false),
            4000
          );
        }
      } catch {
        // Ignore malformed URLs
      }
    };

    document.addEventListener("click", handleClick, true);
    return () => {
      document.removeEventListener("click", handleClick, true);
      if (navTimeoutRef.current) window.clearTimeout(navTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    if (prevPathnameRef.current === pathname) return;
    prevPathnameRef.current = pathname;
    if (navTimeoutRef.current) window.clearTimeout(navTimeoutRef.current);
    const frame = window.requestAnimationFrame(() => setIsNavigating(false));
    return () => window.cancelAnimationFrame(frame);
  }, [pathname]);

  return (
    <AnimatePresence>
      {isNavigating && (
        <motion.div
          key="route-progress-bar"
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: EASE_OUT }}
          className="pointer-events-none fixed inset-x-0 top-0 z-110 h-0.5 overflow-hidden bg-border/40"
        >
          <motion.div
            className="h-full w-full origin-left bg-accent"
            initial={{ scaleX: 0.08 }}
            animate={{ scaleX: 0.92 }}
            transition={{ duration: 1.4, ease: EASE_OUT }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default PageLoader;
