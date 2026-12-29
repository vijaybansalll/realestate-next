"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowUpRight,
  Calendar,
  Check,
  Mail,
  MapPin,
  Send,
} from "lucide-react";
import { MorphLabel, MorphText } from "@/components/motion/morph-text";
import { cn } from "@/lib/utils";

const STAGE_EASE = [0.22, 1, 0.36, 1] as const;

const SLOTS = ["Fri 4:00 PM", "Sat 2:00 PM", "Sun 11:30 AM"] as const;

const SCENARIOS = [
  {
    residence: "Cedar Point Residence",
    location: "Muskoka, ON",
    price: "$6.45M",
    guest: "Claire Bennett",
    ref: "CN-4821",
    slotIdx: 1,
    notif: "Viewing confirmed for Sat, 2:00 PM.",
  },
  {
    residence: "Rosedale Glass Pavilion",
    location: "Toronto, ON",
    price: "$4.89M",
    guest: "David Moreau",
    ref: "CN-5104",
    slotIdx: 2,
    notif: "Viewing confirmed for Sun, 11:30 AM.",
  },
  {
    residence: "West Vancouver Bluff",
    location: "Vancouver, BC",
    price: "$8.20M",
    guest: "Hannah Lind",
    ref: "CN-6290",
    slotIdx: 0,
    notif: "Viewing confirmed for Fri, 4:00 PM.",
  },
] as const;

/**
 * Stageshow-style CTA section featuring a cropped CN Estates private-viewing
 * window paired with a satellite phone notification card.
 */
