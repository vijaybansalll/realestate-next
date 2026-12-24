"use client";

import Link from "next/link";
import { ArrowUpRight, Bookmark } from "lucide-react";
import { TextRollLabel } from "@/components/motion/scroll-word-reveal";
import { cn } from "@/lib/utils";

/**
 * Reusable underlined editorial link with vertical text-roll and diagonal arrow
 * glide. Supports light-ground and dark-chapter palettes.
 */
export function EditorialLink({
  href,
  children,
  tone = "default",
  className,
}: {
  href: string;
  children: string;
  tone?: "default" | "light";
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "arch-link-draw--rest arch-arrow-trigger arch-roll-trigger inline-flex shrink-0 items-center gap-1.5 text-xs font-medium tracking-wide",
        tone === "light"
          ? "text-[#f5f4f0] hover:text-[#f0c446]"
          : "text-foreground hover:text-accent",
        className
      )}
    >
      <TextRollLabel>{children}</TextRollLabel>
      <ArrowUpRight className="arch-arrow-icon size-3.5" />
    </Link>
  );
}

/**
 * Reusable primary CTA button/link featuring the architectural brass sweep wipe,
 * rolled text label, and directional arrow nudge.
 */
export function EditorialButton({
  href,
  children,
  tone = "primary",
  className,
}: {
  href: string;
  children: string;
  tone?: "primary" | "light";
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "arch-btn-wipe arch-arrow-trigger arch-roll-trigger inline-flex min-h-11 items-center gap-2 rounded-xs px-6 py-2.5 text-xs font-medium tracking-wide",
        tone === "light"
          ? "bg-[#f5f4f0] text-[#0b0b0a]"
          : "bg-primary text-primary-foreground",
        className
      )}
    >
      <TextRollLabel>{children}</TextRollLabel>
      <ArrowUpRight className="arch-arrow-icon size-4" />
    </Link>
  );
}

/**
 * Reusable bookmark/save toggle button styled for architectural photography plates.
 */
export function SaveResidenceButton({
  title,
  isSaved,
  onToggle,
  className,
}: {
  title: string;
  isSaved: boolean;
  onToggle: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={
        isSaved ? `Remove ${title} from saved homes` : `Save ${title}`
      }
      className={cn(
        "flex size-9 cursor-pointer items-center justify-center rounded-xs border border-white/25 bg-black/55 text-white backdrop-blur-md transition-colors hover:border-[#f0c446] hover:text-[#f0c446] active:scale-90",
        isSaved && "border-[#f0c446] text-[#f0c446]",
        className
      )}
    >
      <Bookmark className={cn("size-4", isSaved && "fill-current")} />
    </button>
  );
}
