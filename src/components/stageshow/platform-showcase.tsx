"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArchArrow, ArchLink } from "@/components/motion/arch-interactions";
import { ArrowUpRight, Bell, Check, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { SearchShortlistDemo } from "./demos/search-shortlist-demo";
import { ViewingBookingDemo } from "./demos/viewing-booking-demo";
import { AdvisorDashboardDemo } from "./demos/advisor-dashboard-demo";

const BENTO_EASE = [0.22, 1, 0.36, 1] as const;

const MAP_PINS = [
  {
    label: "Muskoka",
    property: "Cedar Point Residence",
    price: "$6.45M",
    top: "26%",
    left: "30%",
  },
  {
    label: "Toronto",
    property: "Rosedale Glass Pavilion",
    price: "$4.89M",
    top: "52%",
    left: "62%",
  },
  {
    label: "Vancouver",
    property: "West Vancouver Bluff",
    price: "$8.20M",
    top: "30%",
    left: "74%",
  },
  {
    label: "Montréal",
    property: "Mount Royal Residence",
    price: "$5.40M",
    top: "66%",
    left: "32%",
  },
] as const;

const ALERT_ITEMS = [
  {
    title: "New waterfront match",
    meta: "Muskoka · Under $6.5M",
    tag: "New",
    time: "2m ago",
  },
  {
    title: "Price update",
    meta: "Rosedale Pavilion · Toronto",
    tag: "Updated",
    time: "18m ago",
  },
  {
    title: "Open house added",
    meta: "West Vancouver · Sat 2 PM",
    tag: "Tour",
    time: "1h ago",
  },
] as const;

function LiveMapTile() {
  const reducedMotion = Boolean(useReducedMotion());
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (reducedMotion) return;
    const id = window.setInterval(() => {
      setActive((prev) => (prev + 1) % MAP_PINS.length);
    }, 2600);
    return () => window.clearInterval(id);
  }, [reducedMotion]);

  const pin = MAP_PINS[active];

  return (
    <div className="relative flex flex-1 flex-col justify-between overflow-hidden bg-secondary/55 p-4 dark:bg-muted/35">
      {/* Architectural SVG Map Background (waterway + roads + parks) */}
      <svg
        viewBox="0 0 400 280"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-90"
      >
        {/* Subtle park blocks */}
        <rect x="28" y="34" width="66" height="44" rx="4" className="fill-[#dde2d4] dark:fill-[#1d221c]" />
        <rect x="260" y="150" width="84" height="58" rx="4" className="fill-[#dde2d4] dark:fill-[#1d221c]" />
        <rect x="130" y="196" width="54" height="42" rx="4" className="fill-[#dde2d4] dark:fill-[#1d221c]" />

        {/* Waterway / lake curve */}
        <path
          d="M-20,210 C60,180 120,240 210,195 C290,155 340,205 420,170 L420,300 L-20,300 Z"
          className="fill-[#d4dee6] dark:fill-[#152028]"
        />
        <path
          d="M170,-10 C190,60 155,110 210,195"
          fill="none"
          strokeWidth="12"
          className="stroke-[#d4dee6] dark:stroke-[#152028]"
        />

        {/* Minor street grid */}
        <g className="stroke-white/75 dark:stroke-white/8" strokeWidth="1.5" fill="none">
          <path d="M0,60 L400,60 M0,115 L400,115 M0,165 L400,165" />
          <path d="M70,0 L70,280 M145,0 L145,280 M230,0 L230,280 M320,0 L320,280" />
        </g>

        {/* Major arterial roads */}
        <g className="stroke-white dark:stroke-white/14" strokeWidth="3.5" fill="none">
          <path d="M-10,92 C120,86 240,126 410,96" />
          <path d="M108,-10 L118,290" />
          <path d="M278,-10 L262,290" />
        </g>

        {/* Brass highlight route */}
        <path
          d="M112,92 L272,112"
          fill="none"
          stroke="#f59e0b"
          strokeWidth="1.5"
          strokeDasharray="4 4"
          opacity="0.6"
        />
      </svg>

      {/* Interactive region pins */}
      <div className="relative flex-1 min-h-[190px]">
        {MAP_PINS.map((item, idx) => {
          const isActive = idx === active;
          return (
            <button
              key={item.label}
              type="button"
              onClick={(e) => {
                e.preventDefault();
                setActive(idx);
              }}
              style={{ top: item.top, left: item.left }}
              className={cn(
                "absolute inline-flex -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-[10.5px] font-medium transition-all duration-300",
                isActive
                  ? "z-20 scale-105 border-accent bg-foreground text-background shadow-md"
                  : "z-10 border-border bg-card/95 text-foreground shadow-sm backdrop-blur-xs hover:border-accent/60"
              )}
            >
              <MapPin
                className={cn(
                  "size-2.5",
                  isActive ? "text-[#f0c446]" : "text-accent"
                )}
              />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Enhanced Property Focus Card */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={pin.label}
          initial={reducedMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reducedMotion ? undefined : { opacity: 0, y: -4 }}
          transition={{ duration: 0.24, ease: BENTO_EASE }}
          className="relative z-10 flex items-center gap-3 rounded-[8px] border border-border bg-card/95 p-2 shadow-md backdrop-blur-xs"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/canadian-wooden-house.jpg"
            alt={pin.property}
            className="size-11 shrink-0 rounded-[5px] object-cover"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-foreground">
              {pin.property}
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-muted-foreground tabular-nums">
              <span className="truncate">{pin.label}</span>
              <span>·</span>
              <span className="font-medium text-foreground">{pin.price}</span>
            </p>
          </div>
          <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-foreground text-background">
            <ArrowUpRight className="size-3.5" />
          </span>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function LiveAlertsTile() {
  const reducedMotion = Boolean(useReducedMotion());
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (reducedMotion) return;
    const id = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % ALERT_ITEMS.length);
    }, 2800);
    return () => window.clearInterval(id);
  }, [reducedMotion]);

  return (
    <div className="relative flex flex-1 flex-col justify-between bg-secondary/55 p-4 dark:bg-muted/35">
      <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
        <span>Active alert feed</span>
        <span className="inline-flex items-center gap-1.5 text-accent">
          <span className="size-1.5 rounded-full bg-accent" />
          Live
        </span>
      </div>

      <div className="my-2 flex flex-1 flex-col justify-center gap-2">
        {ALERT_ITEMS.map((item, idx) => {
          const isActive = idx === index;
          return (
            <motion.div
              key={item.title}
              animate={
                reducedMotion
                  ? undefined
                  : {
                      scale: isActive ? 1 : 0.985,
                      opacity: isActive ? 1 : 0.72,
                    }
              }
              transition={{ duration: 0.3, ease: BENTO_EASE }}
              className={cn(
                "flex items-center gap-3 rounded-[8px] border px-3 py-2.5 transition-colors",
                isActive
                  ? "border-accent/60 bg-card shadow-sm"
                  : "border-border/75 bg-card/75"
              )}
            >
              <span
                className={cn(
                  "relative flex size-8 shrink-0 items-center justify-center rounded-md",
                  isActive
                    ? "bg-accent/15 text-accent"
                    : "bg-secondary text-muted-foreground"
                )}
              >
                {isActive ? (
                  <Bell className="size-3.5" />
                ) : (
                  <Check className="size-3.5" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-foreground">
                  {item.title}
                </p>
                <p className="mt-0.5 truncate text-[10.5px] text-muted-foreground">
                  {item.meta}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-0.5">
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[9.5px] font-medium",
                    isActive
                      ? "bg-accent text-accent-foreground"
                      : "bg-secondary text-muted-foreground"
                  )}
                >
                  {item.tag}
                </span>
                <span className="text-[9.5px] text-muted-foreground tabular-nums">
                  {item.time}
                </span>
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="flex items-center justify-between border-t border-border/70 pt-2.5 text-[10.5px] text-muted-foreground">
        <span>Email &amp; instant notifications</span>
        <span className="font-medium text-foreground">Manage alerts →</span>
      </div>
    </div>
  );
}

export function PlatformShowcase() {
  const reducedMotion = Boolean(useReducedMotion());

  return (
    <section
      id="platform-showcase"
      aria-labelledby="platform-showcase-heading"
      className="relative w-full border-t border-border bg-background px-5 py-16 sm:px-8 sm:py-20 lg:px-14 lg:py-24"
    >
      <div className="mx-auto max-w-[1440px]">
        <div className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
          <h2
            id="platform-showcase-heading"
            className="font-heading text-4xl leading-none font-light tracking-[-0.025em] text-foreground sm:text-5xl"
          >
            How it works
          </h2>
          <ArchLink
            href="/properties"
            variant="rest"
            className="gap-1.5 text-sm font-medium text-foreground hover:text-accent"
          >
            <span>Explore residences</span>
            <ArchArrow>
              <ArrowUpRight className="size-4" />
            </ArchArrow>
          </ArchLink>
        </div>

        {/* Row 1: 1 col mobile, 2+1 balanced tablet, 3 cols desktop */}
        <div className="mt-8 grid grid-cols-1 items-stretch gap-5 sm:gap-6 md:grid-cols-2 xl:grid-cols-3">
          {/* 1. Search & filter */}
          <motion.article
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={{ duration: 0.5, ease: BENTO_EASE }}
            className="flex flex-col overflow-hidden rounded-[8px] border border-border bg-card xl:h-[360px]"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-border/80 px-5 py-3.5">
              <h3 className="text-sm font-medium text-foreground">
                Search &amp; filter
              </h3>
              <span className="text-[11px] text-muted-foreground">Live</span>
            </div>
            <div className="min-h-0 flex-1">
              <SearchShortlistDemo />
            </div>
          </motion.article>

          {/* 2. Live map atlas */}
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={{ duration: 0.5, delay: 0.06, ease: BENTO_EASE }}
            className="min-h-[320px] xl:h-[360px]"
          >
            <Link
              href="/#locations-map"
              className="group flex h-full flex-col overflow-hidden rounded-[8px] border border-border bg-card transition-colors hover:border-accent/60"
            >
              <div className="flex shrink-0 items-center justify-between border-b border-border/80 px-5 py-3.5">
                <span className="text-sm font-medium text-foreground">
                  Live map atlas
                </span>
                <ArrowUpRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent" />
              </div>
              <LiveMapTile />
            </Link>
          </motion.div>

          {/* 3. Instant alerts */}
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={{ duration: 0.5, delay: 0.12, ease: BENTO_EASE }}
            className="md:col-span-2 xl:col-span-1 xl:h-[360px]"
          >
            <Link
              href="/saved"
              className="group flex h-full flex-col overflow-hidden rounded-[8px] border border-border bg-card transition-colors hover:border-accent/60"
            >
              <div className="flex shrink-0 items-center justify-between border-b border-border/80 px-5 py-3.5">
                <span className="text-sm font-medium text-foreground">
                  Instant alerts
                </span>
                <ArrowUpRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent" />
              </div>
              <LiveAlertsTile />
            </Link>
          </motion.div>
        </div>

        {/* Row 2: 2 Self-Descriptive Interactive Showcase Cards */}
        <div className="mt-5 grid grid-cols-1 items-stretch gap-5 sm:mt-6 sm:gap-6 lg:grid-cols-12">
          <motion.article
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={{ duration: 0.5, delay: 0.04, ease: BENTO_EASE }}
            className="flex flex-col overflow-hidden rounded-[8px] border border-border bg-card lg:col-span-6 lg:h-[420px]"
          >
            <div className="shrink-0 border-b border-border/80 px-5 py-4 sm:px-6">
              <h3 className="text-[15px] font-medium text-foreground">
                Direct property inquiry
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Submit questions from any listing page and receive instant
                confirmation on your phone.
              </p>
            </div>
            <div className="min-h-0 flex-1">
              <ViewingBookingDemo />
            </div>
          </motion.article>

          <motion.article
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={{ duration: 0.5, delay: 0.1, ease: BENTO_EASE }}
            className="flex flex-col overflow-hidden rounded-[8px] border border-border bg-card lg:col-span-6 lg:h-[420px]"
          >
            <div className="shrink-0 border-b border-border/80 px-5 py-4 sm:px-6">
              <h3 className="text-[15px] font-medium text-foreground">
                Compare &amp; share shortlist
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Review saved homes side-by-side and send your curated shortlist
                in one click.
              </p>
            </div>
            <div className="min-h-0 flex-1">
              <AdvisorDashboardDemo />
            </div>
          </motion.article>
        </div>
      </div>
    </section>
  );
}
