"use client";

import { useEffect } from "react";
import { useLenis } from "lenis/react";
import { Bookmark } from "lucide-react";
import { toast } from "@/components/ui/sonner";
import { useVisitorPreferences } from "@/lib/visitor-preferences";
import { MorphLabel } from "@/components/motion/morph-text";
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
  const lenis = useLenis();
  const { savedIds, toggleSaved, recordViewed } = useVisitorPreferences();

  useEffect(() => {
    recordViewed(propertyId);
  }, [propertyId, recordViewed]);

  useEffect(() => {
    if (typeof window === "undefined" || window.location.hash) return;
    const scrollTop = () => {
      window.scrollTo({
        top: 0,
        left: 0,
        behavior: "instant" as ScrollBehavior,
      });
      if (lenis) {
        lenis.resize();
        lenis.scrollTo(0, { immediate: true, force: true });
      }
    };
    scrollTop();
    const rafId = window.requestAnimationFrame(scrollTop);
    return () => window.cancelAnimationFrame(rafId);
  }, [propertyId, lenis]);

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
        <MorphLabel>{isSaved ? "Saved" : "Save residence"}</MorphLabel>
      </button>
    </div>
  );
}

export default PropertyDetailActions;
