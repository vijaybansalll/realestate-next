"use client";

import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useConsentPreferences } from "@/lib/consent-preferences";

export function ConsentBanner() {
  const { hasResponded, acceptAll, acceptEssentialOnly } =
    useConsentPreferences();

  if (hasResponded) return null;

  return (
    <div
      role="dialog"
      aria-label="Privacy and cookie preferences"
      className="fixed right-4 bottom-20 left-4 z-50 max-w-md rounded-[4px] border border-border bg-popover p-4 shadow-lg md:right-auto md:bottom-4"
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-[4px] border border-border bg-secondary text-accent">
          <ShieldCheck className="size-4" />
        </div>
        <div className="space-y-2.5">
          <div>
            <h2 className="text-xs font-semibold text-foreground">
              Your Privacy &amp; Browsing Preferences
            </h2>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
              We use essential storage for security, saved homes, and
              comparisons. You can also opt in to optional session history,
              analytics, and alert preferences.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="primary"
              onClick={acceptAll}
              className="h-7 cursor-pointer px-3 text-[11px] font-semibold"
            >
              Accept All
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={acceptEssentialOnly}
              className="h-7 cursor-pointer px-3 text-[11px]"
            >
              Essential Only
            </Button>
            <Link
              href="/privacy"
              className="ml-auto text-[11px] font-medium text-muted-foreground hover:text-foreground hover:underline"
            >
              Manage Preferences
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
