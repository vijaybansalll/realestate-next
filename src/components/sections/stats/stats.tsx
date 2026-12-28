"use client";

import { useMemo, useRef } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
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

const MORPH_EASE = [0.22, 1, 0.36, 1] as const;
const DIGIT_STRIP = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

function MorphDigit({
  digit,
  active,
  delay,
  reducedMotion,
}: {
  digit: number;
  active: boolean;
  delay: number;
  reducedMotion: boolean;
}) {
  if (reducedMotion) {
    return <span className="inline-block">{digit}</span>;
  }

  // Roll through one full cycle into the target digit for a rich odometer morph
  const targetIndex = 10 + digit;

  return (
    <span
      aria-hidden="true"
      className="relative inline-block h-[1.2em] overflow-clip align-top"
    >
      <motion.span
        initial={{ y: "0%" }}
        animate={active ? { y: `-${targetIndex * 5}%` } : { y: "0%" }}
        transition={{
          duration: 0.65,
          delay,
          ease: MORPH_EASE,
        }}
        className="flex flex-col will-change-transform"
      >
        {DIGIT_STRIP.map((n, i) => (
          <span
            key={i}
            className="flex h-[1.2em] items-center justify-center leading-none tabular-nums"
          >
            {n}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

function MorphStatNumber({
  value,
  active,
  reducedMotion,
  baseDelay = 0,
}: {
  value: string;
  active: boolean;
  reducedMotion: boolean;
  baseDelay?: number;
}) {
  const chars = value.split("");
  let digitIdx = 0;

  return (
    <span
      aria-label={value}
      className="inline-flex items-center font-heading text-4xl leading-[1.2em] font-light tracking-[-0.03em] text-foreground tabular-nums sm:text-5xl lg:text-[5rem]"
    >
      {chars.map((char, idx) => {
        if (char >= "0" && char <= "9") {
          const currentDigitIdx = digitIdx++;
          return (
            <MorphDigit
              key={`${idx}-${char}`}
              digit={Number(char)}
              active={active}
              delay={baseDelay + currentDigitIdx * 0.035}
              reducedMotion={reducedMotion}
            />
          );
        }
        return (
          <motion.span
            key={`${idx}-${char}`}
            aria-hidden="true"
            initial={reducedMotion ? false : { opacity: 0, y: 8 }}
            animate={
              reducedMotion
                ? undefined
                : active
                  ? { opacity: 1, y: 0 }
                  : { opacity: 0, y: 8 }
            }
            transition={{
              duration: 0.25,
              delay: baseDelay + digitIdx * 0.03 + 0.1,
              ease: MORPH_EASE,
            }}
            className={cn(
              "inline-flex h-[1.2em] items-center leading-none",
              char === "+" && "ml-0.5 text-accent"
            )}
          >
            {char}
          </motion.span>
        );
      })}
    </span>
  );
}

interface DetailedStatItem extends StatItem {
  detail?: string;
}

const DEFAULT_STATS: DetailedStatItem[] = [
  {
    value: "1,250+",
    label: "Trusted Customers",
    detail: "Private buyers & families served",
  },
  {
    value: "180+",
    label: "Projects Delivered",
    detail: "Architectural homes & estates",
  },
  {
    value: "24+",
    label: "Network in Canada",
    detail: "Cities & regional advisor hubs",
  },
];

export function Stats({ stats }: StatsProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const isInView = useInView(sectionRef, { once: true, amount: "some" });
  const reducedMotion = Boolean(useReducedMotion());

  const resolvedStats = useMemo<DetailedStatItem[]>(() => {
    if (Array.isArray(stats) && stats.length > 0) {
      return stats;
    }
    return DEFAULT_STATS;
  }, [stats]);

  return (
    <section
      ref={sectionRef}
      aria-label="Portfolio summary"
      className="relative w-full border-y border-border bg-background px-5 sm:px-8 lg:px-14"
    >
      <div className="mx-auto max-w-[1440px]">
        <div className="grid w-full grid-cols-1 md:grid-cols-3">
          {resolvedStats.map((item, index) => (
            <div
              key={item.label}
              className={cn(
                "group relative flex flex-col justify-between py-8 sm:py-10 lg:py-12",
                index > 0 &&
                  "border-t border-border md:border-t-0 md:border-l md:pl-10",
                index < resolvedStats.length - 1 && "md:pr-10"
              )}
            >
              <div className="flex items-center justify-between gap-3">
                <span className="h-[2px] w-7 bg-accent/80 transition-all duration-300 group-hover:w-11" />
                <span className="text-[11px] font-medium text-muted-foreground/70 tabular-nums">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </div>

              <div className="mt-6">
                <MorphStatNumber
                  value={item.value}
                  active={isInView}
                  reducedMotion={reducedMotion}
                  baseDelay={index * 0.12}
                />
                <p className="mt-3 text-sm font-medium text-foreground">
                  {item.label}
                </p>
                {item.detail && (
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {item.detail}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Stats;
