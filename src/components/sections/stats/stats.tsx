"use client";

import { useEffect, useRef, useState } from "react";
import { ESTATE_STATS } from "@/data";
import type { StatItem } from "@/types";

interface StatsProps {
  stats?: StatItem[];
}

export interface ParsedStatValue {
  prefix: string;
  target: number;
  decimals: number;
  suffix: string;
}

export function parseStatValue(raw: string): ParsedStatValue | null {
  const match = raw.trim().match(/^([^0-9.-]*)(\d+(?:\.\d+)?)(.*)$/);
  if (!match) return null;
  const [, prefix, numStr, suffix] = match;
  const target = Number(numStr);
  if (!Number.isFinite(target)) return null;
  const decimalPart = numStr.split(".")[1];
  return {
    prefix,
    target,
    decimals: decimalPart ? decimalPart.length : 0,
    suffix,
  };
}

export function formatAnimatedStat(
  parsed: ParsedStatValue,
  progress: number
): string {
  const clamped = Math.max(0, Math.min(1, progress));
  const current = parsed.target * clamped;
  const formattedNumber =
    parsed.decimals > 0
      ? current.toFixed(parsed.decimals)
      : String(Math.round(current));
  return `${parsed.prefix}${formattedNumber}${parsed.suffix}`;
}

function AnimatedStatNumber({
  value,
  active,
  reducedMotion,
}: {
  value: string;
  active: boolean;
  reducedMotion: boolean;
}) {
  const parsed = parseStatValue(value);
  const [display, setDisplay] = useState(value);
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    if (!parsed || !active || reducedMotion || hasAnimatedRef.current) {
      return;
    }

    hasAnimatedRef.current = true;
    const durationMs = 1200;
    let startTime = 0;
    let rafId = 0;

    const step = (now: number) => {
      if (!startTime) startTime = now;
      const elapsed = now - startTime;
      const linear = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - linear, 3);
      setDisplay(linear >= 1 ? value : formatAnimatedStat(parsed, eased));

      if (linear < 1) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [active, parsed, reducedMotion, value]);

  return (
    <span className="font-heading text-4xl font-normal tracking-tight text-foreground tabular-nums sm:text-5xl">
      {display}
    </span>
  );
}

export function Stats({ stats = ESTATE_STATS }: StatsProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [hasEntered, setHasEntered] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) {
      queueMicrotask(() => setReducedMotion(true));
      return;
    }

    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      queueMicrotask(() => setHasEntered(true));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setHasEntered(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      className="w-full border-y border-border/70 bg-card/70 px-5 py-12 sm:px-8 sm:py-16 lg:px-14"
    >
      <div className="grid w-full grid-cols-1 divide-y divide-border/70 md:grid-cols-3 md:divide-x md:divide-y-0">
        {stats.map((item) => (
          <div key={item.label} className="py-6 text-center md:px-8 md:py-2">
            <AnimatedStatNumber
              value={item.value}
              active={hasEntered}
              reducedMotion={reducedMotion}
            />
            <p className="mt-3 text-sm text-muted-foreground">{item.label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export default Stats;
