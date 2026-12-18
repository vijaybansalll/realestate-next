"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { useProperties } from "@/hooks";
import { useVisitorPreferences } from "@/lib/visitor-preferences";
import { getListingTimestamps } from "@/lib/freshness";
import type { Property } from "@/types";

export interface RecentlyUpdatedSectionProps {
  properties?: Property[];
}

export function RecentlyUpdatedSection({
  properties: externalProperties,
}: RecentlyUpdatedSectionProps) {
  const { previousVisitAt } = useVisitorPreferences();
  const { properties } = useProperties({
    externalProperties,
    enabled: Boolean(previousVisitAt),
    refreshOnFocus: true,
  });

  const updatedSinceVisit = useMemo(() => {
    if (!previousVisitAt || properties.length === 0) return [];
    const prevMs = new Date(previousVisitAt).getTime();
    return [...properties]
      .filter((prop) => {
        const { createdAt, updatedAt } = getListingTimestamps(prop);
        const ts = new Date(updatedAt || createdAt).getTime();
        return Number.isNaN(prevMs) ? true : ts >= prevMs;
      })
      .sort((a, b) => {
        const ta = new Date(
          getListingTimestamps(a).updatedAt
        ).getTime();
        const tb = new Date(
          getListingTimestamps(b).updatedAt
        ).getTime();
        return tb - ta;
      })
      .slice(0, 3);
  }, [previousVisitAt, properties]);

  if (updatedSinceVisit.length === 0) return null;

  return (
    <section
      aria-label="Recently added and updated listings"
      className="my-8 rounded-[6px] border border-border bg-card p-5"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="size-4 text-foreground" />
          <h2 className="font-heading text-lg font-normal text-foreground sm:text-xl">
            Recently Added &amp; Updated
          </h2>
        </div>
        <span className="text-[11px] text-muted-foreground">
          Fresh price, status &amp; listing updates since your last visit
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {updatedSinceVisit.map((prop) => {
          const { createdAt, updatedAt } = getListingTimestamps(prop);
          const isNew = createdAt === updatedAt;
          return (
            <Link
              key={prop.id}
              href={`/properties/${prop.id}`}
              className="group flex items-center justify-between gap-3 rounded-lg border border-border/80 bg-background p-3 transition-colors hover:border-accent"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="rounded-lg bg-accent/15 px-1.5 py-0.5 text-[10px] font-semibold text-accent uppercase">
                    {isNew ? "Added" : "Updated"}
                  </span>
                  <span className="truncate text-[11px] text-muted-foreground">
                    {prop.location}
                  </span>
                </div>
                <p className="mt-1 truncate text-xs font-medium text-foreground group-hover:underline">
                  {prop.title}
                </p>
                <p className="text-[11px] font-semibold text-accent">
                  {prop.formattedPrice}
                </p>
              </div>
              <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground" />
            </Link>
          );
        })}
      </div>
    </section>
  );
}
