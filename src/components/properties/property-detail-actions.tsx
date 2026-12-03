"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Bookmark, GitCompareArrows } from "lucide-react";
import { toast } from "@/components/ui/sonner";
import {
  MAX_COMPARE_ITEMS,
  useVisitorPreferences,
} from "@/lib/visitor-preferences";
import { cn } from "@/lib/utils";

export interface PropertyDetailActionsProps {
  propertyId: string;
  propertyTitle: string;
}

export function PropertyDetailActions({
  propertyId,
  propertyTitle,
}: PropertyDetailActionsProps) {
  const { savedIds, compareIds, toggleSaved, toggleCompare, recordViewed } =
    useVisitorPreferences();

  useEffect(() => {
    recordViewed(propertyId);
  }, [propertyId, recordViewed]);

  const isSaved = savedIds.includes(propertyId);
  const isComparing = compareIds.includes(propertyId);

  const handleSave = () => {
    const res = toggleSaved(propertyId);
    toast(res.saved ? "Added to Saved List" : "Removed from Saved List", {
      description: res.saved
        ? `"${propertyTitle}" is bookmarked in your Saved list.`
        : `"${propertyTitle}" was removed from your bookmarks.`,
    });
  };

  const handleCompare = () => {
    const res = toggleCompare(propertyId);
    if (res.limitReached) {
      toast.warning(`Compare limit reached (${MAX_COMPARE_ITEMS} max)`, {
        description: "Remove a property from the compare tray to add another.",
      });
      return;
    }
    toast(
      res.added ? "Added to Side-by-Side Compare" : "Removed from Comparison",
      {
        description: res.added
          ? `${res.compareIds.length} estate${res.compareIds.length === 1 ? "" : "s"} selected.`
          : `"${propertyTitle}" removed from comparison.`,
      }
    );
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={handleSave}
        className={cn(
          "inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium transition-colors",
          isSaved ? "text-accent" : "text-muted-foreground hover:text-foreground"
        )}
      >
        <Bookmark className={cn("size-3.5", isSaved && "fill-current")} />
        <span>{isSaved ? "Saved" : "Save residence"}</span>
      </button>

      <span className="text-border" aria-hidden="true">·</span>

      <button
        type="button"
        onClick={handleCompare}
        className={cn(
          "inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium transition-colors",
          isComparing ? "text-accent" : "text-muted-foreground hover:text-foreground"
        )}
      >
        <GitCompareArrows className="size-3.5" />
        <span>{isComparing ? "In comparison" : "Add to compare"}</span>
      </button>

      {compareIds.length >= 2 && (
        <>
          <span className="text-border" aria-hidden="true">·</span>
          <Link
            href="/compare"
            className="text-xs font-medium text-accent underline underline-offset-4 hover:opacity-80"
          >
            Compare ({compareIds.length})
          </Link>
        </>
      )}
    </div>
  );
}

export default PropertyDetailActions;
