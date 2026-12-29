"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import {
  Check,
  Compass,
  Hash,
  Home,
  MapPin,
  ShieldCheck,
  Sun,
  Trees,
} from "lucide-react";
import {
  MorphLabel,
  MorphNumber,
  MorphText,
} from "@/components/motion/morph-text";
import { cn } from "@/lib/utils";

const CARD_EASE = [0.22, 1, 0.36, 1] as const;

const ELEVATED_TILE =
  "bg-white dark:bg-[#1e1e1c] shadow-[inset_0_1px_0_rgba(255,255,255,1),0_0_0_0.5px_rgba(0,0,0,0.07),0_6px_18px_-8px_rgba(0,0,0,0.12)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_0_0_0.5px_rgba(255,255,255,0.08),0_8px_24px_-8px_rgba(0,0,0,0.5)]";

const FLAT_TILE =
  "bg-white dark:bg-[#1e1e1c] shadow-[inset_0_1px_0_rgba(255,255,255,1),0_0_0_0.5px_rgba(0,0,0,0.07),0_1px_1.5px_rgba(0,0,0,0.03)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_0_0_0.5px_rgba(255,255,255,0.08),0_1px_2px_rgba(0,0,0,0.3)]";

const LAND_TILES = [
  { label: "Muskoka", lot: "2.4 ac" },
  { label: "Tofino", lot: "1.8 ac" },
  { label: "Banff", lot: "3.1 ac" },
] as const;

const LIGHT_SAMPLES = [
  { aspect: "South-West", glazing: 68, hours: "11.5h light" },
  { aspect: "Lake-Facing", glazing: 74, hours: "10.8h light" },
  { aspect: "South Ridge", glazing: 62, hours: "12.0h light" },
] as const;

const FLOORPLAN_SAMPLES = [
  { spec: "5 BHK · 510 m²", title: "Private Guest Wing", badge: "Turnkey" },
  { spec: "4 BHK · 420 m²", title: "Double-Height Gallery", badge: "New build" },
  { spec: "6 BHK · 640 m²", title: "Chef's Entertaining Suite", badge: "Estate" },
] as const;

const PROVENANCE_SAMPLES = [
  { title: "Title & survey clear", meta: "Documented ownership", tag: "Verified" },
  { title: "Envelope inspected", meta: "Roof, stone & glazing", tag: "Passed" },
  { title: "Mechanicals updated", meta: "Geothermal & radiant", tag: "Current" },
] as const;

const PROXIMITY_SAMPLES = [
  { place: "Private Marina", time: 4, note: "Deep-water dock" },
  { place: "Alpine Trailhead", time: 9, note: "Year-round access" },
  { place: "Village & Schools", time: 14, note: "Cafés & transit" },
] as const;

function useIndependentTick(
  length: number,
  intervalMs: number,
  initialDelayMs: number,
  disabled: boolean
) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (disabled || length <= 1) return;
    let intervalId: number | undefined;
    const timeoutId = window.setTimeout(() => {
      setIndex((prev) => (prev + 1) % length);
      intervalId = window.setInterval(() => {
        setIndex((prev) => (prev + 1) % length);
      }, intervalMs);
    }, initialDelayMs);

    return () => {
      window.clearTimeout(timeoutId);
      if (intervalId !== undefined) window.clearInterval(intervalId);
    };
  }, [length, intervalMs, initialDelayMs, disabled]);

  return index;
}

