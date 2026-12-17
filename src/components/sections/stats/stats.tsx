"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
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
        setDisplay(latest >= 0.999 ? value : formatAnimatedStat(parsed, latest));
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
      <span className="font-heading text-4xl font-normal tracking-tight text-foreground tabular-nums sm:text-5xl">
        {value}
      </span>
    );
  }

  return (
    <motion.span
      initial={{ opacity: 0.65, y: 8 }}
      animate={active ? { opacity: 1, y: 0 } : { opacity: 0.65, y: 8 }}
      transition={{ duration: 0.65, delay, ease: COUNT_UP_EASE }}
      className="inline-block font-heading text-4xl font-normal tracking-tight text-foreground tabular-nums sm:text-5xl"
    >
      {display}
    </motion.span>
  );
}

export function Stats({ stats }: StatsProps) {
  const { properties } = useProperties({ refreshOnFocus: true });
  const sectionRef = useRef<HTMLElement>(null);
  const isInView = useInView(sectionRef, { once: true, amount: 0.15 });
  const reducedMotion = Boolean(useReducedMotion());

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
        value: String(signatureCount),
        label:
          signatureCount === 1
            ? "Featured Residence"
            : "Featured Residences",
      },
    ];
  }, [properties, stats]);

  if (resolvedStats.length === 0) {
    return null;
  }

  return (
    <section
      ref={sectionRef}
      className="w-full border-y border-border/70 bg-card/70 px-5 py-12 sm:px-8 sm:py-16 lg:px-14"
    >
      <div className="grid w-full grid-cols-1 divide-y divide-border/70 md:grid-cols-3 md:divide-x md:divide-y-0">
        {resolvedStats.map((item, index) => (
          <div key={item.label} className="py-6 text-center md:px-8 md:py-2">
            <AnimatedStatNumber
              value={item.value}
              active={isInView}
              reducedMotion={reducedMotion}
              delay={index * 0.12}
            />
            <p className="mt-3 text-sm text-muted-foreground">{item.label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export default Stats;
