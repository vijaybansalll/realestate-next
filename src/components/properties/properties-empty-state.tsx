"use client";

import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ActiveChip } from "./use-property-filters";

export interface PropertiesEmptyStateProps {
  onReset: () => void;
  onOpenSheet?: () => void;
  activeChips?: ActiveChip[];
}

export function PropertiesEmptyState({
  onReset,
  activeChips = [],
}: PropertiesEmptyStateProps) {
  return (
    <div className="my-12 border-y border-neutral-200 py-14 text-center dark:border-neutral-800">
      <p className="text-sm text-neutral-600 dark:text-neutral-400">
        {activeChips.length > 0
          ? "No properties match your selected filters."
          : "No properties are available right now."}
      </p>
      <div className="mt-4">
        <Button
          variant="primary"
          size="sm"
          onClick={onReset}
          className="min-h-10 cursor-pointer px-5"
        >
          <RotateCcw className="mr-1.5 size-3.5" />
          Reset Filters
        </Button>
      </div>
    </div>
  );
}

export default PropertiesEmptyState;
