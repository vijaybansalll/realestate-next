"use client";

import { AnimatePresence, motion } from "motion/react";
import { X, SlidersHorizontal } from "lucide-react";
import { MOTION_EASE, MOTION_SPRING } from "@/components/motion/reveal";
import { MorphText } from "@/components/motion/morph-text";
import { Button } from "@/components/ui/button";
import type { ActiveChip } from "./use-property-filters";

export interface PropertiesActiveChipsProps {
  chips: ActiveChip[];
  onOpenSheet: () => void;
}

export function PropertiesActiveChips({
  chips,
  onOpenSheet,
}: PropertiesActiveChipsProps) {
  if (chips.length === 0) return null;

  return (
    <div
      className="mb-6 flex flex-wrap items-center gap-1.5"
      aria-label="Active filters"
    >
      <span className="mr-1 text-xs text-muted-foreground">
        Active filters:
      </span>
      <AnimatePresence mode="popLayout">
        {chips.map((chip) => (
          <motion.span
            layout
            key={chip.id}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.85 }}
            transition={{ duration: 0.2, ease: MOTION_EASE }}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-border/85 bg-card/90 py-1 pr-1.5 pl-3 text-xs font-medium text-foreground shadow-xs"
          >
            <MorphText>{chip.label}</MorphText>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={chip.onRemove}
              className="size-6 cursor-pointer rounded-full p-0 hover:bg-secondary"
              aria-label={`Remove filter ${chip.label}`}
            >
              <X className="size-3.5" />
            </Button>
          </motion.span>
        ))}
      </AnimatePresence>
      <motion.div layout transition={MOTION_SPRING}>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={onOpenSheet}
          className="ml-1 min-h-8 cursor-pointer gap-1.5 rounded-full px-3 text-xs"
        >
          <SlidersHorizontal className="size-3.5" />
          <span>Adjust Filters</span>
        </Button>
      </motion.div>
    </div>
  );
}

export default PropertiesActiveChips;
