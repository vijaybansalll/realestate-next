"use client";

import { X, SlidersHorizontal } from "lucide-react";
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
      {chips.map((chip) => (
        <span
          key={chip.id}
          className="inline-flex min-h-8 items-center gap-1.5 rounded-[4px] border border-border bg-card py-1 pr-1.5 pl-3 text-xs font-medium text-foreground"
        >
          <span>{chip.label}</span>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={chip.onRemove}
            className="size-6 cursor-pointer rounded-[3px] p-0 hover:bg-secondary"
            aria-label={`Remove filter ${chip.label}`}
          >
            <X className="size-3.5" />
          </Button>
        </span>
      ))}
      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={onOpenSheet}
        className="ml-1 min-h-8 cursor-pointer gap-1.5 rounded-[4px] px-3 text-xs"
      >
        <SlidersHorizontal className="size-3.5" />
        <span>Adjust Filters</span>
      </Button>
    </div>
  );
}

export default PropertiesActiveChips;
