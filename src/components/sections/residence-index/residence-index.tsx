"use client";

import { useMemo, useRef, useState } from "react";
import { useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { useProperties } from "@/hooks";
import { EditorialLink } from "@/components/common/editorial-links";
import { SectionMasthead } from "@/components/common/section-masthead";
import { HairlineRule } from "@/components/motion/hairline-rule";
import { ResidenceLedgerRow } from "./residence-ledger-row";
import { ResidencePreviewPlate } from "./residence-preview-plate";
import type { Property } from "@/types";

export function ResidenceIndex({
  properties: propList,
}: {
  properties?: Property[];
}) {
  const { properties: sourceProperties } = useProperties({
    externalProperties: propList,
    refreshOnFocus: true,
  });

  const rows = useMemo(() => sourceProperties.slice(0, 8), [sourceProperties]);
  const reducedMotion = Boolean(useReducedMotion());
  const [hovered, setHovered] = useState<Property | null>(null);
  const lastXRef = useRef(0);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const rawRotate = useMotionValue(0);

  const previewX = useSpring(mouseX, {
    stiffness: 220,
    damping: 28,
    mass: 0.45,
  });
  const previewY = useSpring(mouseY, {
    stiffness: 220,
    damping: 28,
    mass: 0.45,
  });
  const previewRotate = useSpring(rawRotate, {
    stiffness: 180,
    damping: 22,
    mass: 0.4,
  });

  if (rows.length === 0) {
    return null;
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || e.pointerType !== "mouse") return;
    mouseX.set(e.clientX);
    mouseY.set(e.clientY);
    const delta = e.clientX - lastXRef.current;
    lastXRef.current = e.clientX;
    rawRotate.set(Math.max(-8, Math.min(8, delta * 0.35)));
  };

  return (
    <section
      aria-labelledby="residence-index-heading"
      onPointerMove={handlePointerMove}
      onPointerLeave={() => {
        setHovered(null);
        rawRotate.set(0);
      }}
      className="relative w-full bg-background px-5 py-16 sm:px-8 sm:py-24 lg:px-14"
    >
      <SectionMasthead
        id="residence-index-heading"
        title="Residence Ledger"
        description="Direct index of active residences by region, scale, and offering."
        action={<EditorialLink href="/properties">Full catalog</EditorialLink>}
        className="mb-8 sm:mb-10"
      />

      <div className="hidden grid-cols-12 gap-4 pb-3 text-xs font-medium text-muted-foreground md:grid">
        <span className="col-span-5">Residence</span>
        <span className="col-span-3">Region</span>
        <span className="col-span-2">Scale</span>
        <span className="col-span-2 text-right">Offering</span>
      </div>

      <HairlineRule orientation="horizontal" origin="left" duration={0.9} />

      <ul className="w-full" role="list">
        {rows.map((property, index) => (
          <ResidenceLedgerRow
            key={property.id}
            property={property}
            index={index}
            onMouseEnter={(e) => {
              if (e.pointerType !== "mouse") return;
              mouseX.set(e.clientX);
              mouseY.set(e.clientY);
              if (!hovered) {
                previewX.jump(e.clientX);
                previewY.jump(e.clientY);
                previewRotate.jump(0);
              }
              lastXRef.current = e.clientX;
              setHovered(property);
            }}
          />
        ))}
      </ul>

      {!reducedMotion && (
        <ResidencePreviewPlate
          hovered={hovered}
          previewX={previewX}
          previewY={previewY}
          previewRotate={previewRotate}
        />
      )}
    </section>
  );
}

export default ResidenceIndex;
