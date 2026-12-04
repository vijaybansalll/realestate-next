"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

export function SimpleLoaderSpinner({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-block size-8 animate-spin rounded-full border-2 border-border border-t-accent",
        className
      )}
    />
  );
}

/**
 * Simple, fast page loader for initial load and client-side route transitions.
 */
export function PageLoader() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(true);
  const [fading, setFading] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);
  const prevPathnameRef = useRef(pathname);
  const navTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const minWait = reduced ? 80 : 380;
    const startedAt = performance.now();
    let done = false;
    let fadeTimer = 0;
    let hideTimer = 0;

    const finish = () => {
      if (done) return;
      done = true;
      const delay = Math.max(0, minWait - (performance.now() - startedAt));
      fadeTimer = window.setTimeout(() => {
        setFading(true);
        hideTimer = window.setTimeout(
          () => setVisible(false),
          reduced ? 0 : 280
        );
      }, delay);
    };

    if (document.readyState === "complete") {
      finish();
    } else {
      window.addEventListener("load", finish, { once: true });
    }

    const maxTimer = window.setTimeout(finish, 750);

    return () => {
      window.removeEventListener("load", finish);
      window.clearTimeout(maxTimer);
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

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
    <>
      {isNavigating && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-0 z-[110] h-[2px] overflow-hidden bg-border/40"
        >
          <div className="h-full w-full animate-pulse bg-accent" />
        </div>
      )}

      {visible && (
        <div
          role="status"
          aria-live="polite"
          className={cn(
            "fixed inset-0 z-[100] flex flex-col items-center justify-center gap-4 bg-background text-foreground transition-opacity duration-300",
            fading ? "pointer-events-none opacity-0" : "opacity-100"
          )}
        >
          <SimpleLoaderSpinner />
          <p className="font-heading text-2xl font-normal tracking-[-0.02em] text-foreground">
            {siteConfig.name}
          </p>
          <span className="sr-only">Loading {siteConfig.name}</span>
        </div>
      )}
    </>
  );
}

export default PageLoader;
