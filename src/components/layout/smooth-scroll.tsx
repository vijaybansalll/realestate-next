"use client";

import React, { Suspense, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { ReactLenis, useLenis } from "lenis/react";
import "lenis/dist/lenis.css";

interface SmoothScrollProps {
  children: React.ReactNode;
}

function LenisRouteScrollReset() {
  const pathname = usePathname();
  const lenis = useLenis();
  const prevPathnameRef = useRef(pathname);

  useEffect(() => {
    if (prevPathnameRef.current === pathname) return;
    prevPathnameRef.current = pathname;

    if (window.location.hash) return;

    const resetToTop = () => {
      if (lenis) {
        // Stop kills any in-flight wheel inertia so the new page stays at y=0
        lenis.stop();
        lenis.resize();
        lenis.scrollTo(0, { immediate: true, force: true });
      }
      window.scrollTo({
        top: 0,
        left: 0,
        behavior: "instant" as ScrollBehavior,
      });
      if (lenis) {
        lenis.start();
      }
    };

    resetToTop();
    const rafId = window.requestAnimationFrame(resetToTop);
    return () => window.cancelAnimationFrame(rafId);
  }, [pathname, lenis]);

  return null;
}

export function SmoothScroll({ children }: SmoothScrollProps) {
  return (
    <ReactLenis
      root
      options={{
        lerp: 0.14,
        duration: 0.65,
        smoothWheel: true,
        wheelMultiplier: 1.05,
        touchMultiplier: 1.25,
        syncTouch: true,
        syncTouchLerp: 0.14,
        easing: (t) => 1 - Math.pow(1 - t, 3),
      }}
    >
      <Suspense fallback={null}>
        <LenisRouteScrollReset />
      </Suspense>
      {children}
    </ReactLenis>
  );
}

export default SmoothScroll;
