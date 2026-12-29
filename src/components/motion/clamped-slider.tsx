"use client";

import * as React from "react";
import { motion, useReducedMotion, useSpring, useTransform } from "motion/react";
import { MorphNumber, MorphText } from "@/components/motion/morph-text";
import { cn } from "@/lib/utils";

export interface ClampedSliderProps {
  /** Current numeric value (clamped between `min` and `max`). */
  value: number;
  /** Called whenever the user drags, clicks, or presses arrow keys. */
  onValueChange: (value: number) => void;
  /** Lower bound of the slider. */
  min?: number;
  /** Upper bound of the slider. */
  max?: number;
  /** Discrete step increment. */
  step?: number;
  /** Unit suffix shown next to the rolling number (e.g. "BHK", "days", "spots"). */
  unit?: string;
  /** Optional custom formatter for the active value display (overrides `value` + `unit`). */
  formatValue?: (value: number) => string;
  /** Optional custom formatter for the right-aligned max bound label. */
  formatMax?: (max: number) => string;
  /** Accessible label for screen readers. */
  ariaLabel?: string;
  /** Minimum pill width percentage so the value + grabber always fit comfortably. */
  minPillPercent?: number;
  /** Disable interaction. */
  disabled?: boolean;
  /** Size variant. */
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES = {
  sm: {
    track: "h-10 p-[4px]",
    text: "text-xs",
    pillPad: "pl-3 pr-2.5",
    handle: "h-3.5 w-[2.5px]",
    maxPad: "pr-3",
  },
  md: {
    track: "h-12 p-[5px]",
    text: "text-sm",
    pillPad: "pl-4 pr-3",
    handle: "h-4 w-[3px]",
    maxPad: "pr-4",
  },
  lg: {
    track: "h-[62px] p-[6px]",
    text: "text-[17px]",
    pillPad: "pl-5 pr-3.5",
    handle: "h-5 w-[3.5px]",
    maxPad: "pr-5",
  },
} as const;

function clamp(val: number, min: number, max: number) {
  return Math.min(max, Math.max(min, val));
}

function snapToStep(val: number, min: number, max: number, step: number) {
  const safeStep = step > 0 ? step : 1;
  const snapped = Math.round((val - min) / safeStep) * safeStep + min;
  return clamp(snapped, min, max);
}

/**
 * Pill-shaped Clamped Slider Control inspired by Vibrant Design (Nitish Khagwal).
 * A dark draggable pill knob is hard-clamped inside a light outer track rim,
 * with a vertical grabber bar and Torph rolling odometer digits.
 */
export function ClampedSlider({
  value,
  onValueChange,
  min = 0,
  max = 10,
  step = 1,
  unit,
  formatValue,
  formatMax,
  ariaLabel = "Slider control",
  minPillPercent = 38,
  disabled = false,
  size = "md",
  className,
}: ClampedSliderProps) {
  const trackRef = React.useRef<HTMLDivElement>(null);
  const reducedMotion = Boolean(useReducedMotion());
  const [dragging, setDragging] = React.useState(false);

  const clampedValue = clamp(value, min, max);
  const range = Math.max(1e-6, max - min);
  const ratio = (clampedValue - min) / range;

  // Hard-clamp the pill width between minPillPercent and 100% of the inner track
  const targetWidthPct = clamp(
    minPillPercent + ratio * (100 - minPillPercent),
    minPillPercent,
    100
  );

  const smoothWidth = useSpring(targetWidthPct, {
    stiffness: 420,
    damping: 38,
    mass: 0.7,
  });
  const widthPercent = useTransform(smoothWidth, (v) => `${v}%`);

  React.useEffect(() => {
    if (reducedMotion) {
      smoothWidth.jump(targetWidthPct);
    } else {
      smoothWidth.set(targetWidthPct);
    }
  }, [targetWidthPct, reducedMotion, smoothWidth]);

  const updateFromPointer = React.useCallback(
    (clientX: number) => {
      const el = trackRef.current;
      if (!el || disabled) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return;

      // Map pointer across the travel zone (from minPillPercent right edge to track right edge)
      const usableStart = rect.left + rect.width * (minPillPercent / 100);
      const usableEnd = rect.right;
      const travel = Math.max(1, usableEnd - usableStart);
      const nextRatio = clamp((clientX - usableStart) / travel, 0, 1);
      const nextVal = snapToStep(min + nextRatio * range, min, max, step);
      if (nextVal !== clampedValue) {
        onValueChange(nextVal);
      }
    },
    [disabled, minPillPercent, min, max, range, step, clampedValue, onValueChange]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    updateFromPointer(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || disabled) return;
    updateFromPointer(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setDragging(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    let next: number | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      next = clamp(clampedValue + step, min, max);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      next = clamp(clampedValue - step, min, max);
    } else if (e.key === "Home") {
      next = min;
    } else if (e.key === "End") {
      next = max;
    }
    if (next !== null) {
      e.preventDefault();
      onValueChange(next);
    }
  };

  const styles = SIZE_CLASSES[size];
  const displayMax = formatMax
    ? formatMax(max)
    : unit
      ? `${max} ${unit}`
      : String(max);
  const customDisplay = formatValue ? formatValue(clampedValue) : null;
  const maxLabelOpacity = ratio > 0.72 ? clamp((1 - ratio) / 0.28, 0, 1) : 1;

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={ariaLabel}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={clampedValue}
      aria-valuetext={
        customDisplay ?? (unit ? `${clampedValue} ${unit}` : String(clampedValue))
      }
      aria-disabled={disabled || undefined}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={handleKeyDown}
      className={cn(
        "group/clamped relative flex w-full touch-none items-center overflow-hidden rounded-full bg-[#F2F2F3] shadow-[inset_0_1px_2px_rgba(0,0,0,0.06),0_1px_2px_rgba(0,0,0,0.04)] select-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none dark:bg-white/[0.08] dark:shadow-[inset_0_1px_2px_rgba(0,0,0,0.35)]",
        disabled ? "cursor-not-allowed opacity-50" : "cursor-ew-resize",
        styles.track,
        className
      )}
    >
      {/* Inner clamped track area */}
      <div className="relative flex h-full w-full items-center">
        {/* Right-aligned upper bound label sitting on the light track */}
        <span
          aria-hidden="true"
          style={{ opacity: maxLabelOpacity }}
          className={cn(
            "pointer-events-none absolute right-0 font-semibold tracking-tight text-[#8E8E93] tabular-nums transition-opacity duration-150 dark:text-white/40",
            styles.text,
            styles.maxPad
          )}
        >
          <MorphText>{displayMax}</MorphText>
        </span>

        {/* Anchored dark expanding pill knob (hard-clamped inside outer rim) */}
        <motion.div
          style={{
            width: reducedMotion ? `${targetWidthPct}%` : widthPercent,
          }}
          className={cn(
            "relative z-10 flex h-full items-center justify-between gap-2 overflow-hidden rounded-full bg-[#222222] text-white shadow-[0_2px_8px_rgba(0,0,0,0.16)] dark:bg-[#f5f4f0] dark:text-[#141412] dark:shadow-[0_2px_10px_rgba(0,0,0,0.45)]",
            styles.pillPad
          )}
        >
          <span
            className={cn(
              "inline-flex items-baseline gap-1 font-semibold tracking-tight whitespace-nowrap tabular-nums",
              styles.text
            )}
          >
            {customDisplay ? (
              <MorphText>{customDisplay}</MorphText>
            ) : (
              <>
                <MorphNumber>{clampedValue}</MorphNumber>
                {unit && (
                  <span className="font-medium opacity-85">{unit}</span>
                )}
              </>
            )}
          </span>

          {/* Vertical grabber handle bar */}
          <span
            aria-hidden="true"
            className={cn(
              "shrink-0 rounded-full transition-colors duration-150",
              dragging
                ? "bg-white/85 dark:bg-black/75"
                : "bg-[#8E8E93] group-hover/clamped:bg-white/75 dark:bg-black/35 dark:group-hover/clamped:bg-black/60",
              styles.handle
            )}
          />
        </motion.div>
      </div>
    </div>
  );
}
