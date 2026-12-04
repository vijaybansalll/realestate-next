import type React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export interface AdminPageHeaderProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  backHref?: string;
  backLabel?: string;
  actions?: React.ReactNode;
  className?: string;
}

/**
 * Uniform Private Office header shared across every /admin route so titles,
 * icons, badges, descriptions, and action clusters align identically.
 */
export function AdminPageHeader({
  title,
  description,
  icon,
  badge,
  backHref,
  backLabel,
  actions,
  className,
}: AdminPageHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between",
        className
      )}
    >
      <div className="min-w-0 space-y-1.5">
        {backHref && backLabel && (
          <Link
            href={backHref}
            className="mb-1 inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            <span>{backLabel}</span>
          </Link>
        )}

        <div className="flex flex-wrap items-center gap-2.5">
          {icon && (
            <span className="flex size-8 shrink-0 items-center justify-center rounded-[4px] border border-border bg-secondary/60 text-accent">
              {icon}
            </span>
          )}
          <h1 className="min-w-0 truncate font-sans text-2xl font-semibold tracking-tight text-foreground sm:text-[1.65rem]">
            {title}
          </h1>
          {badge && (
            <Badge
              variant="outline"
              className="border-border bg-secondary/50 text-[11px] font-medium text-muted-foreground"
            >
              {badge}
            </Badge>
          )}
        </div>

        {description && (
          <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
            {description}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:shrink-0 sm:justify-end">
          {actions}
        </div>
      )}
    </div>
  );
}

export default AdminPageHeader;
