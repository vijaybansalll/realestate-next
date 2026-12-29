"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion, type Variants } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { extractRegionLabel } from "@/lib/geo";
import { HairlineRule } from "@/components/motion/hairline-rule";
import { ARCH_ARROW_VARIANTS } from "@/components/motion/arch-interactions";
import { ARCH_EASE } from "@/components/motion/motion-constants";
import type { Property } from "@/types";

const MotionLink = motion.create(Link);

const LEDGER_ROW_VARIANTS: Variants = {
  rest: {
    backgroundColor: "rgba(0, 0, 0, 0)",
    paddingLeft: 0,
    paddingRight: 0,
  },
  hover: {
    backgroundColor: "color-mix(in srgb, var(--foreground) 3%, transparent)",
    paddingLeft: 12,
    paddingRight: 12,
    transition: { duration: 0.3, ease: ARCH_EASE },
  },
};

const LEDGER_TITLE_VARIANTS: Variants = {
  rest: { x: 0 },
  hover: { x: 6, transition: { duration: 0.38, ease: ARCH_EASE } },
};

/**
 * Single full-width editorial ledger row with inline mobile thumbnail and
 * mouse-hover preview callback on desktop, animated purely with Motion.
 */
export function ResidenceLedgerRow({
  property,
  index,
  onMouseEnter,
}: {
  property: Property;
  index: number;
  onMouseEnter: (e: React.PointerEvent<HTMLAnchorElement>) => void;
}) {
  const reducedMotion = Boolean(useReducedMotion());
  const coverImage =
    (Array.isArray(property.images) && property.images[0]) ||
    property.image ||
    "/images/canadian-wooden-house.jpg";
  const region = extractRegionLabel(property.location) || "Canada";

  return (
    <li className="relative">
      <MotionLink
        href={`/properties/${property.id}`}
        onPointerEnter={onMouseEnter}
        initial="rest"
        whileHover={reducedMotion ? undefined : "hover"}
        whileFocus={reducedMotion ? undefined : "hover"}
        variants={reducedMotion ? undefined : LEDGER_ROW_VARIANTS}
        className="group relative grid grid-cols-12 items-center gap-4 py-5 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none md:py-6"
      >
        <div className="relative col-span-3 aspect-[4/3] overflow-hidden rounded-xs bg-muted md:hidden">
          <Image
            src={coverImage}
            alt={property.title}
            fill
            sizes="96px"
            unoptimized={
              coverImage.startsWith("data:") || coverImage.startsWith("blob:")
            }
            className="object-cover"
          />
        </div>

        <div className="col-span-9 flex flex-col gap-0.5 md:col-span-5">
          <motion.span
            variants={reducedMotion ? undefined : LEDGER_TITLE_VARIANTS}
            className="font-heading text-xl leading-tight font-normal tracking-[-0.015em] text-foreground group-hover:text-accent sm:text-2xl md:text-[1.85rem]"
          >
            {property.title}
          </motion.span>
          <span className="text-xs text-muted-foreground md:hidden">
            {region} · {property.bhk} BHK · {property.formattedPrice}
          </span>
        </div>

        <div className="hidden text-sm text-muted-foreground md:col-span-3 md:block">
          {region}
        </div>

        <div className="hidden text-sm text-muted-foreground tabular-nums md:col-span-2 md:block">
          {property.bhk} BHK, {property.homeAreaSqM} m²
        </div>

        <div className="hidden items-center justify-end gap-4 md:col-span-2 md:flex">
          <span className="text-sm font-medium text-foreground tabular-nums">
            {property.formattedPrice}
          </span>
          <motion.span
            variants={reducedMotion ? undefined : ARCH_ARROW_VARIANTS}
            className="inline-flex shrink-0"
          >
            <ArrowUpRight
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground group-hover:text-accent"
            />
          </motion.span>
        </div>
      </MotionLink>
      <HairlineRule
        orientation="horizontal"
        origin="left"
        delay={Math.min(index, 5) * 0.04}
        duration={0.7}
      />
    </li>
  );
}
