"use client";

import { type ReactNode, type RefObject } from "react";
import { StaggerTitle } from "@/components/motion/stagger-title";
import { HairlineRule } from "@/components/motion/hairline-rule";
import { SectionScrollRail } from "@/components/motion/scroll-progress";
import { cn } from "@/lib/utils";

/**
 * Reusable 12-column editorial section header combining a masked StaggerTitle,
 * optional side description and action, and either a scroll-progress rail or
 * drawn hairline divider.
 */
export function SectionMasthead({
  id,
  title,
  description,
  action,
  railRef,
  className,
}: {
  id?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  railRef?: RefObject<HTMLElement | null>;
  className?: string;
}) {
  return (
    <div className={cn("mb-10 space-y-5 sm:mb-12 lg:mb-14", className)}>
      <div className="grid grid-cols-1 items-end gap-4 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <StaggerTitle
            as="h2"
            id={id}
            text={title}
            className="font-heading text-[clamp(2.5rem,5vw,4.85rem)] leading-[0.9] font-light tracking-[-0.025em] text-foreground"
          />
        </div>

        {(description || action) && (
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end lg:col-span-5 lg:col-start-8">
            {description && (
              <p className="max-w-[36ch] text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                {description}
              </p>
            )}
            {action}
          </div>
        )}
      </div>

      {railRef ? (
        <SectionScrollRail targetRef={railRef} />
      ) : (
        <HairlineRule orientation="horizontal" origin="left" />
      )}
    </div>
  );
}
