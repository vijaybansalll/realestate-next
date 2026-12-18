"use client";

import {
  Bell,
  Expand,
  RotateCcw,
  SlidersHorizontal,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface SearchRecoveryActionsProps {
  onWidenBudget?: () => void;
  onExpandArea?: () => void;
  onRelaxFilters?: () => void;
  onSaveSearch?: () => void;
  onReset: () => void;
  canWidenBudget?: boolean;
  canExpandArea?: boolean;
  canRelaxFilters?: boolean;
  widenLabel?: string;
  relaxLabel?: string;
  saveLabel?: string;
  resetLabel?: string;
  compact?: boolean;
}

export function SearchRecoveryActions({
  onWidenBudget,
  onExpandArea,
  onRelaxFilters,
  onSaveSearch,
  onReset,
  canWidenBudget = false,
  canExpandArea = false,
  canRelaxFilters = false,
  widenLabel = "Widen Price Range (+25%)",
  relaxLabel = "Relax Filters",
  saveLabel = "Save Search Alert",
  resetLabel = "Reset Filters",
  compact = false,
}: SearchRecoveryActionsProps) {
  const btnHeight = compact ? "h-8" : "min-h-10";

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-center gap-2",
        !compact && "gap-2.5"
      )}
    >
      {canWidenBudget && onWidenBudget && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={onWidenBudget}
          className={cn(btnHeight, "cursor-pointer gap-1.5 text-xs")}
        >
          <TrendingUp className="size-3.5 text-accent" />
          {widenLabel}
        </Button>
      )}

      {canExpandArea && onExpandArea && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={onExpandArea}
          className={cn(btnHeight, "cursor-pointer gap-1.5 text-xs")}
        >
          <Expand className="size-3.5 text-accent" />
          Expand Map Area
        </Button>
      )}

      {canRelaxFilters && onRelaxFilters && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={onRelaxFilters}
          className={cn(btnHeight, "cursor-pointer gap-1.5 text-xs")}
        >
          <SlidersHorizontal className="size-3.5 text-accent" />
          {relaxLabel}
        </Button>
      )}

      {onSaveSearch && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={onSaveSearch}
          className={cn(btnHeight, "cursor-pointer gap-1.5 text-xs")}
        >
          <Bell className="size-3.5 text-accent" />
          {saveLabel}
        </Button>
      )}

      <Button
        type="button"
        size="sm"
        variant="primary"
        onClick={onReset}
        className={cn(btnHeight, "cursor-pointer gap-1.5 px-4 text-xs")}
      >
        {!compact && <RotateCcw className="size-3.5" />}
        {resetLabel}
      </Button>
    </div>
  );
}
