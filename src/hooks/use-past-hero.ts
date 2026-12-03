"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useLenis } from "lenis/react";

const DEFAULT_HERO_CLEARANCE = 80;

/**
 * Returns `true` when the page has no homepage hero walkthrough or the user
 * has scrolled past `#walkthrough` by at least `clearancePx`.
 */
export function usePastHero(clearancePx = DEFAULT_HERO_CLEARANCE): boolean {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [pastHero, setPastHero] = useState(!isHome);

  const checkHero = useCallback(() => {
    if (!isHome) {
      setPastHero(true);
      return;
    }
    const hero = document.getElementById("walkthrough");
    if (!hero) {
      setPastHero(window.scrollY > 20);
      return;
    }
    setPastHero(hero.getBoundingClientRect().bottom <= clearancePx);
  }, [isHome, clearancePx]);

  useLenis(checkHero);

  useEffect(() => {
    const rafId = window.requestAnimationFrame(checkHero);
    window.addEventListener("scroll", checkHero, { passive: true });
    window.addEventListener("resize", checkHero, { passive: true });
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", checkHero);
      window.removeEventListener("resize", checkHero);
    };
  }, [checkHero]);

  return isHome ? pastHero : true;
}
