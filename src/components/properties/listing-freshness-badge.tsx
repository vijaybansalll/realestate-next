import { CircleDot, ShieldCheck } from "lucide-react";
import { siteConfig } from "@/config/site";
import { LISTING_STATUS_META } from "@/lib/freshness";
import type { ListingStatus } from "@/types";
import { cn } from "@/lib/utils";

export function PropertyVerifiedBadge({
  verified,
  note,
  compact = false,
}: {
  verified?: boolean;
  note?: string;
  compact?: boolean;
}) {
  if (!verified) return null;

  return (
    <span
      title={
        note ||
        `Ownership and property documentation verified by ${siteConfig.name}`
      }
      className={
        compact
          ? "inline-flex items-center gap-1 rounded-full bg-image-overlay/80 px-2.5 py-0.5 text-[10px] font-medium text-image-overlay-foreground backdrop-blur-sm"
          : "inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-medium text-foreground"
      }
    >
      <ShieldCheck className="size-3 shrink-0 text-accent" />
      <span>{note?.trim() || "Verified"}</span>
    </span>
  );
}

export function ListingStatusBadge({
  status = "active",
  className,
}: {
  status?: ListingStatus;
  className?: string;
}) {
  const meta = LISTING_STATUS_META[status] ?? LISTING_STATUS_META.active;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
        meta.tone === "accent"
          ? "border-accent/40 bg-accent/15 text-accent"
          : meta.tone === "warning"
            ? "border-warning/40 bg-warning/15 text-warning"
            : meta.tone === "muted"
              ? "border-border bg-secondary text-muted-foreground"
              : "border-success/35 bg-success/10 text-success",
        className
      )}
    >
      <CircleDot className="size-2.5 shrink-0" />
      <span>{meta.label}</span>
    </span>
  );
}
