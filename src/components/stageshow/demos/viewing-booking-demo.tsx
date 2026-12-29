"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, Mail, Send } from "lucide-react";
import { useProperties } from "@/hooks";
import { extractRegionLabel } from "@/lib/geo";
import { cn } from "@/lib/utils";
import { MorphLabel, MorphText } from "@/components/motion/morph-text";

const STAGE_EASE = [0.25, 0.8, 0.25, 1] as const;

const DEMO_NAME = "Claire Bennett";
const DEMO_EMAIL = "claire@bennett.ca";
const DEMO_MESSAGE = "Interested in a private viewing this week.";

export function ViewingBookingDemo() {
  const { properties } = useProperties({ refreshOnFocus: true });
  const prefersReducedMotion = useReducedMotion();

  const listing = useMemo(() => {
    const first = properties[0];
    if (first) {
      return {
        title: first.title,
        region: extractRegionLabel(first.location) || "Ontario",
        price: first.formattedPrice,
        image:
          (Array.isArray(first.images) && first.images[0]) ||
          first.image ||
          "/images/canadian-wooden-house.jpg",
      };
    }
    return {
      title: "Cedar Point Residence",
      region: "Muskoka, ON",
      price: "$6,450,000",
      image: "/images/canadian-wooden-house.jpg",
    };
  }, [properties]);

  const [step, setStep] = useState<number>(() =>
    prefersReducedMotion ? 4 : 0
  );
  const [sentManual, setSentManual] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion || sentManual) return;

    let cancelled = false;
    const timers: number[] = [];

    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        const id = window.setTimeout(resolve, ms);
        timers.push(id);
      });

    const runLoop = async () => {
      while (!cancelled) {
        setStep(0);
        await wait(850);
        if (cancelled) break;

        setStep(1);
        await wait(520);
        if (cancelled) break;

        setStep(2);
        await wait(520);
        if (cancelled) break;

        setStep(3);
        await wait(650);
        if (cancelled) break;

        setStep(4);
        await wait(2900);
        if (cancelled) break;
      }
    };

    runLoop();

    return () => {
      cancelled = true;
      for (const id of timers) window.clearTimeout(id);
    };
  }, [prefersReducedMotion, sentManual]);

  const isSent = step >= 4 || sentManual;

  return (
    <div
      aria-label="Demonstration of sending a property inquiry directly from a residence detail page with instant phone confirmation"
      className="relative flex h-full min-h-[320px] w-full items-stretch gap-3 overflow-hidden bg-secondary/55 px-3.5 pt-3.5 sm:gap-4 sm:px-5 sm:pt-5 dark:bg-muted/35"
    >
      {/* Left: Fully visible Property Inquiry Form Window */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-t-[10px] border border-b-0 border-border bg-card shadow-[0_20px_48px_-20px_rgba(11,11,10,0.18)]">
        <div className="flex h-[30px] shrink-0 items-center gap-1.5 border-b border-border bg-secondary/70 px-3">
          <span className="size-2 rounded-full bg-foreground/15" />
          <span className="size-2 rounded-full bg-foreground/15" />
          <span className="size-2 rounded-full bg-foreground/15" />
          <span className="mx-auto truncate rounded-full bg-background/85 px-2.5 py-0.5 text-[9.5px] font-medium text-muted-foreground">
            cnestates.ca/properties
          </span>
        </div>

        <div className="flex flex-1 flex-col p-3.5 sm:p-4">
          {/* Property summary */}
          <div className="mb-3 flex items-center gap-2.5 rounded-[6px] border border-border bg-secondary/40 p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={listing.image}
              alt={listing.title}
              className="size-9 shrink-0 rounded-[4px] object-cover"
            />
            <div className="min-w-0">
              <div className="truncate text-[12px] font-medium text-foreground">
                {listing.title}
              </div>
              <div className="truncate text-[10.5px] text-muted-foreground tabular-nums">
                {listing.region} · {listing.price}
              </div>
            </div>
          </div>

          {/* Visible Form Fields */}
          <div className="space-y-2">
            <div>
              <span className="mb-0.5 block text-[10px] font-medium text-muted-foreground">
                Full name
              </span>
              <div
                className={cn(
                  "flex h-7 items-center rounded-[5px] border px-2.5 text-[11.5px] transition-colors",
                  step === 1
                    ? "border-accent bg-background ring-2 ring-accent/15"
                    : "border-border bg-secondary/35"
                )}
              >
                {step >= 1 ? (
                  <MorphText className="truncate text-foreground">
                    {DEMO_NAME}
                  </MorphText>
                ) : (
                  <span className="text-muted-foreground/60">Your name</span>
                )}
              </div>
            </div>

            <div>
              <span className="mb-0.5 block text-[10px] font-medium text-muted-foreground">
                Email
              </span>
              <div
                className={cn(
                  "flex h-7 items-center rounded-[5px] border px-2.5 text-[11.5px] transition-colors",
                  step === 2
                    ? "border-accent bg-background ring-2 ring-accent/15"
                    : "border-border bg-secondary/35"
                )}
              >
                {step >= 2 ? (
                  <MorphText className="truncate text-foreground">
                    {DEMO_EMAIL}
                  </MorphText>
                ) : (
                  <span className="text-muted-foreground/60">
                    you@example.com
                  </span>
                )}
              </div>
            </div>

            <div>
              <span className="mb-0.5 block text-[10px] font-medium text-muted-foreground">
                Message
              </span>
              <div
                className={cn(
                  "flex min-h-[44px] items-start rounded-[5px] border p-2 text-[11px] leading-snug transition-colors",
                  step === 3
                    ? "border-accent bg-background ring-2 ring-accent/15"
                    : "border-border bg-secondary/35"
                )}
              >
                {step >= 3 ? (
                  <span className="text-foreground">{DEMO_MESSAGE}</span>
                ) : (
                  <span className="text-muted-foreground/60">
                    Preferred date or question…
                  </span>
                )}
              </div>
            </div>

            <motion.button
              type="button"
              onClick={() => {
                setSentManual(true);
                setStep(4);
              }}
              animate={isSent ? { scale: [1, 0.96, 1] } : { scale: 1 }}
              transition={{ duration: 0.22 }}
              className={cn(
                "mt-1 inline-flex h-8 w-full cursor-pointer items-center justify-center gap-1.5 rounded-[5px] text-[11.5px] font-medium transition-colors",
                isSent
                  ? "bg-emerald-700 text-white dark:bg-emerald-500 dark:text-black"
                  : "bg-foreground text-background hover:opacity-90"
              )}
            >
              {isSent ? (
                <Check className="size-3.5" />
              ) : (
                <Send className="size-3" />
              )}
              <MorphLabel>
                {isSent ? "Inquiry sent" : "Send inquiry"}
              </MorphLabel>
            </motion.button>
          </div>
        </div>
      </div>

      {/* Right: Satellite Phone with real architectural wallpaper */}
      <div className="relative hidden w-[168px] shrink-0 overflow-hidden rounded-t-[28px] border-[5px] border-b-0 border-[#1f1f1d] bg-black shadow-[0_24px_50px_-16px_rgba(0,0,0,0.45)] sm:block lg:hidden xl:block xl:w-[196px]">
        {/* Real Photo Wallpaper */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/canadian-wooden-house.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full scale-105 object-cover object-center"
        />
        {/* Subtle dark scrim for crisp clock & notification contrast */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/30 to-black/75"
        />

        {/* Dynamic Island */}
        <div className="relative z-10 mx-auto mt-2.5 h-[18px] w-[62px] rounded-full bg-black" />

        {/* Clock */}
        <div className="relative z-10 mt-4 text-center text-white drop-shadow-sm">
          <div className="text-[9.5px] font-medium tracking-wide text-white/85">
            Thursday, Oct 24
          </div>
          <div className="mt-0.5 text-[36px] leading-none font-light tracking-tight tabular-nums">
            9:41
          </div>
        </div>

        {/* Notification Card */}
        <div className="relative z-10 mt-5 px-2.5">
          <AnimatePresence>
            {isSent && (
              <motion.div
                initial={{ opacity: 0, y: -10, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.97 }}
                transition={{ duration: 0.34, ease: STAGE_EASE }}
                className="flex items-start gap-2 rounded-[12px] border border-white/25 bg-black/55 p-2.5 text-white shadow-lg backdrop-blur-md"
              >
                <span className="flex size-6 shrink-0 items-center justify-center rounded-[6px] bg-[#f0c446] text-[#0b0b0a]">
                  <Mail className="size-3" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10.5px] font-semibold">
                      CN Estates
                    </span>
                    <span className="text-[9px] text-white/70">now</span>
                  </div>
                  <p className="mt-0.5 text-[10px] leading-snug text-white/90">
                    Inquiry received. Reply within 2 hours.
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