export function CTA() {
  const reducedMotion = Boolean(useReducedMotion());
  const [scenarioIdx, setScenarioIdx] = useState(0);
  // 0: idle, 1: slot selected, 2: guest filled, 3: sent + phone notification
  const [beat, setBeat] = useState(reducedMotion ? 3 : 0);

  const scenario = SCENARIOS[scenarioIdx];

  useEffect(() => {
    if (reducedMotion) return;

    let cancelled = false;
    const timers: number[] = [];
    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        const id = window.setTimeout(resolve, ms);
        timers.push(id);
      });

    const runLoop = async () => {
      while (!cancelled) {
        setBeat(0);
        await wait(1100);
        if (cancelled) break;

        setBeat(1);
        await wait(1000);
        if (cancelled) break;

        setBeat(2);
        await wait(1050);
        if (cancelled) break;

        setBeat(3);
        await wait(3400);
        if (cancelled) break;

        setScenarioIdx((prev) => (prev + 1) % SCENARIOS.length);
      }
    };

    runLoop();

    return () => {
      cancelled = true;
      for (const id of timers) window.clearTimeout(id);
    };
  }, [reducedMotion]);

  const isConfirmed = beat >= 3;
  const activeSlot = beat >= 1 ? scenario.slotIdx : -1;

  return (
    <section
      id="contact"
      aria-labelledby="private-advisory-heading"
      className="relative w-full overflow-x-clip border-t border-border bg-background"
    >
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-12 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-12 lg:gap-10 lg:px-14 lg:py-24">
        {/* Left: Calm Editorial Copy & Actions */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: "some" }}
          transition={{ duration: 0.55, ease: STAGE_EASE }}
          className="flex flex-col items-start lg:col-span-5"
        >
          <span className="inline-flex items-center gap-2 text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase">
            <span className="h-px w-6 bg-accent" aria-hidden="true" />
            Private Advisory
          </span>

          <h2
            id="private-advisory-heading"
            className="mt-4 font-heading text-[clamp(2.4rem,4.6vw,4.1rem)] leading-[0.98] font-light tracking-[-0.03em] text-balance text-foreground"
          >
            Arrange a private viewing.
          </h2>

          <p className="mt-4 max-w-[40ch] text-[15px] leading-relaxed text-pretty text-muted-foreground">
            Request a tailored tour directly from any residence and receive
            instant confirmation with your dedicated advisor.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              href="/contact-us"
              className="group inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-6 text-xs font-medium tracking-wide text-background transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
            >
              <span>Schedule a viewing</span>
              <ArrowUpRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>

            <Link
              href="/properties"
              className="inline-flex h-11 items-center gap-1.5 border-b border-border px-1 text-xs font-medium text-foreground transition-colors hover:border-accent hover:text-accent focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
            >
              <span>Browse residences</span>
              <ArrowUpRight className="size-3.5 text-muted-foreground" />
            </Link>
          </div>

          <div className="mt-8 flex items-center gap-6 border-t border-border/70 pt-5 text-xs text-muted-foreground">
            <span>Direct advisor reply</span>
            <span aria-hidden="true" className="h-3 w-px bg-border" />
            <span>Private appointments</span>
          </div>
        </motion.div>

        {/* Right: Stageshow Faux-UI Pair (Cropped Booking Window + Satellite Phone) */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: "some" }}
          transition={{ duration: 0.65, delay: 0.08, ease: STAGE_EASE }}
          className="relative lg:col-span-7"
        >
          <div className="relative h-[360px] w-full overflow-hidden rounded-2xl bg-foreground/[0.035] sm:h-[400px] dark:bg-white/[0.035]">
            {/* Primary Window — anchored bottom-left, cropped cleanly at bottom edge */}
            <div className="absolute top-6 right-5 bottom-[-18px] left-5 flex flex-col overflow-hidden rounded-t-[14px] border border-b-0 border-border/85 bg-card shadow-[0_24px_60px_-24px_rgba(11,11,10,0.22)] sm:top-7 sm:right-[140px] sm:left-7 dark:shadow-[0_28px_70px_-20px_rgba(0,0,0,0.72)]">
              {/* Window Chrome */}
              <div className="flex h-9 shrink-0 items-center gap-2 border-b border-border/80 bg-secondary/50 px-3.5">
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  <span className="size-2.5 rounded-full bg-foreground/15" />
                  <span className="size-2.5 rounded-full bg-foreground/15" />
                  <span className="size-2.5 rounded-full bg-foreground/15" />
                </div>
                <span className="mx-auto truncate rounded-full bg-background/85 px-3 py-0.5 text-[10px] font-medium text-muted-foreground">
                  cnestates.ca/private-viewing
                </span>
                <div className="w-8" aria-hidden="true" />
              </div>

              {/* Window Body */}
              <div className="grid flex-1 grid-cols-12 gap-4 p-4 sm:p-5">
                {/* Quiet Filler Sidebar (hidden on smallest screens) */}
                <div
                  aria-hidden="true"
                  className="hidden flex-col gap-2.5 border-r border-border/70 pr-3 sm:col-span-3 sm:flex"
                >
                  <div className="h-2.5 w-14 rounded-full bg-foreground/[0.08]" />
                  <div className="mt-1 space-y-2">
                    <div className="h-6 rounded-md bg-accent/12" />
                    <div className="h-6 rounded-md bg-foreground/[0.04]" />
                    <div className="h-6 rounded-md bg-foreground/[0.04]" />
                    <div className="h-6 rounded-md bg-foreground/[0.03]" />
                  </div>
                  <div className="mt-auto space-y-1.5 pb-6">
                    <div className="h-2 w-full rounded-full bg-foreground/[0.05]" />
                    <div className="h-2 w-2/3 rounded-full bg-foreground/[0.04]" />
                  </div>
                </div>

                {/* Focused Viewing Request Panel */}
                <div className="col-span-12 flex flex-col gap-3.5 sm:col-span-9">
                  {/* Residence Header Card */}
                  <div className="flex items-center gap-3 rounded-lg border border-border/80 bg-background/70 p-2.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/estates/limestone-living-gallery.jpg"
                      alt={scenario.residence}
                      className="size-11 shrink-0 rounded-md object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-heading text-[16px] leading-tight font-normal text-foreground">
                        <MorphText>{scenario.residence}</MorphText>
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] text-muted-foreground tabular-nums">
                        <MapPin className="size-3 shrink-0 text-accent" />
                        <MorphText>{scenario.location}</MorphText>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-foreground">
                          <MorphText>{scenario.price}</MorphText>
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Viewing Slot Selector */}
                  <div>
                    <span className="mb-1.5 flex items-center gap-1.5 text-[10.5px] font-medium text-muted-foreground">
                      <Calendar className="size-3 text-accent" />
                      Preferred viewing window
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {SLOTS.map((slot, idx) => {
                        const selected = idx === activeSlot;
                        return (
                          <span
                            key={slot}
                            className={cn(
                              "flex h-8 items-center justify-center rounded-md border text-[10.5px] font-medium whitespace-nowrap transition-all duration-300",
                              selected
                                ? "border-accent bg-accent/15 text-foreground shadow-xs"
                                : "border-border/80 bg-background/60 text-muted-foreground"
                            )}
                          >
                            {slot}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  {/* Guest Row + Action Button */}
                  <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                    <div
                      className={cn(
                        "flex h-9 min-w-0 flex-1 items-center rounded-md border px-3 text-xs transition-colors duration-300",
                        beat >= 2
                          ? "border-accent/60 bg-background text-foreground"
                          : "border-border/80 bg-secondary/40 text-muted-foreground/60"
                      )}
                    >
                      <MorphText>
                        {beat >= 2 ? scenario.guest : "Guest full name"}
                      </MorphText>
                    </div>

                    <div
                      className={cn(
                        "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-md px-4 text-xs font-medium whitespace-nowrap transition-colors duration-300",
                        isConfirmed
                          ? "bg-accent text-accent-foreground"
                          : "bg-foreground text-background"
                      )}
                    >
                      {isConfirmed ? (
                        <Check className="size-3.5" />
                      ) : (
                        <Send className="size-3" />
                      )}
                      <MorphLabel>
                        {isConfirmed ? "Confirmed" : "Send request"}
                      </MorphLabel>
                    </div>
                  </div>

                  {/* Quiet Confirmation Meta */}
                  <div className="flex items-center justify-between border-t border-border/60 pt-2.5 text-[10.5px] text-muted-foreground">
                    <span>
                      Reference{" "}
                      <strong className="font-mono font-medium text-foreground">
                        <MorphText>
                          {isConfirmed ? scenario.ref : "CN-——"}
                        </MorphText>
                      </strong>
                    </span>
                    <span className="truncate">
                      <MorphLabel>
                        {isConfirmed
                          ? "Advisor notified"
                          : "Select a preferred time"}
                      </MorphLabel>
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Satellite Phone — straddles right edge over calm ground */}
            <div className="absolute right-4 bottom-[-28px] z-10 hidden h-[288px] w-[178px] overflow-hidden rounded-t-[28px] border-[5px] border-b-0 border-[#1c1c1a] bg-[#0e0e0d] shadow-[0_28px_60px_-14px_rgba(0,0,0,0.48)] sm:block">
              {/* Architectural Wallpaper */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/canadian-wooden-house.jpg"
                alt=""
                aria-hidden="true"
                className="absolute inset-0 h-full w-full scale-105 object-cover object-center opacity-85"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-linear-to-b from-black/55 via-black/30 to-black/80"
              />

              {/* Dynamic Island */}
              <div className="relative z-10 mx-auto mt-2.5 h-[16px] w-[58px] rounded-full bg-black" />

              {/* Lock Screen Time */}
              <div className="relative z-10 mt-3.5 text-center text-white">
                <p className="text-[9px] font-medium tracking-wide text-white/80">
                  Private Concierge
                </p>
                <p className="mt-0.5 text-[32px] leading-none font-light tracking-tight tabular-nums">
                  9:41
                </p>
              </div>

              {/* Confirmation Notification */}
              <div className="relative z-10 mt-5 px-2.5">
                <AnimatePresence mode="wait" initial={false}>
                  {isConfirmed && (
                    <motion.div
                      key={scenario.ref}
                      initial={
                        reducedMotion
                          ? false
                          : { opacity: 0, y: -10, scale: 0.96 }
                      }
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={
                        reducedMotion
                          ? undefined
                          : { opacity: 0, y: -6, scale: 0.97 }
                      }
                      transition={{ duration: 0.36, ease: STAGE_EASE }}
                      className="flex items-start gap-2 rounded-[12px] border border-white/20 bg-black/60 p-2.5 text-white shadow-lg backdrop-blur-md"
                    >
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-[6px] bg-[#f0c446] text-[#0b0b0a]">
                        <Mail className="size-3" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] font-semibold">
                            CN Estates
                          </span>
                          <span className="text-[8.5px] text-white/65">
                            now
                          </span>
                        </div>
                        <p className="mt-0.5 text-[9.5px] leading-snug text-white/90">
                          {scenario.notif}
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

export default CTA;
