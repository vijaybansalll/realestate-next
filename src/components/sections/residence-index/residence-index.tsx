"use client";

import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import { useProperties } from "@/hooks";
import { extractRegionLabel } from "@/lib/geo";
import {
  ARCH_EASE,
  HairlineRule,
  MaskLineReveal,
  TextRollLabel,
} from "@/components/motion/scroll-choreography";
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
      <div className="mb-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div className="space-y-3">
          <MaskLineReveal>
            <h2
              id="residence-index-heading"
              className="font-heading text-[clamp(2.5rem,5vw,4.6rem)] leading-[0.92] font-light tracking-[-0.025em] text-foreground"
            >
              Residence Ledger
            </h2>
          </MaskLineReveal>
          <p className="max-w-lg text-[15px] leading-relaxed text-muted-foreground">
            Direct index of active residences by region, scale, and offering.
          </p>
        </div>

        <Link
          href="/properties"
          className="arch-link-draw--rest arch-arrow-trigger arch-roll-trigger inline-flex items-center gap-2 self-start text-xs font-medium tracking-wide text-foreground hover:text-accent sm:self-auto"
        >
          <TextRollLabel>Full catalog</TextRollLabel>
          <ArrowUpRight className="arch-arrow-icon size-3.5" />
        </Link>
      </div>

      {/* Desktop Column Header */}
      <div className="hidden grid-cols-12 gap-4 pb-3 text-xs font-medium text-muted-foreground md:grid">
        <span className="col-span-5">Residence</span>
        <span className="col-span-3">Region</span>
        <span className="col-span-2">Scale</span>
        <span className="col-span-2 text-right">Offering</span>
      </div>

      <HairlineRule orientation="horizontal" origin="left" duration={0.9} />

      <ul className="w-full" role="list">
        {rows.map((property, index) => {
          const coverImage =
            (Array.isArray(property.images) && property.images[0]) ||
            property.image ||
            "/images/canadian-wooden-house.jpg";
          const region = extractRegionLabel(property.location) || "Canada";

          return (
            <li key={property.id} className="relative">
              <Link
                href={`/properties/${property.id}`}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse") {
                    mouseX.set(e.clientX);
                    mouseY.set(e.clientY);
                    if (!hovered) {
                      previewX.jump(e.clientX);
                      previewY.jump(e.clientY);
                      previewRotate.jump(0);
                    }
                    lastXRef.current = e.clientX;
                    setHovered(property);
                  }
                }}
                className="ledger-row arch-arrow-trigger group grid grid-cols-12 items-center gap-4 py-5 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none md:py-6"
              >
                {/* Mobile Inline Thumbnail */}
                <div className="relative col-span-3 aspect-[4/3] overflow-hidden rounded-xs bg-muted md:hidden">
                  <Image
                    src={coverImage}
                    alt={property.title}
                    fill
                    sizes="96px"
                    unoptimized={
                      coverImage.startsWith("data:") ||
                      coverImage.startsWith("blob:")
                    }
                    className="object-cover"
                  />
                </div>

                {/* Title */}
                <div className="col-span-9 flex flex-col gap-0.5 md:col-span-5">
                  <span className="ledger-title font-heading text-xl leading-tight font-normal tracking-[-0.015em] text-foreground group-hover:text-accent sm:text-2xl md:text-[1.85rem]">
                    {property.title}
                  </span>
                  <span className="text-xs text-muted-foreground md:hidden">
                    {region} · {property.bhk} BHK · {property.formattedPrice}
                  </span>
                </div>

                {/* Desktop Region */}
                <div className="hidden text-sm text-muted-foreground md:col-span-3 md:block">
                  {region}
                </div>

                {/* Desktop Scale */}
                <div className="hidden text-sm text-muted-foreground tabular-nums md:col-span-2 md:block">
                  {property.bhk} BHK, {property.homeAreaSqM} m²
                </div>

                {/* Desktop Price + Arrow */}
                <div className="hidden items-center justify-end gap-4 md:col-span-2 md:flex">
                  <span className="text-sm font-medium text-foreground tabular-nums">
                    {property.formattedPrice}
                  </span>
                  <ArrowUpRight
                    aria-hidden="true"
                    className="arch-arrow-icon size-4 shrink-0 text-muted-foreground group-hover:text-accent"
                  />
                </div>
              </Link>
              <HairlineRule
                orientation="horizontal"
                origin="left"
                delay={Math.min(index, 5) * 0.04}
                duration={0.7}
              />
            </li>
          );
        })}
      </ul>

      {/* Floating Cursor Preview Plate (desktop mouse pointers only) */}
      {!reducedMotion && (
        <motion.div
          aria-hidden="true"
          style={{
            x: previewX,
            y: previewY,
            rotate: previewRotate,
          }}
          className="pointer-events-none fixed top-0 left-0 z-40 hidden -translate-x-1/2 -translate-y-1/2 md:block"
        >
          <AnimatePresence mode="wait">
            {hovered && (
              <motion.div
                key={hovered.id}
                initial={{ opacity: 0, scale: 0.88 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.92 }}
                transition={{ duration: 0.28, ease: ARCH_EASE }}
                className="relative h-64 w-52 overflow-hidden rounded-xs border border-white/20 bg-black shadow-2xl"
              >
                <Image
                  src={
                    (Array.isArray(hovered.images) && hovered.images[0]) ||
                    hovered.image ||
                    "/images/canadian-wooden-house.jpg"
                  }
                  alt=""
                  fill
                  sizes="208px"
                  unoptimized={
                    Boolean(hovered.images?.[0]?.startsWith("data:")) ||
                    Boolean(hovered.image?.startsWith("data:"))
                  }
                  className="object-cover"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-black/80 via-black/25 to-transparent p-3">
                  <p className="truncate font-heading text-base leading-tight text-white">
                    {hovered.title}
                  </p>
                  <p className="text-[11px] text-[#f0c446] tabular-nums">
                    {hovered.formattedPrice}
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </section>
  );
}

export default ResidenceIndex;
