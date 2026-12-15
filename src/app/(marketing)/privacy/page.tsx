"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ShieldCheck,
  Lock,
  Eye,
  BarChart3,
  BellRing,
  CheckCircle2,
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
import { siteConfig } from "@/config/site";
import { useConsentPreferences } from "@/lib/consent-preferences";

export default function PrivacyPreferencesPage() {
  const { preferences, updatePreferences, acceptAll, acceptEssentialOnly } =
    useConsentPreferences();

  return (
    <main className="min-h-screen bg-background pb-24 text-foreground">
      <section
        data-page-hero="true"
        className="relative isolate flex min-h-[36svh] items-end overflow-hidden bg-[#171716] text-white sm:min-h-[42svh]"
      >
        <Image
          src="/images/canadian-wooden-house.jpg"
          alt="Modern architectural residence exterior"
          fill
          priority
          sizes="100vw"
          className="-z-10 object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-32 bg-gradient-to-b from-[#f5f3ef]/80 via-[#f5f3ef]/40 to-transparent sm:h-40 dark:from-black/70 dark:via-black/35 dark:to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-t from-black/75 via-black/35 to-transparent"
        />
        <div className="relative z-20 w-full px-5 pt-32 pb-10 sm:px-8 sm:pt-36 sm:pb-12 lg:px-14">
          <div className="mb-3 inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[0.16em] text-white/80 uppercase">
            <ShieldCheck className="size-3.5 text-white" />
            Privacy &amp; Consent Center
          </div>
          <h1 className="font-heading text-3xl font-normal tracking-tight text-white sm:text-5xl">
            Consent &amp; Privacy Preferences
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-white/80">
            Understand what information {siteConfig.name} collects and customize
            optional browsing, analytics, and alert preferences at any time.
          </p>
        </div>
      </section>

      <div className="w-full px-5 pt-10 sm:px-8 sm:pt-14 lg:px-14">

        {/* Plain-English Data Collection Overview */}
        <section className="mb-8 rounded-[2px] border border-border bg-card p-6">
          <h2 className="text-base font-semibold text-foreground">
            How We Handle Your Information
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 text-xs leading-relaxed text-muted-foreground sm:grid-cols-2">
            <div className="rounded-[2px] border border-border bg-secondary/40 p-4">
              <p className="font-semibold text-foreground">
                1. Strictly Essential Storage
              </p>
              <p className="mt-1">
                Signed security cookies protect administrative sessions, while
                local browser storage keeps your bookmarked properties available
                across visits.
              </p>
            </div>
            <div className="rounded-[2px] border border-border bg-secondary/40 p-4">
              <p className="font-semibold text-foreground">
                2. Inquiries &amp; Listing Alerts
              </p>
              <p className="mt-1">
                Contact requests, scheduled viewing appointments, and listing
                alert criteria you explicitly submit are stored securely so our
                advisory team can respond to your request.
              </p>
            </div>
          </div>
        </section>

        {/* Interactive Toggle Controls */}
        <section className="space-y-4 rounded-[2px] border border-border bg-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Manage Tracking &amp; Feature Preferences
              </h2>
              <p className="text-xs text-muted-foreground">
                Changes take effect immediately in your browser.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  acceptEssentialOnly();
                  toast.success("Saved Essential-Only Preferences");
                }}
                className="cursor-pointer text-xs"
              >
                Essential Only
              </Button>
              <Button
                type="button"
                size="sm"
                variant="primary"
                onClick={() => {
                  acceptAll();
                  toast.success("Accepted All Preferences");
                }}
                className="cursor-pointer text-xs font-semibold"
              >
                Accept All
              </Button>
            </div>
          </div>

          <div className="divide-y divide-border">
            <div className="flex items-center justify-between gap-4 py-4">
              <div className="flex items-start gap-3">
                <Lock className="mt-0.5 size-4 shrink-0 text-success" />
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Strictly Essential Storage
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Required for security, saved bookmarks, comparison lists,
                    and consent state. Always active.
                  </p>
                </div>
              </div>
              <Switch
                checked={true}
                disabled
                aria-label="Essential storage always enabled"
              />
            </div>

            <div className="flex items-center justify-between gap-4 py-4">
              <div className="flex items-start gap-3">
                <Eye className="mt-0.5 size-4 shrink-0 text-accent" />
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Session Personalization &amp; Recently Viewed History
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Remembers properties you viewed during the current session
                    so you can pick up where you left off.
                  </p>
                </div>
              </div>
              <Switch
                checked={preferences.personalization}
                onCheckedChange={(checked) => {
                  updatePreferences({ personalization: checked });
                  toast.success(
                    checked
                      ? "Recently viewed personalization enabled"
                      : "Recently viewed tracking paused"
                  );
                }}
                aria-label="Toggle personalization and recently viewed tracking"
              />
            </div>

            <div className="flex items-center justify-between gap-4 py-4">
              <div className="flex items-start gap-3">
                <BarChart3 className="mt-0.5 size-4 shrink-0 text-accent" />
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Optional Engagement Analytics
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Allows aggregated measurement of popular property searches.
                    Disabled by default.
                  </p>
                </div>
              </div>
              <Switch
                checked={preferences.analytics}
                onCheckedChange={(checked) => {
                  updatePreferences({ analytics: checked });
                  toast.success(
                    checked
                      ? "Optional analytics enabled"
                      : "Optional analytics disabled"
                  );
                }}
                aria-label="Toggle optional analytics"
              />
            </div>

            <div className="flex items-center justify-between gap-4 py-4">
              <div className="flex items-start gap-3">
                <BellRing className="mt-0.5 size-4 shrink-0 text-accent" />
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Property Alert &amp; Portfolio Digest Consent
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Confirms preference to receive matching listing alerts when
                    subscribed via email.
                  </p>
                </div>
              </div>
              <Switch
                checked={preferences.marketingAlerts}
                onCheckedChange={(checked) => {
                  updatePreferences({ marketingAlerts: checked });
                  toast.success(
                    "Listing alert communication preference updated"
                  );
                }}
                aria-label="Toggle property alert communications"
              />
            </div>
          </div>

          {preferences.updatedAt && (
            <div className="flex items-center justify-between rounded-[4px] border border-success/30 bg-success/10 px-4 py-2.5 text-xs text-success">
              <span className="flex items-center gap-1.5 font-medium">
                <CheckCircle2 className="size-4" />
                Preferences saved cleanly in your browser.
              </span>
              <Link href="/properties" className="underline underline-offset-2">
                Return to Portfolio →
              </Link>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
