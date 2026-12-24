"use client";

import Link from "next/link";
import {
  ShieldCheck,
  Lock,
  Eye,
  BarChart3,
  BellRing,
  CheckCircle2,
} from "lucide-react";
import { PageHero } from "@/components/common";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
import { siteConfig } from "@/config/site";
import { useConsentPreferences } from "@/lib/consent-preferences";

export function PrivacyPreferencesClient() {
  const { preferences, updatePreferences, acceptAll, acceptEssentialOnly } =
    useConsentPreferences();

  return (
    <main className="min-h-screen bg-background pb-24 text-foreground">
      <PageHero
        imageSrc="/images/canadian-wooden-house.jpg"
        imageAlt="Modern architectural residence exterior"
        className="min-h-[46svh] sm:min-h-[54svh]"
        eyebrow={
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="size-3.5 text-[#F0C446]" />
            Privacy &amp; consent
          </span>
        }
        title={
          <>
            <span className="block">Consent &amp;</span>
            <span className="block text-[#F0C446]">Privacy</span>
          </>
        }
        description={`Understand what information ${siteConfig.name} collects and customize optional browsing, analytics, and alert preferences at any time.`}
      />

      <div className="w-full space-y-12 px-5 pt-12 sm:px-8 sm:pt-16 lg:px-14">
        {/* Plain-English Data Collection Overview */}
        <section className="border-y border-border/80 py-8 sm:py-10">
          <h2 className="font-heading text-2xl font-normal tracking-[-0.02em] text-foreground sm:text-3xl">
            How We Handle Your Information
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-6 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2">
            <div className="border-l border-accent/60 pl-5">
              <p className="font-medium text-foreground">
                Strictly Essential Storage
              </p>
              <p className="mt-1.5">
                Signed security cookies protect administrative sessions, while
                local browser storage keeps your bookmarked properties available
                across visits.
              </p>
            </div>
            <div className="border-l border-border pl-5">
              <p className="font-medium text-foreground">
                Inquiries &amp; Listing Alerts
              </p>
              <p className="mt-1.5">
                Contact requests, scheduled viewing appointments, and listing
                alert criteria you explicitly submit are stored securely so our
                advisory team can respond to your request.
              </p>
            </div>
          </div>
        </section>

        {/* Interactive Toggle Controls */}
        <section className="space-y-4 border-b border-border/80 pb-10">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
            <div>
              <h2 className="font-heading text-2xl font-normal tracking-[-0.02em] text-foreground sm:text-3xl">
                Manage Preferences
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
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
                className="cursor-pointer rounded-xs text-xs"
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
                className="arch-btn-wipe cursor-pointer rounded-xs text-xs font-medium"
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
            <div className="flex items-center justify-between rounded-lg border border-success/30 bg-success/10 px-4 py-2.5 text-xs text-success">
              <span className="flex items-center gap-1.5 font-medium">
                <CheckCircle2 className="size-4" />
                Preferences saved cleanly in your browser.
              </span>
              <Link href="/properties" className="underline underline-offset-2">
                Return to Portfolio
              </Link>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