function LandAcreageVisual({ reducedMotion }: { reducedMotion: boolean }) {
  const activeIdx = useIndependentTick(
    LAND_TILES.length,
    3100,
    550,
    reducedMotion
  );

  return (
    <div className="flex items-center justify-center gap-2">
      {LAND_TILES.map((item, idx) => {
        const isActive = idx === activeIdx;
        return (
          <div
            key={item.label}
            className={cn(
              "flex h-[80px] w-[76px] flex-col items-center justify-center gap-1.5 rounded-[11px] transition-all duration-300",
              ELEVATED_TILE,
              isActive &&
                "ring-[1.5px] ring-foreground/80 dark:ring-white/60"
            )}
          >
            <span
              className={cn(
                "flex size-7 items-center justify-center rounded-full transition-colors",
                isActive
                  ? "bg-foreground text-background"
                  : "bg-foreground/[0.05] text-foreground/65"
              )}
            >
              {isActive ? (
                <Trees className="size-3.5" />
              ) : (
                <MapPin className="size-3.5" />
              )}
            </span>
            <span className="text-[10.5px] font-medium text-foreground/85">
              {item.label}
            </span>
            <span className="text-[9.5px] text-foreground/45 tabular-nums">
              {item.lot}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function NaturalLightVisual({ reducedMotion }: { reducedMotion: boolean }) {
  const idx = useIndependentTick(
    LIGHT_SAMPLES.length,
    3600,
    1300,
    reducedMotion
  );
  const sample = LIGHT_SAMPLES[idx];

  return (
    <div className="flex w-[228px] flex-col gap-2">
      <div className={cn("rounded-[12px] p-3.5", ELEVATED_TILE)}>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-foreground/80">
            <Sun className="size-3.5 text-amber-500" />
            <MorphText>{sample.aspect}</MorphText>
          </span>
          <span className="rounded-full bg-foreground/[0.06] px-2 py-0.5 text-[9.5px] font-medium text-foreground/70 tabular-nums">
            <MorphNumber>{sample.glazing}</MorphNumber>% glass
          </span>
        </div>

        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-foreground/[0.08]">
          <motion.div
            animate={{ width: `${sample.glazing}%` }}
            transition={{ duration: 0.65, ease: CARD_EASE }}
            className="h-full rounded-full bg-amber-500/85"
          />
        </div>

        <div className="mt-2.5 flex items-center justify-between text-[10px] text-foreground/55">
          <span>Passive daylight</span>
          <span className="font-medium text-foreground/80 tabular-nums">
            <MorphText>{sample.hours}</MorphText>
          </span>
        </div>
      </div>
    </div>
  );
}

function FloorPlanVisual({ reducedMotion }: { reducedMotion: boolean }) {
  const idx = useIndependentTick(
    FLOORPLAN_SAMPLES.length,
    4200,
    2100,
    reducedMotion
  );
  const sample = FLOORPLAN_SAMPLES[idx];

  return (
    <div className="relative h-[112px] w-[212px]">
      <div
        aria-hidden="true"
        className={cn(
          "absolute inset-x-2 top-3 h-[84px] -rotate-[7deg] rounded-[12px] opacity-85",
          FLAT_TILE
        )}
      />
      <div
        aria-hidden="true"
        className={cn(
          "absolute inset-x-1 top-2 h-[86px] -rotate-[3deg] rounded-[12px] opacity-95",
          FLAT_TILE
        )}
      />
      <div
        className={cn(
          "relative flex h-[92px] rotate-[2.5deg] flex-col justify-between rounded-[12px] p-3.5",
          ELEVATED_TILE
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="flex min-w-0 items-center gap-1.5 text-[10.5px] font-medium text-foreground/60 tabular-nums">
            <span className="flex size-4 shrink-0 items-center justify-center rounded-[4px] bg-accent/15 text-accent">
              <Home className="size-2.5" />
            </span>
            <span className="truncate">
              <MorphText>{sample.spec}</MorphText>
            </span>
          </span>
          <span
            className={cn(
              "shrink-0 rounded-full px-2 py-0.5 text-[9.5px] font-medium text-foreground/70",
              FLAT_TILE
            )}
          >
            <MorphLabel>{sample.badge}</MorphLabel>
          </span>
        </div>
        <div>
          <p className="truncate text-[12.5px] font-semibold tracking-tight text-foreground">
            <MorphText>{sample.title}</MorphText>
          </p>
          <div className="mt-2 space-y-1.5">
            <div className="h-1.5 w-full rounded-full bg-foreground/[0.08]" />
            <div className="h-1.5 w-[74%] rounded-full bg-foreground/[0.06]" />
          </div>
        </div>
      </div>
    </div>
  );
}

function ProvenanceVisual({ reducedMotion }: { reducedMotion: boolean }) {
  const idx = useIndependentTick(
    PROVENANCE_SAMPLES.length,
    3300,
    800,
    reducedMotion
  );
  const sample = PROVENANCE_SAMPLES[idx];

  return (
    <div className="flex w-[238px] flex-col gap-2">
      <div
        className={cn(
          "flex items-center gap-2.5 rounded-[12px] px-3 py-2.5",
          ELEVATED_TILE
        )}
      >
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
          <ShieldCheck className="size-3.5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[11.5px] font-medium text-foreground/90">
            <MorphText>{sample.title}</MorphText>
          </p>
          <p className="truncate text-[10px] text-foreground/50">
            <MorphText>{sample.meta}</MorphText>
          </p>
        </div>
      </div>

      <div className="flex items-center justify-center gap-1.5">
        {(["Verified", "Passed", "Current"] as const).map((tag) => {
          const active = sample.tag === tag;
          return (
            <span
              key={tag}
              className={cn(
                "inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-[10px] font-medium transition-colors",
                active
                  ? "bg-[#1C1C1E] text-white dark:bg-white dark:text-[#111110]"
                  : cn("text-foreground/60", FLAT_TILE)
              )}
            >
              {active && <Check className="size-2.5 text-emerald-400 dark:text-emerald-600" />}
              {tag}
            </span>
          );
        })}
      </div>
    </div>
  );
}

function ProximityVisual({ reducedMotion }: { reducedMotion: boolean }) {
  const idx = useIndependentTick(
    PROXIMITY_SAMPLES.length,
    3850,
    1700,
    reducedMotion
  );
  const sample = PROXIMITY_SAMPLES[idx];

  return (
    <div className="flex w-[228px] flex-col gap-2">
      <div className={cn("rounded-[12px] p-3.5", ELEVATED_TILE)}>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-foreground/85">
            <Compass className="size-3.5 text-accent" />
            <MorphText>{sample.place}</MorphText>
          </span>
          <span className="rounded-full bg-[#1C1C1E] px-2 py-0.5 text-[10px] font-medium text-white tabular-nums dark:bg-white dark:text-[#111110]">
            <MorphNumber>{sample.time}</MorphNumber> min
          </span>
        </div>
        <p className="mt-2 text-[10.5px] text-foreground/55">
          <MorphText>{sample.note}</MorphText>
        </p>
        <div className="mt-2.5 flex items-center gap-1.5">
          <div className="h-1 flex-1 rounded-full bg-accent/70" />
          <div className="h-1 w-8 rounded-full bg-foreground/[0.08]" />
        </div>
      </div>
    </div>
  );
}

export function PlatformShowcase() {
  const reducedMotion = Boolean(useReducedMotion());

  const cards = [
    {
      title: "Waterfront & Acreage",
      description:
        "Private shorelines, forested ravines, and generous land parcels chosen for lasting privacy.",
      href: "/properties",
      visual: <LandAcreageVisual reducedMotion={reducedMotion} />,
    },
    {
      title: "Natural Light & Glass",
      description:
        "Floor-to-ceiling glazing and solar-aligned orientations that open interiors to every season.",
      href: "/properties",
      visual: <NaturalLightVisual reducedMotion={reducedMotion} />,
    },
    {
      title: "Honest Materials",
      description:
        "Kiln-dried cedar, quarried limestone, and white oak millwork built to weather gracefully.",
      href: "/properties",
      visual: (
        <div className="flex flex-col items-center gap-2">
          <div className="flex items-center gap-1.5">
            <span
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-[11px] font-medium text-foreground/85",
                FLAT_TILE
              )}
            >
              <Trees className="size-3 text-amber-700 dark:text-amber-400" />
              Cedar
            </span>
            <span
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-[11px] font-medium text-foreground/85",
                FLAT_TILE
              )}
            >
              <Home className="size-3 text-stone-500 dark:text-stone-300" />
              Limestone
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {["white oak", "radiant", "triple-pane"].map((tag) => (
              <span
                key={tag}
                className={cn(
                  "inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium text-foreground/70",
                  FLAT_TILE
                )}
              >
                <Hash className="size-2.5 text-foreground/35" />
                {tag}
              </span>
            ))}
          </div>
        </div>
      ),
    },
    {
      title: "Generous Floor Plans",
      description:
        "Thoughtful proportions with double-height living rooms, chef kitchens, and private guest suites.",
      href: "/properties",
      visual: <FloorPlanVisual reducedMotion={reducedMotion} />,
    },
    {
      title: "Verified Provenance",
      description:
        "Inspected building envelopes, documented mechanical upgrades, and clear ownership titles.",
      href: "/properties",
      badge: "Verified",
      visual: <ProvenanceVisual reducedMotion={reducedMotion} />,
    },
    {
      title: "Connected Locations",
      description:
        "Calm residential settings minutes from deep-water marinas, alpine trails, and city centers.",
      href: "/#locations-map",
      visual: <ProximityVisual reducedMotion={reducedMotion} />,
    },
  ];

  return (
    <section
      id="platform-showcase"
      aria-labelledby="platform-showcase-heading"
      className="relative w-full border-t border-border bg-background px-5 py-20 sm:px-8 sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-[1040px]">
        {/* Centered Editorial Heading */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: "some" }}
          transition={{ duration: 0.55, ease: CARD_EASE }}
          className="mx-auto flex max-w-[640px] flex-col items-center text-center"
        >
          <h2
            id="platform-showcase-heading"
            className="font-heading text-[32px] leading-[1.1] font-light tracking-[-0.025em] text-balance text-foreground sm:text-[38px] md:text-[42px]"
          >
            Homes shaped by light, land,
            <br />
            and enduring craft.
          </h2>
          <p className="mt-4 max-w-[500px] text-[15px] leading-6 text-balance text-muted-foreground sm:text-[16px]">
            Every residence in our Canadian portfolio is selected for
            architectural merit, generous setting, and timeless materials.
          </p>
        </motion.div>

        {/* Uniform 3-column matte grid (Top 6 Real Estate Features) */}
        <div className="mt-10 grid grid-cols-1 gap-2 sm:grid-cols-2 md:mt-12 lg:grid-cols-3">
          {cards.map((card, index) => (
            <motion.div
              key={card.title}
              initial={reducedMotion ? false : { opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: "some" }}
              transition={{
                duration: 0.45,
                delay: (index % 3) * 0.05,
                ease: CARD_EASE,
              }}
            >
              <Link
                href={card.href}
                className="flex h-full flex-col rounded-2xl bg-foreground/[0.04] focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none dark:bg-white/[0.045]"
              >
                <div className="flex h-[200px] shrink-0 items-center justify-center px-5 pt-2">
                  {card.visual}
                </div>
                <div className="flex flex-1 flex-col gap-1 p-5 pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[17px] font-medium tracking-tight text-foreground/90">
                      {card.title}
                    </h3>
                    {card.badge && (
                      <span className="inline-flex h-5 shrink-0 items-center rounded-full bg-foreground/10 px-2 text-[11px] font-medium text-foreground/80">
                        {card.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-[13.5px] leading-relaxed text-pretty text-foreground/60">
                    {card.description}
                  </p>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
