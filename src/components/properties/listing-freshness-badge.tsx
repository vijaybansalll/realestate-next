import { ShieldCheck } from "lucide-react";
import { siteConfig } from "@/config/site";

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
