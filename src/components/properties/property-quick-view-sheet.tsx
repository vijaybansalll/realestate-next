"use client";

import Image from "next/image";
import Link from "next/link";
import { MapPin, ArrowUpRight } from "lucide-react";
import type { Property } from "@/types";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  MorphLabel,
  MorphNumber,
  MorphText,
} from "@/components/motion/morph-text";

interface PropertyQuickViewSheetProps {
  property: Property | null;
  onClose: () => void;
  onInquire: (property: Property) => void;
}

export function PropertyQuickViewSheet({
  property,
  onClose,
  onInquire,
}: PropertyQuickViewSheetProps) {
  if (!property) {
    return (
      <Sheet open={false} onOpenChange={(open) => !open && onClose()}>
        <SheetContent side="right" className="hidden" />
      </Sheet>
    );
  }

  const coverImage =
    property.image ||
    property.images?.[0] ||
    "/images/estates/canyon-ridge-estate.jpg";

  return (
    <Sheet open={Boolean(property)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="flex h-dvh w-full max-w-full flex-col justify-between overflow-y-auto border-l border-border bg-popover p-6 text-popover-foreground sm:max-w-md"
      >
        <div className="space-y-5">
          <SheetHeader className="p-0 pr-8 text-left">
            <span className="text-xs font-medium text-muted-foreground">
              <MorphLabel>
                {property.purpose === "buy"
                  ? "For Acquisition"
                  : "Private Lease"}
              </MorphLabel>{" "}
              - <span className="capitalize">{property.type}</span>
            </span>
            <SheetTitle className="mt-1 font-heading text-2xl leading-snug font-normal">
              <MorphText>{property.title}</MorphText>
            </SheetTitle>
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <MapPin className="size-3.5 shrink-0 text-muted-foreground" />
              <span>{property.location}</span>
            </p>
          </SheetHeader>

          {/* Near-Square Cover Image */}
          <div className="relative aspect-4/3 w-full overflow-hidden rounded-lg bg-muted">
            <Image
              src={coverImage}
              alt={property.title}
              fill
              unoptimized={
                coverImage.startsWith("data:") || coverImage.startsWith("blob:")
              }
              sizes="(max-width: 640px) 100vw, 420px"
              className="object-cover"
            />
          </div>

          {/* Concise Price & Key Metrics */}
          <div className="flex items-baseline justify-between border-b border-border pb-4">
            <span className="text-2xl font-medium tracking-tight text-foreground">
              <MorphNumber>{property.formattedPrice}</MorphNumber>
            </span>
            <span className="text-xs font-medium text-muted-foreground">
              <MorphNumber>{property.bhk}</MorphNumber> BHK -{" "}
              <MorphNumber>{property.homeAreaSqM}</MorphNumber> m²
            </span>
          </div>

          {/* Short Summary */}
          {property.description && (
            <p className="line-clamp-4 text-sm leading-relaxed text-muted-foreground">
              {property.description}
            </p>
          )}
        </div>

        {/* Focused CTA Hierarchy: 1 Primary Link + Quiet Text Action */}
        <div className="mt-8 space-y-3 border-t border-border pt-5">
          <Button
            variant="primary"
            size="lg"
            render={<Link href={`/properties/${property.id}`} />}
            onClick={onClose}
            className="min-h-11 w-full gap-1.5 text-xs font-semibold"
          >
            <span>View Full Listing</span>
            <ArrowUpRight className="size-4" />
          </Button>
          <button
            type="button"
            onClick={() => {
              const target = property;
              onClose();
              onInquire(target);
            }}
            className="block w-full cursor-pointer py-1.5 text-center text-xs font-medium text-muted-foreground underline-offset-4 hover:text-accent hover:underline"
          >
            Or request a private viewing
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
