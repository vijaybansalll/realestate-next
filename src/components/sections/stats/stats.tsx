"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { HairlineRule } from "@/components/motion/scroll-choreography";
import { useProperties } from "@/hooks";
import { extractRegionLabel } from "@/lib/geo";
import type { StatItem } from "@/types";

interface StatsProps {
  stats?: StatItem[];
}

export interface ParsedStatValue {
  prefix: string;
  target: number;
  decimals: number;
  suffix: string;
  useGrouping?: boolean;
}

export function parseStatValue(raw: string): ParsedStatValue | null {
  const match = raw.trim().match(/^([^0-9.-]*)(\d[\d,]*(?:\.\d+)?)(.*)$/);
  if (!match) return null;
  const [, prefix, rawNumStr, suffix] = match;
  const hasCommas = rawNumStr.includes(",");
  const numStr = rawNumStr.replaceAll(",", "");
  const target = Number(numStr);
  if (!Number.isFinite(target)) return null;
  const decimalPart = numStr.split(".")[1];
  const parsed: ParsedStatValue = {
    prefix,
    target,
    decimals: decimalPart ? decimalPart.length : 0,
    suffix,
  };
  if (hasCommas) {
    parsed.useGrouping = true;
  }
  return parsed;
}

export function formatAnimatedStat(
  parsed: ParsedStatValue,
  progress: number
): string {
  const clamped = Math.max(0, Math.min(1, progress));
  const current = parsed.target * clamped;
  const rounded =
    parsed.decimals > 0
      ? Number(current.toFixed(parsed.decimals))
      : Math.round(current);
  const formattedNumber = parsed.useGrouping
    ? rounded.toLocaleString("en-US", {
        minimumFractionDigits: parsed.decimals,
        maximumFractionDigits: parsed.decimals,
      })
    : parsed.decimals > 0
      ? current.toFixed(parsed.decimals)
      : String(rounded);
  return `${parsed.prefix}${formattedNumber}${parsed.suffix}`;
}

const COUNT_UP_EASE = [0.22, 1, 0.36, 1] as const;

function AnimatedStatNumber({
  value,
  active,
  reducedMotion,
  delay = 0,
}: {
  value: string;
  active: boolean;
  reducedMotion: boolean;
  delay?: number;
}) {
  const [display, setDisplay] = useState(value);
  const progress = useMotionValue(0);
  const hasCompletedRef = useRef(false);

  useEffect(() => {
    const parsed = parseStatValue(value);
    if (!parsed || !active || reducedMotion || hasCompletedRef.current) {
      return;
    }

    progress.set(0);
    const controls = animate(progress, 1, {
      duration: 2.2,
      delay,
      ease: COUNT_UP_EASE,
      onUpdate: (latest) => {
        setDisplay(
          latest >= 0.999 ? value : formatAnimatedStat(parsed, latest)
        );
      },
      onComplete: () => {
        hasCompletedRef.current = true;
        setDisplay(value);
      },
    });

    return () => {
      controls.stop();
    };
  }, [active, delay, progress, reducedMotion, value]);

  if (reducedMotion) {
    return (
      <span className="font-heading text-4xl font-normal tracking-tight text-accent tabular-nums sm:text-5xl">
        {value}
      </span>
    );
  }

  return (
    <span className="inline-block overflow-clip">
      <motion.span
        initial={{ opacity: 0.2, y: "100%" }}
        animate={active ? { opacity: 1, y: "0%" } : { opacity: 0.2, y: "100%" }}
        transition={{ duration: 0.78, delay, ease: COUNT_UP_EASE }}
        className="inline-block font-heading text-[clamp(4rem,9vw,8.25rem)] leading-[0.86] font-light tracking-[-0.03em] text-foreground tabular-nums will-change-transform"
      >
        {display}
      </motion.span>
    </span>
  );
}

