"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { extractRegionLabel } from "@/lib/geo";
import { HairlineRule } from "@/components/motion/hairline-rule";
import type { Property } from "@/types";

/**
 * Single full-width editorial ledger row with inline mobile thumbnail and
 * mouse-hover preview callback on desktop.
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
  const coverImage =
    (Array.isArray(property.images) && property.images[0]) ||
    property.image ||
    "/images/canadian-wooden-house.jpg";
  const region = extractRegionLabel(property.location) || "Canada";

  return (
    <li className="relative">
      <Link
        href={`/properties/${property.id}`}
        onPointerEnter={onMouseEnter}
        className="ledger-row arch-arrow-trigger group grid grid-cols-12 items-center gap-4 py-5 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none md:py-6"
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
          <span className="ledger-title font-heading text-xl leading-tight font-normal tracking-[-0.015em] text-foreground group-hover:text-accent sm:text-2xl md:text-[1.85rem]">
            {property.title}
          </span>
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
}
