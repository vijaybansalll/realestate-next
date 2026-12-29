"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { MotionPulse } from "@/components/motion/primitives";
import type { Property } from "@/types";

function MapDetailSkeleton() {
  return (
    <div className="space-y-4">
      <MotionPulse className="h-14 w-full rounded-lg bg-secondary/70" />
      <MotionPulse className="h-85 w-full rounded-xl border border-border bg-secondary sm:h-100" />
    </div>
  );
}

const DynamicPropertyDetailMap = dynamic(
  () =>
    import("@/components/maps/property-detail-map").then(
      (mod) => mod.PropertyDetailMap
    ),
  {
    ssr: false,
    loading: () => <MapDetailSkeleton />,
  }
);

export function LazyPropertyDetailMap({ property }: { property: Property }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    if (shouldLoad) return;
    if (typeof IntersectionObserver === "undefined") {
      const idRaf = window.requestAnimationFrame(() => setShouldLoad(true));
      return () => window.cancelAnimationFrame(idRaf);
    }

    const node = containerRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: "450px 0px" }
    );
    observer.observe(node);

    return () => observer.disconnect();
  }, [shouldLoad]);

  return (
    <div ref={containerRef}>
      {shouldLoad ? (
        <DynamicPropertyDetailMap property={property} />
      ) : (
        <MapDetailSkeleton />
      )}
    </div>
  );
}
