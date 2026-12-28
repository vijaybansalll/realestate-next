"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ClipWipeFrame } from "@/components/motion/clip-wipe-frame";
import { SaveResidenceButton } from "@/components/common/editorial-links";
import type { Property } from "@/types";

/**
 * Single sharp-cornered monograph carousel plate for the dark gallery showcase.
 */
export function FeaturedPropertySlide({
  property,
  isSaved,
  isVisible,
  delay,
  onToggleSave,
}: {
  property: Property;
  isSaved: boolean;
  isVisible: boolean;
  delay: number;
  onToggleSave: (property: Property) => void;
}) {
  const coverImage =
    (Array.isArray(property.images) && property.images[0]) ||
    property.image ||
    "/images/canadian-wooden-house.jpg";

  return (
    <ClipWipeFrame
      direction="bottom"
      active={isVisible}
      delay={delay}
      duration={0.85}
      scaleFrom={1.04}
      className="h-full"
      innerClassName="flex h-full flex-col"
    >
      <article className="group flex h-full flex-col">
        <div className="relative overflow-hidden rounded-xs bg-white/5">
          <Link
            href={`/properties/${property.id}`}
            className="relative block aspect-[16/10] w-full overflow-hidden focus-visible:ring-2 focus-visible:ring-[#f0c446] focus-visible:outline-none"
          >
            <Image
              src={coverImage}
              alt={property.title}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 35vw"
              unoptimized={
                coverImage.startsWith("data:") || coverImage.startsWith("blob:")
              }
              className="arch-media-zoom object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/45 via-transparent to-transparent"
            />
          </Link>

          <SaveResidenceButton
            title={property.title}
            isSaved={isSaved}
            onToggle={() => onToggleSave(property)}
            className="absolute top-3.5 right-3.5 z-10"
          />

          <span className="pointer-events-none absolute top-3.5 left-3.5 z-10 rounded-full border border-white/20 bg-black/45 px-2.5 py-1 text-[10.5px] font-medium tracking-wide text-[#f5f4f0] uppercase backdrop-blur-sm">
            {property.purpose === "rent" ? "For Lease" : "For Sale"}
          </span>
        </div>

        <div className="flex flex-1 flex-col justify-between border-b border-white/15 pt-3.5 pb-4">
          <div className="space-y-1">
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="truncate font-heading text-xl font-normal tracking-[-0.015em] text-[#f5f4f0] transition-colors group-hover:text-[#f0c446] sm:text-2xl">
                <Link href={`/properties/${property.id}`}>
                  {property.title}
                </Link>
              </h3>
              <span className="shrink-0 text-sm font-medium text-[#f0c446] tabular-nums">
                {property.formattedPrice}
              </span>
            </div>
            <p className="truncate text-xs text-[#a8a69e]">
              {property.location}
            </p>
          </div>

          <div className="mt-3 flex items-center justify-between gap-4 text-xs text-[#a8a69e]">
            <span className="tabular-nums">
              {property.bhk} BHK · {property.homeAreaSqM} m²
            </span>
            <Link
              href={`/properties/${property.id}`}
              className="arch-arrow-trigger inline-flex items-center gap-1.5 font-medium text-[#f5f4f0] transition-colors hover:text-[#f0c446]"
            >
              <span>View residence</span>
              <ArrowUpRight className="arch-arrow-icon size-3.5" />
            </Link>
          </div>
        </div>
      </article>
    </ClipWipeFrame>
  );
}
