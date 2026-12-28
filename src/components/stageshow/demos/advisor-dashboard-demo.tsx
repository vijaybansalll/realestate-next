"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, Share2, Sparkles } from "lucide-react";
import { useProperties } from "@/hooks";
import { extractRegionLabel } from "@/lib/geo";
import { cn } from "@/lib/utils";

const STAGE_EASE = [0.25, 0.8, 0.25, 1] as const;

export function AdvisorDashboardDemo() {
  const { properties } = useProperties({ refreshOnFocus: true });
  const prefersReducedMotion = useReducedMotion();
  const [activeRow, setActiveRow] = useState(0);
  const [shared, setShared] = useState(false);

  const compared = useMemo(() => {
    if (properties.length >= 2) {
      return properties.slice(0, 2).map((p) => ({
        id: p.id,
        title: p.title,
        region: extractRegionLabel(p.location) || "Ontario",
        price: p.formattedPrice,
        beds: `${p.bhk} BHK`,
        area: `${p.homeAreaSqM} m²`,
        style: p.purpose === "rent" ? "For Lease" : "For Sale",
      }));
    }
    return [
      {
        id: "cmp-1",
        title: "Cedar Point Residence",
        region: "Muskoka, ON",
        price: "$6,450,000",
        beds: "5 BHK",
        area: "510 m²",
        style: "For Sale",
      },
      {
        id: "cmp-2",
        title: "Rosedale Glass Pavilion",
        region: "Toronto, ON",
        price: "$4,890,000",
        beds: "4 BHK",
        area: "420 m²",
        style: "For Sale",
      },
    ];
  }, [properties]);

  const rows = [
    { label: "Price", a: compared[0].price, b: compared[1].price, highlight: 0 },
    { label: "Region", a: compared[0].region, b: compared[1].region, highlight: 1 },
    { label: "Bedrooms", a: compared[0].beds, b: compared[1].beds, highlight: 0 },
    { label: "Area", a: compared[0].area, b: compared[1].area, highlight: 0 },
    { label: "Offering", a: compared[0].style, b: compared[1].style, highlight: 1 },
  ];

  useEffect(() => {
    if (prefersReducedMotion) return;

    let cancelled = false;
    const timers: number[] = [];
    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        const id = window.setTimeout(resolve, ms);
        timers.push(id);
      });

    const runLoop = async () => {
      while (!cancelled) {
        setShared(false);
        for (let i = 0; i < rows.length; i++) {
          setActiveRow(i);
          await wait(950);
          if (cancelled) break;
        }
        if (cancelled) break;

        setShared(true);
        await wait(2200);
        if (cancelled) break;
      }
    };

    runLoop();

    return () => {
      cancelled = true;
      for (const id of timers) window.clearTimeout(id);
    };
  }, [prefersReducedMotion, rows.length]);

  const handleShare = () => {
    setShared(true);
    window.setTimeout(() => setShared(false), 2400);
  };

  return (
    <div
      aria-label="Animated side-by-side saved home comparison with one-click shortlist sharing"
      className="relative h-full min-h-[340px] w-full overflow-hidden bg-secondary/55 px-4 pt-4 sm:px-5 sm:pt-5 dark:bg-muted/35"
    >
      <div className="flex h-full flex-col overflow-hidden rounded-t-[10px] border border-b-0 border-border bg-card shadow-[0_20px_48px_-20px_rgba(11,11,10,0.18)] dark:shadow-[0_28px_64px_-20px_rgba(0,0,0,0.65)]">
        {/* Chrome */}
        <div className="flex h-[34px] shrink-0 items-center gap-2 border-b border-border bg-secondary/70 px-3">
          <div className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-foreground/15" />
            <span className="size-2.5 rounded-full bg-foreground/15" />
            <span className="size-2.5 rounded-full bg-foreground/15" />
          </div>
          <div className="mx-auto flex h-5 items-center justify-center rounded-full bg-background/85 px-3 text-[10.5px] font-medium text-muted-foreground">
            cnestates.ca/saved
          </div>
          <div className="w-9" />
        </div>

        <div className="flex flex-1 flex-col p-3.5 sm:p-4">
          {/* Header + Share Button */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-accent" />
              <span className="text-xs font-medium tracking-[0.04em] text-foreground uppercase">
                Shortlist Compare
              </span>
            </div>

            <motion.button
              type="button"
              onClick={handleShare}
              animate={shared ? { scale: [1, 0.94, 1] } : { scale: 1 }}
              transition={{ duration: 0.24 }}
              className={cn(
                "inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-[5px] px-3 text-[11.5px] font-medium transition-colors duration-200",
                shared
                  ? "bg-accent text-accent-foreground"
                  : "border border-border bg-background text-foreground hover:border-accent"
              )}
            >
              <AnimatePresence mode="wait" initial={false}>
                {shared ? (
                  <motion.span
                    key="copied"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18 }}
                    className="inline-flex items-center gap-1.5"
                  >
                    <Check className="size-3.5" />
                    Link copied
                  </motion.span>
                ) : (
                  <motion.span
                    key="share"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18 }}
                    className="inline-flex items-center gap-1.5"
                  >
                    <Share2 className="size-3" />
                    Share
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          </div>

          {/* Animated Comparison Table */}
          <div className="mt-3 overflow-hidden rounded-[6px] border border-border bg-background">
            <div className="grid grid-cols-12 gap-2 border-b border-border bg-secondary/50 px-2.5 py-2 text-[10px] font-medium sm:px-3 sm:text-[11px]">
              <span className="col-span-3 text-muted-foreground">Spec</span>
              <span className="col-span-4.5 min-w-0 truncate text-foreground">
                {compared[0].title}
              </span>
              <span className="col-span-4.5 min-w-0 truncate text-muted-foreground">
                {compared[1].title}
              </span>
            </div>

            <div className="relative divide-y divide-border/70">
              {rows.map((row, idx) => {
                const isActive = activeRow === idx;
                return (
                  <div
                    key={row.label}
                    onPointerEnter={() => setActiveRow(idx)}
                    className="relative grid grid-cols-12 items-center gap-2 px-2.5 py-2.5 text-[11px] sm:px-3 sm:text-xs"
                  >
                    {isActive && (
                      <motion.span
                        layoutId={
                          prefersReducedMotion ? undefined : "cn-compare-spotlight"
                        }
                        transition={{ duration: 0.36, ease: STAGE_EASE }}
                        aria-hidden="true"
                        className="absolute inset-0 bg-accent/12"
                      />
                    )}
                    {isActive && (
                      <motion.span
                        layoutId={
                          prefersReducedMotion ? undefined : "cn-compare-bar"
                        }
                        transition={{ duration: 0.36, ease: STAGE_EASE }}
                        aria-hidden="true"
                        className="absolute inset-y-1 left-0 w-[2px] bg-accent"
                      />
                    )}

                    <span
                      className={cn(
                        "relative z-10 col-span-3 text-[11px] transition-colors",
                        isActive
                          ? "font-medium text-foreground"
                          : "text-muted-foreground"
                      )}
                    >
                      {row.label}
                    </span>

                    <span className="relative z-10 col-span-4.5 flex items-center gap-1.5 truncate font-medium text-foreground tabular-nums">
                      <span className="truncate">{row.a}</span>
                      {isActive && row.highlight === 0 && (
                        <Sparkles className="size-3 shrink-0 text-accent" />
                      )}
                    </span>

                    <span
                      className={cn(
                        "relative z-10 col-span-4.5 flex items-center gap-1.5 truncate tabular-nums transition-colors",
                        isActive
                          ? "font-medium text-foreground"
                          : "text-muted-foreground"
                      )}
                    >
                      <span className="truncate">{row.b}</span>
                      {isActive && row.highlight === 1 && (
                        <Sparkles className="size-3 shrink-0 text-accent" />
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Floating Link Shared confirmation pill */}
      <AnimatePresence>
        {shared && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.28, ease: STAGE_EASE }}
            className="pointer-events-none absolute right-7 bottom-7 flex items-center gap-2 rounded-full bg-accent px-3.5 py-1.5 text-[11px] font-medium text-accent-foreground shadow-lg"
          >
            <Check className="size-3" />
            <span>Shortlist link ready to share</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
