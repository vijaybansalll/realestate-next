"use client";

import { useEffect, useState } from "react";
import { ShieldCheck, Clock } from "lucide-react";
import type { Property } from "@/types";
import {
  evaluateListingFreshness,
  type ListingFreshnessSummary,
} from "@/lib/freshness";

export function PropertyVerifiedBadge({
  verified,
  note,
  compact = false,
}: {
  verified?: boolean;
  note?: string;
  compact?: boolean;
}) {
  if (!verified) return null;

  return (
    <span
      title={note || "Ownership and property documentation verified by Villa Lumina"}
      className={
        compact
          ? "inline-flex items-center gap-1 rounded-full bg-image-overlay/80 px-2.5 py-0.5 text-[10px] font-medium text-image-overlay-foreground backdrop-blur-sm"
          : "inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-medium text-foreground"
      }
    >
      <ShieldCheck className="size-3 shrink-0 text-accent" />
      <span>{note?.trim() || "Verified"}</span>
    </span>
  );
}

export function PropertyFreshnessPill({ property }: { property: Property }) {
  const [freshness, setFreshness] = useState<ListingFreshnessSummary | null>(
    null
  );

  useEffect(() => {
    let mounted = true;
    Promise.resolve().then(() => {
      if (mounted) {
        setFreshness(evaluateListingFreshness(property, Date.now()));
      }
    });
    return () => {
      mounted = false;
    };
  }, [property]);

  if (!freshness) return null;

  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-white/80 px-2.5 py-1 text-[11px] font-medium text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900/80 dark:text-neutral-300">
      <Clock className="size-3 text-amber-500" />
      {freshness.badgeLabel}
    </span>
  );
}
