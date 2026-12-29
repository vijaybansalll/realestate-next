"use client";

import * as React from "react";
import { classic } from "torph";
import { TextMorph, type TextMorphProps } from "torph/react";
import { blur } from "torph/plugins/blur";
import { odometer } from "torph/plugins/odometer";
import { words } from "torph/plugins/words";
import { cn } from "@/lib/utils";

/** Shared architectural easing aligned with motion-constants.ts */
const MORPH_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const MORPH_SPRING = { stiffness: 320, damping: 32, mass: 0.9 } as const;

/** Stable plugin instances so torph does not tear down/recreate morph controllers. */
const BLUR_PLUGINS = [blur({ amount: "4px", rise: "0.22em", stagger: 0.03 })];
const ODOMETER_PLUGINS = [odometer({ trend: "auto" })];
const WORDS_PLUGINS = [words(), classic()];

export interface MorphTextProps
  extends Omit<TextMorphProps, "children"> {
  children: string | number;
}

/**
 * General-purpose Torph morphing text.
 * Uses torph's default `classic` engine: figures slide digit-by-digit and
 * changed words/phrases smoothly morph in place.
 */
export function MorphText({
  children,
  duration = 380,
  ease = MORPH_EASE,
  respectReducedMotion = true,
  className,
  ...props
}: MorphTextProps) {
  return (
    <TextMorph
      duration={duration}
      ease={ease}
      respectReducedMotion={respectReducedMotion}
      className={cn("inline-block align-baseline", className)}
      {...props}
    >
      {children}
    </TextMorph>
  );
}

/**
 * Odometer-style rolling numeric morph for counts, prices, pagination ranges,
 * badges, stats, and dimensions.
 */
export function MorphNumber({
  children,
  duration = 460,
  ease = MORPH_SPRING,
  respectReducedMotion = true,
  className,
  ...props
}: MorphTextProps) {
  return (
    <TextMorph
      plugins={ODOMETER_PLUGINS}
      duration={duration}
      ease={ease}
      respectReducedMotion={respectReducedMotion}
      className={cn("inline-block tabular-nums align-baseline", className)}
      {...props}
    >
      {children}
    </TextMorph>
  );
}

/**
 * Crisp word-swap morph for stateful labels, buttons, toggles, and statuses
 * (e.g. "Save residence" ↔ "Saved", "Copied" ↔ "Copy link").
 */
export function MorphLabel({
  children,
  duration = 300,
  ease = MORPH_EASE,
  respectReducedMotion = true,
  className,
  ...props
}: MorphTextProps) {
  return (
    <TextMorph
      plugins={WORDS_PLUGINS}
      duration={duration}
      ease={ease}
      respectReducedMotion={respectReducedMotion}
      className={cn("inline-block align-baseline", className)}
      {...props}
    >
      {children}
    </TextMorph>
  );
}

/**
 * Subtle editorial blur-rise morph for headlines, captions, and chapter titles.
 */
export function MorphBlur({
  children,
  duration = 520,
  ease = MORPH_EASE,
  respectReducedMotion = true,
  className,
  ...props
}: MorphTextProps) {
  return (
    <TextMorph
      plugins={BLUR_PLUGINS}
      duration={duration}
      ease={ease}
      respectReducedMotion={respectReducedMotion}
      className={cn("inline-block align-baseline", className)}
      {...props}
    >
      {children}
    </TextMorph>
  );
}