export function Stats({ stats }: StatsProps) {
  const { properties } = useProperties({ refreshOnFocus: true });
  const sectionRef = useRef<HTMLElement>(null);
  const isInView = useInView(sectionRef, { once: true, amount: "some" });
  const reducedMotion = Boolean(useReducedMotion());
  const [isDesktop, setIsDesktop] = useState(false);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "start 68%"],
  });
  const colOuterY = useTransform(scrollYProgress, [0, 1], [12, 0]);
  const colCenterY = useTransform(scrollYProgress, [0, 1], [-12, 0]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const resolvedStats = useMemo<StatItem[]>(() => {
    if (Array.isArray(stats) && stats.length > 0) {
      return stats;
    }
    if (properties.length === 0) {
      return [];
    }
    const regionCount = new Set(
      properties
        .map((p) => extractRegionLabel(p.location))
        .filter((label) => label && label !== "Other")
    ).size;
    const signatureCount = properties.filter(
      (p) => p.featured || p.isLuxury
    ).length;
    const showcaseCount =
      signatureCount > 0 ? signatureCount : Math.min(6, properties.length);

    return [
      {
        value: String(properties.length),
        label:
          properties.length === 1
            ? "Active Listed Residence"
            : "Active Listed Residences",
      },
      {
        value: String(regionCount || 1),
        label: regionCount === 1 ? "Canadian Market" : "Canadian Markets",
      },
      {
        value: String(showcaseCount),
        label:
          signatureCount > 0
            ? showcaseCount === 1
              ? "Featured Residence"
              : "Featured Residences"
            : showcaseCount === 1
              ? "Selected Residence"
              : "Selected Residences",
      },
    ];
  }, [properties, stats]);

  if (resolvedStats.length === 0) {
    return null;
  }

  return (
    <section
      ref={sectionRef}
      aria-label="Portfolio summary"
      className="relative w-full bg-background px-5 sm:px-8 lg:px-14"
    >
      <HairlineRule
        orientation="horizontal"
        origin="left"
        duration={0.95}
        className="w-full"
      />
      <div className="grid w-full grid-cols-1 md:grid-cols-12">
        {resolvedStats.map((item, index) => (
          <motion.div
            key={item.label}
            style={
              reducedMotion || !isDesktop
                ? undefined
                : { y: index === 1 ? colCenterY : colOuterY }
            }
            className="relative flex flex-col justify-between py-8 text-left will-change-transform md:col-span-4 md:px-8 md:py-12 md:first:pl-0 md:last:pr-0"
          >
            {index > 0 && (
              <>
                <HairlineRule
                  orientation="horizontal"
                  origin="left"
                  delay={index * 0.08}
                  className="absolute inset-x-0 top-0 md:hidden"
                />
                <HairlineRule
                  orientation="vertical"
                  origin="top"
                  delay={index * 0.12}
                  duration={0.75}
                  className="absolute inset-y-6 left-0 hidden md:block"
                />
              </>
            )}
            <AnimatedStatNumber
              value={item.value}
              active={isInView}
              reducedMotion={reducedMotion}
              delay={index * 0.1}
            />
            <div className="mt-4 overflow-clip">
              <motion.p
                initial={reducedMotion ? false : { y: "100%", opacity: 0 }}
                animate={
                  reducedMotion
                    ? undefined
                    : isInView
                      ? { y: "0%", opacity: 1 }
                      : { y: "100%", opacity: 0 }
                }
                transition={{
                  duration: 0.62,
                  delay: 0.16 + index * 0.1,
                  ease: COUNT_UP_EASE,
                }}
                className="text-sm text-muted-foreground will-change-transform"
              >
                {item.label}
              </motion.p>
            </div>
          </motion.div>
        ))}
      </div>
      <HairlineRule
        orientation="horizontal"
        origin="right"
        duration={0.95}
        delay={0.12}
        className="w-full"
      />
    </section>
  );
}

export default Stats;
