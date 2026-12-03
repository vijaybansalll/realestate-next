"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Clock, MapPin } from "lucide-react";
import { ALL_PROPERTIES } from "@/data/properties";
import { fetchProperties, getInitialProperties } from "@/lib/supabase";
import { useVisitorPreferences } from "@/lib/visitor-preferences";
import type { Property } from "@/types";

export interface RecentlyViewedSectionProps {
  excludePropertyId?: string;
  properties?: Property[];
}

export function RecentlyViewedSection({
  excludePropertyId,
  properties: externalProperties,
}: RecentlyViewedSectionProps) {
  const { recentIds } = useVisitorPreferences();
  const [internalProperties, setInternalProperties] =
    useState<Property[]>(ALL_PROPERTIES);

  useEffect(() => {
    if (externalProperties) return;
    let mounted = true;
    Promise.resolve().then(() => {
      const cached = getInitialProperties();
      if (mounted && cached.length > 0) {
        setInternalProperties(cached);
      }
    });
    fetchProperties().then((res) => {
      if (mounted && res.data.length > 0) {
        setInternalProperties(res.data);
      }
    });
    return () => {
      mounted = false;
    };
  }, [externalProperties]);

  const source = externalProperties ?? internalProperties;
  const visibleIds = recentIds.filter((id) => id !== excludePropertyId);

  const recentProperties = visibleIds
    .map((id) => source.find((p) => p.id === id))
    .filter((p): p is Property => Boolean(p))
    .slice(0, 4);

  if (recentProperties.length === 0) return null;

  return (
    <section className="mt-14 border-t border-border pt-10">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase">
            <Clock className="size-3.5 text-accent" />
            Session History
          </span>
          <h2 className="mt-1 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            Recently Viewed Estates
          </h2>
        </div>
        <Link
          href="/saved"
          className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground hover:underline"
        >
          View Saved List →
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {recentProperties.map((prop) => (
          <Link
            key={prop.id}
            href={`/properties/${prop.id}`}
            className="group overflow-hidden rounded-[2px] border border-border bg-card transition-colors hover:border-foreground/30"
          >
            <div className="relative aspect-[4/3] overflow-hidden bg-secondary">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={prop.image}
                alt={prop.title}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <span className="absolute bottom-2 left-2 rounded-[2px] bg-image-overlay/85 px-2 py-0.5 text-xs font-semibold text-image-overlay-foreground backdrop-blur-xs">
                {prop.formattedPrice}
              </span>
            </div>
            <div className="p-3.5">
              <h3 className="truncate text-sm font-semibold text-foreground transition-colors group-hover:text-muted-foreground">
                {prop.title}
              </h3>
              <p className="mt-1 flex items-center gap-1 truncate text-xs text-muted-foreground">
                <MapPin className="size-3 shrink-0" />
                <span className="truncate">{prop.location}</span>
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

export default RecentlyViewedSection;
