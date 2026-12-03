"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { GitCompareArrows, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ALL_PROPERTIES } from "@/data/properties";
import { fetchProperties, getInitialProperties } from "@/lib/supabase";
import { useVisitorPreferences } from "@/lib/visitor-preferences";
import type { Property } from "@/types";

export function CompareTrayBar() {
  const { compareIds, removeCompare, clearCompare } = useVisitorPreferences();
  const [properties, setProperties] = useState<Property[]>(ALL_PROPERTIES);

  useEffect(() => {
    if (compareIds.length === 0) return;
    let mounted = true;
    Promise.resolve().then(() => {
      const cached = getInitialProperties();
      if (mounted && cached.length > 0) {
        setProperties(cached);
      }
    });
    fetchProperties().then((res) => {
      if (mounted && res.data.length > 0) {
        setProperties(res.data);
      }
    });
    return () => {
      mounted = false;
    };
  }, [compareIds.length]);

  if (compareIds.length === 0) return null;

  const selected = compareIds
    .map((id) => properties.find((p) => p.id === id))
    .filter((p): p is Property => Boolean(p));

  if (selected.length === 0) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-16 z-40 flex justify-center px-4 md:bottom-4">
      <div className="pointer-events-auto flex w-full max-w-2xl flex-wrap items-center justify-between gap-3 rounded-[4px] border border-border bg-card/95 px-4 py-3 shadow-lg backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground">
            <GitCompareArrows className="size-4 text-accent" />
            Compare ({selected.length}/4)
          </span>

          <div className="flex flex-wrap items-center gap-1.5">
            {selected.map((prop) => (
              <span
                key={prop.id}
                className="inline-flex items-center gap-1.5 rounded-[4px] border border-border bg-secondary/50 py-0.5 pr-1.5 pl-1 text-[11px] font-medium text-foreground"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={prop.image}
                  alt={prop.title}
                  className="size-5 rounded-full object-cover"
                />
                <span className="max-w-[110px] truncate">{prop.title}</span>
                <button
                  type="button"
                  onClick={() => removeCompare(prop.id)}
                  aria-label={`Remove ${prop.title} from comparison`}
                  className="cursor-pointer rounded-full p-0.5 text-neutral-500 hover:bg-neutral-200 hover:text-neutral-900 dark:hover:bg-neutral-700 dark:hover:text-white"
                >
                  <X className="size-3" />
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={clearCompare}
            className="cursor-pointer text-xs font-medium text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
          >
            Clear
          </button>
          <Button
            size="sm"
            variant="primary"
            render={<Link href="/compare" />}
            className="h-8 text-xs font-semibold"
          >
            Compare Side-by-Side
          </Button>
        </div>
      </div>
    </div>
  );
}

export default CompareTrayBar;
