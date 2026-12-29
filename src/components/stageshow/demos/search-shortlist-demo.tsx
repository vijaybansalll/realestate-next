"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, Heart, MapPin, Search } from "lucide-react";
import { useProperties } from "@/hooks";
import { extractRegionLabel } from "@/lib/geo";
import { cn } from "@/lib/utils";
import { MorphLabel, MorphNumber } from "@/components/motion/morph-text";

const STAGE_EASE = [0.25, 0.8, 0.25, 1] as const;

export function SearchShortlistDemo() {
  const { properties } = useProperties({ refreshOnFocus: true });
  const prefersReducedMotion = useReducedMotion();

  const listings = useMemo(() => {
    if (properties.length >= 3) {
      return properties.slice(0, 3).map((p) => ({
        id: p.id,
        title: p.title,
        region: extractRegionLabel(p.location) || "Ontario",
        price: p.formattedPrice,
        image:
          (Array.isArray(p.images) && p.images[0]) ||
          p.image ||
          "/images/canadian-wooden-house.jpg",
      }));
    }
    return [
      {
        id: "demo-1",
        title: "Cedar Point Residence",
        region: "Muskoka, ON",
        price: "$6,450,000",
        image: "/images/canadian-wooden-house.jpg",
      },
      {
        id: "demo-2",
        title: "Rosedale Glass Pavilion",
        region: "Toronto, ON",
        price: "$4,890,000",
        image: "/images/canadian-wooden-house.jpg",
      },
      {
        id: "demo-3",
        title: "West Vancouver Bluff",
        region: "Vancouver, BC",
        price: "$8,200,000",
        image: "/images/canadian-wooden-house.jpg",
      },
    ];
  }, [properties]);

  const targetItem = listings[0];
  const queryWord = useMemo(() => {
    const word = targetItem.region.split(",")[0]?.trim();
    return word && word.length >= 3 ? word : "Muskoka";
  }, [targetItem.region]);

  const [typedLen, setTypedLen] = useState(0);
  const [focused, setFocused] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [manualQuery, setManualQuery] = useState<string | null>(null);

  useEffect(() => {
    if (prefersReducedMotion || manualQuery !== null) return;

    let cancelled = false;
    const timers: number[] = [];
    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        const id = window.setTimeout(resolve, ms);
        timers.push(id);
      });

    const runLoop = async () => {
      while (!cancelled) {
        setTypedLen(0);
        setFocused(false);
        setSavedId(null);
        await wait(1100);
        if (cancelled) break;

        setFocused(true);
        for (let i = 1; i <= queryWord.length; i++) {
          setTypedLen(i);
          await wait(95);
          if (cancelled) break;
        }
        if (cancelled) break;

        setFocused(false);
        await wait(550);
        if (cancelled) break;

        setSavedId(targetItem.id);
        await wait(2200);
        if (cancelled) break;
      }
    };

    runLoop();

    return () => {
      cancelled = true;
      for (const id of timers) window.clearTimeout(id);
    };
  }, [manualQuery, prefersReducedMotion, queryWord, targetItem.id]);

  const activeQuery =
    manualQuery !== null ? manualQuery : queryWord.slice(0, typedLen);

  const visibleListings = useMemo(() => {
    const q = activeQuery.trim().toLowerCase();
    if (!q) return listings;
    return listings.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.region.toLowerCase().includes(q)
    );
  }, [activeQuery, listings]);

  return (
    <div
      aria-label="Client search and filter demo with multiple property cards"
      className="relative flex h-full min-h-[290px] w-full flex-col overflow-hidden bg-secondary/55 p-3.5 sm:p-4 dark:bg-muted/35"
    >
      {/* Interactive Search Input */}
      <div
        className={cn(
          "mb-3 flex h-9 shrink-0 items-center gap-2 rounded-[7px] border bg-card px-3 text-xs transition-all",
          focused ? "border-accent ring-3 ring-accent/15" : "border-border"
        )}
      >
        <Search className="size-3.5 shrink-0 text-accent" />
        <input
          type="text"
          value={activeQuery}
          onChange={(e) => setManualQuery(e.target.value)}
          placeholder="Search city or residence…"
          aria-label="Try searching residences"
          className="h-full min-w-0 flex-1 bg-transparent font-medium text-foreground placeholder:font-normal placeholder:text-muted-foreground focus:outline-none"
        />
        <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-muted-foreground tabular-nums">
          <MorphNumber>{visibleListings.length}</MorphNumber> found
        </span>
      </div>

      {/* Multiple Property Cards Filtering Live */}
      <div className="flex flex-1 flex-col gap-2 overflow-hidden">
        <AnimatePresence initial={false}>
          {visibleListings.map((item) => {
            const isSaved = savedId === item.id;
            const isMatch = activeQuery.trim().length > 0;
            return (
              <motion.div
                layout
                key={item.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.24, ease: STAGE_EASE }}
                className={cn(
                  "flex items-center gap-2.5 rounded-[7px] border bg-card p-2 shadow-xs transition-colors",
                  isMatch ? "border-accent/60" : "border-border"
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.image}
                  alt={item.title}
                  className="h-11 w-12 shrink-0 rounded-[5px] object-cover sm:h-12 sm:w-14"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-foreground">
                    {item.title}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 truncate text-[10.5px] text-muted-foreground">
                    <MapPin className="size-2.5 shrink-0 text-accent" />
                    <span className="truncate">{item.region}</span>
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className="text-[11px] font-medium text-foreground tabular-nums">
                    {item.price}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSavedId((prev) => (prev === item.id ? null : item.id))
                    }
                    className={cn(
                      "inline-flex h-5 cursor-pointer items-center gap-1 rounded-full px-2 text-[9.5px] font-medium transition-colors",
                      isSaved
                        ? "bg-accent text-accent-foreground"
                        : "bg-secondary text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {isSaved ? (
                      <Check className="size-2.5" />
                    ) : (
                      <Heart className="size-2.5" />
                    )}
                    <MorphLabel>{isSaved ? "Saved" : "Save"}</MorphLabel>
                  </button>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {visibleListings.length === 0 && (
          <div className="flex flex-1 items-center justify-center rounded-[7px] border border-dashed border-border text-xs text-muted-foreground">
            No matching residences
          </div>
        )}
      </div>
    </div>
  );
}
