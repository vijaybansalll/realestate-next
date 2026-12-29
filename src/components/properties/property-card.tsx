"use client";

import { memo, useMemo } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { MapPin, Bookmark, ShieldCheck, ArrowUpRight } from "lucide-react";
import { MOTION_SPRING, MotionParallax } from "@/components/motion/reveal";
import type { Property } from "@/types";
import { toast } from "@/components/ui/sonner";
import { useVisitorPreferences } from "@/lib/visitor-preferences";
import { cn } from "@/lib/utils";
import { PropertyImageCarousel } from "./property-image-carousel";

interface PropertyCardProps {
  property: Property;
  onInquire?: (property: Property) => void;
  onQuickView?: (property: Property) => void;
  className?: string;
  enableImageDrag?: boolean;
  priority?: boolean;
  parallax?: boolean;
  matchReasons?: string[];
}

export const PropertyCard = memo(function PropertyCard({
  property,
  className,
  enableImageDrag = true,
  priority = false,
  parallax = false,
  matchReasons,
}: PropertyCardProps) {
  const { savedIds, toggleSaved } = useVisitorPreferences();
  const isSaved = savedIds.includes(property.id);

  const handleToggleSave = () => {
    const res = toggleSaved(property.id);
    toast(res.saved ? "Saved to shortlist" : "Removed from saved homes", {
      description: property.title,
    });
  };

  const images = useMemo(() => {
    if (property.images && property.images.length > 0) {
      return property.images;
    }
    return property.image ? [property.image] : [];
  }, [property.images, property.image]);

  return (
    <article
      className={cn(
        "group flex h-full flex-col transition-colors duration-200",
        className
      )}
    >
      {/* Full-bleed image leads; actions sit directly on the photograph. */}
      <div className="relative">
        <Link
          href={`/properties/${property.id}`}
          className="block overflow-hidden rounded-xs border border-border/75 bg-muted transition-colors duration-300 group-hover:border-foreground/35 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
        >
          <motion.div
            whileHover={{ scale: 1.045 }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            className="w-full"
          >
            {parallax ? (
              <MotionParallax
                yRange={[-18, 18]}
                scaleRange={[1.1, 1.1]}
                className="w-full"
              >
                <PropertyImageCarousel
                  images={images}
                  alt={property.title}
                  aspectRatio="aspect-4/3"
                  autoPlay={false}
                  showArrows={true}
                  showDots={false}
                  showCounter={false}
                  enableDrag={enableImageDrag}
                  priority={priority}
                />
              </MotionParallax>
            ) : (
              <PropertyImageCarousel
                images={images}
                alt={property.title}
                aspectRatio="aspect-4/3"
                autoPlay={false}
                showArrows={true}
                showDots={false}
                showCounter={false}
                enableDrag={enableImageDrag}
                priority={priority}
              />
            )}
          </motion.div>
        </Link>

        {property.verified && (
          <div className="pointer-events-none absolute top-3 left-3 z-20">
            <span className="inline-flex items-center gap-1 rounded-full border border-image-overlay-foreground/15 bg-image-overlay/85 px-2.5 py-1 text-[10px] font-medium tracking-wide text-image-overlay-foreground shadow-sm backdrop-blur-md">
              <ShieldCheck className="size-3 text-accent" />
              Verified
            </span>
          </div>
        )}

        <motion.button
          type="button"
          whileTap={{ scale: 0.86 }}
          transition={MOTION_SPRING}
          onClick={handleToggleSave}
          aria-label={
            isSaved
              ? `Remove ${property.title} from saved homes`
              : `Save ${property.title}`
          }
          title={isSaved ? "Saved" : "Save residence"}
          className={cn(
            "absolute top-3 right-3 z-20 flex size-9 cursor-pointer items-center justify-center rounded-full border border-border/75 bg-background/85 text-muted-foreground shadow-sm backdrop-blur-md transition-all hover:border-accent/50 hover:text-accent",
            isSaved && "border-accent/40 text-accent"
          )}
        >
          <Bookmark className={cn("size-4", isSaved && "fill-current")} />
        </motion.button>
      </div>

      {/* Editorial details stay open on the page, without a raised card. */}
      <div className="flex flex-1 flex-col justify-between pt-5">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3 text-[10px] font-medium tracking-[0.16em] text-muted-foreground uppercase">
            <span>
              {property.purpose === "buy" ? "For acquisition" : "Private lease"}
              {property.type ? ` - ${property.type}` : ""}
            </span>
            <span className="shrink-0 font-heading text-lg font-normal tracking-[-0.015em] text-accent normal-case tabular-nums sm:text-xl">
              {property.formattedPrice}
            </span>
          </div>

          <div className="space-y-1">
            <h3
              className="line-clamp-1 font-heading text-2xl font-normal text-foreground transition-colors group-hover:text-accent"
              title={property.title}
            >
              <Link href={`/properties/${property.id}`}>{property.title}</Link>
            </h3>
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <MapPin className="size-3.5 shrink-0 text-muted-foreground" />
              <span className="truncate">{property.location}</span>
            </p>
            {matchReasons && matchReasons.length > 0 && (
              <p className="truncate pt-1 text-[11px] text-muted-foreground">
                {matchReasons[0]}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-border/70 pt-3 text-xs text-muted-foreground">
            <span>{property.bhk} BHK</span>
            <span>{property.homeAreaSqM} m²</span>
          </div>
        </div>

        <div className="mt-5">
          <Link
            href={`/properties/${property.id}`}
            className="inline-flex"
          >
            <motion.span
              initial="rest"
              whileHover="hover"
              whileFocus="hover"
              className="relative inline-flex items-center gap-2 pb-1 text-xs font-medium tracking-wide text-foreground hover:text-accent"
            >
              <span>View Residence</span>
              <motion.span
                variants={{
                  rest: { x: 0, y: 0 },
                  hover: { x: 3, y: -3, transition: { duration: 0.18, ease: [0.22, 1, 0.36, 1] } },
                }}
                className="inline-flex"
              >
                <ArrowUpRight className="size-3.5" />
              </motion.span>
              <motion.span
                aria-hidden="true"
                variants={{
                  rest: { backgroundColor: "var(--accent)" },
                  hover: { backgroundColor: "currentColor", transition: { duration: 0.18 } },
                }}
                className="pointer-events-none absolute right-0 bottom-0 left-0 h-px bg-accent"
              />
            </motion.span>
          </Link>
        </div>
      </div>
    </article>
  );
});

export default PropertyCard;
