"use client";

import { useEffect } from "react";
import { Bookmark } from "lucide-react";
import { toast } from "@/components/ui/sonner";
import { useVisitorPreferences } from "@/lib/visitor-preferences";
import { cn } from "@/lib/utils";

export interface PropertyDetailActionsProps {
  propertyId: string;
  propertyTitle: string;
  onHero?: boolean;
}

export function PropertyDetailActions({
  propertyId,
  propertyTitle,
  onHero = false,
}: PropertyDetailActionsProps) {
  const { savedIds, toggleSaved, recordViewed } = useVisitorPreferences();

  useEffect(() => {
    recordViewed(propertyId);
  }, [propertyId, recordViewed]);

  const isSaved = savedIds.includes(propertyId);

  const handleSave = () => {
    const res = toggleSaved(propertyId);
    toast(res.saved ? "Added to Saved List" : "Removed from Saved List", {
      description: res.saved
        ? `"${propertyTitle}" is bookmarked in your Saved list.`
        : `"${propertyTitle}" was removed from your bookmarks.`,
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={handleSave}
        className={cn(
          "inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium transition-colors",
          onHero
            ? isSaved
              ? "text-white"
              : "text-white/85 hover:text-white"
            : isSaved
              ? "text-accent"
              : "text-muted-foreground hover:text-foreground"
        )}
      >
        <Bookmark className={cn("size-3.5", isSaved && "fill-current")} />
        <span>{isSaved ? "Saved" : "Save residence"}</span>
      </button>
    </div>
  );
}

export default PropertyDetailActions;
