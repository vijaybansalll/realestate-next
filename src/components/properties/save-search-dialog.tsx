"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { AnimatePresence, motion } from "motion/react";
import { Bell, CheckCircle2, Mail, Sparkles, X } from "lucide-react";
import { toast } from "@/components/ui/sonner";
import { Button } from "@/components/ui/button";
import { MOTION_EASE, MotionLayoutPill } from "@/components/motion/reveal";
import { useVisitorPreferences } from "@/lib/visitor-preferences";
import {
  matchesSavedSearch,
  suggestSavedSearchName,
} from "@/lib/saved-searches";
import type { Property, SavedSearch } from "@/types";
import { cn } from "@/lib/utils";

export interface SaveSearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultCriteria: Omit<
    SavedSearch,
    "id" | "name" | "frequency" | "createdAt" | "lastCheckedAt" | "snapshot"
  >;
  properties: Property[];
  onSaved?: (entry: SavedSearch) => void;
}

const FREQUENCY_OPTIONS: Array<{
  value: SavedSearch["frequency"];
  label: string;
  hint: string;
}> = [
  {
    value: "instant",
    label: "Instant",
    hint: "Immediate confirmation + real-time email alerts when SMTP is active",
  },
  {
    value: "daily",
    label: "Daily",
    hint: "Saved on hub + daily digest emailed via alert scheduler",
  },
  {
    value: "weekly",
    label: "Weekly",
    hint: "Saved on hub + weekly roundup emailed via alert scheduler",
  },
];

export function SaveSearchDialog({
  open,
  onOpenChange,
  defaultCriteria,
  properties,
  onSaved,
}: SaveSearchDialogProps) {
  const { addSavedSearch } = useVisitorPreferences();

  const normalizedCriteria = useMemo(
    () => ({
      ...defaultCriteria,
      purpose: defaultCriteria.purpose ?? ("all" as const),
      propertyType: defaultCriteria.propertyType ?? ("all" as const),
      location:
        defaultCriteria.location && defaultCriteria.location !== "all"
          ? defaultCriteria.location
          : "",
      searchQuery: defaultCriteria.searchQuery?.trim() || undefined,
      maxPrice:
        defaultCriteria.maxPrice && defaultCriteria.maxPrice > 0
          ? defaultCriteria.maxPrice
          : undefined,
      minBedrooms:
        defaultCriteria.minBedrooms && defaultCriteria.minBedrooms > 0
          ? defaultCriteria.minBedrooms
          : undefined,
    }),
    [defaultCriteria]
  );

  const suggestedName = useMemo(
    () => suggestSavedSearchName(normalizedCriteria),
    [normalizedCriteria]
  );

  const [customName, setCustomName] = useState<string | null>(null);
  const [frequency, setFrequency] =
    useState<SavedSearch["frequency"]>("instant");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const name = customName ?? suggestedName;

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setCustomName(null);
    }
    onOpenChange(nextOpen);
  };

  const currentMatchCount = useMemo(
    () =>
      properties.filter((prop) =>
        matchesSavedSearch(prop, normalizedCriteria)
      ).length,
    [normalizedCriteria, properties]
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim() || suggestedName;
    const trimmedEmail = email.trim();

    setSubmitting(true);
    try {
      let emailDispatched = false;
      if (trimmedEmail) {
        const res = await fetch("/api/alerts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: trimmedName,
            email: trimmedEmail,
            purpose: normalizedCriteria.purpose,
            propertyType: normalizedCriteria.propertyType,
            location: normalizedCriteria.location || "all",
            maxPrice: normalizedCriteria.maxPrice,
            minBedrooms: normalizedCriteria.minBedrooms,
            frequency,
          }),
        });
        const payload = (await res.json().catch(() => ({}))) as {
          error?: string;
          emailSent?: boolean;
        };
        if (!res.ok) {
          toast.error("Unable to register email alert", {
            description:
              payload.error || "Please enter a valid email address.",
          });
          setSubmitting(false);
          return;
        }
        emailDispatched = Boolean(payload.emailSent);
      }

      const saved = addSavedSearch(
        {
          name: trimmedName,
          ...normalizedCriteria,
          frequency,
          email: trimmedEmail || undefined,
        },
        properties
      );

      onSaved?.(saved);
      toast.success("Saved search active", {
        description: trimmedEmail
          ? emailDispatched
            ? `Confirmation emailed to ${trimmedEmail}. Tracking ${currentMatchCount} matches (${frequency}).`
            : `Subscription recorded (${frequency}) for ${trimmedEmail}. Live emails require SMTP env configuration.`
          : `Saved "${trimmedName}" (${frequency} updates tracked on your Saved hub).`,
      });
      setEmail("");
      setCustomName(null);
      onOpenChange(false);
    } catch {
      toast.error("Could not save search right now");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={handleOpenChange}>
      <AnimatePresence>
        {open && (
          <DialogPrimitive.Portal keepMounted>
            <DialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs" />
            <DialogPrimitive.Popup
              data-lenis-prevent
              aria-label="Save Search Criteria"
              className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4 outline-none"
            >
              <motion.div
                initial={{ opacity: 0, y: 16, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 12, scale: 0.97 }}
                transition={{ duration: 0.25, ease: MOTION_EASE }}
                className="pointer-events-auto w-full max-w-md overflow-hidden rounded-2xl border border-border/85 bg-popover/95 text-popover-foreground shadow-2xl backdrop-blur-md"
              >
                <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[0.16em] text-accent uppercase">
                      <Bell className="size-3.5" />
                      Save Search &amp; Alerts
                    </span>
                    <h2 className="mt-1 font-heading text-2xl font-normal text-foreground">
                      Name This Search
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenChange(false)}
                    aria-label="Close save search dialog"
                    className="rounded-lg p-1 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                  >
                    <X className="size-4" />
                  </button>
                </div>

                <form onSubmit={handleSave} className="space-y-4 p-5">
                  <div className="rounded-lg border border-border bg-secondary/40 px-3.5 py-2.5 text-xs">
                    <span className="font-medium text-foreground">
                      Currently matches {currentMatchCount}{" "}
                      {currentMatchCount === 1 ? "property" : "properties"}
                    </span>
                    <p className="mt-0.5 text-muted-foreground">
                      Tracks new listings, price adjustments, and status updates
                      since your last visit.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="saved-search-name"
                      className="text-xs font-medium text-foreground"
                    >
                      Search Name
                    </label>
                    <input
                      id="saved-search-name"
                      type="text"
                      required
                      maxLength={120}
                      value={name}
                      onChange={(e) => setCustomName(e.target.value)}
                      placeholder="e.g., West Vancouver Under CA$15M"
                      className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none"
                    />
                  </div>

                  <div className="space-y-2">
                    <span className="block text-xs font-medium text-foreground">
                      Alert Cadence
                    </span>
                    <div className="grid grid-cols-3 gap-1.5 rounded-[6px] border border-border bg-secondary/40 p-1">
                      {FREQUENCY_OPTIONS.map((opt) => {
                        const active = frequency === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setFrequency(opt.value)}
                            className={cn(
                              "relative cursor-pointer rounded-lg py-2 text-xs font-medium transition-colors",
                              active
                                ? "text-foreground"
                                : "text-muted-foreground hover:text-foreground"
                            )}
                          >
                            {active && (
                              <MotionLayoutPill
                                layoutId="save-search-frequency-pill"
                                className="rounded-lg bg-card shadow-xs"
                              />
                            )}
                            <span className="relative z-10">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      {
                        FREQUENCY_OPTIONS.find((f) => f.value === frequency)
                          ?.hint
                      }
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="saved-search-email"
                      className="flex items-center justify-between text-xs font-medium text-foreground"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Mail className="size-3.5 text-muted-foreground" />
                        Email Notifications
                      </span>
                      <span className="text-[11px] font-normal text-muted-foreground">
                        Optional
                      </span>
                    </label>
                    <input
                      id="saved-search-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com for inbox alerts"
                      className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
                    <Link
                      href="/saved"
                      onClick={() => onOpenChange(false)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                    >
                      <Sparkles className="size-3.5 text-accent" />
                      View Saved Hub
                    </Link>

                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      disabled={submitting}
                      className="cursor-pointer gap-1.5 px-4 text-xs"
                    >
                      <CheckCircle2 className="size-3.5" />
                      <span>{submitting ? "Saving..." : "Save Search"}</span>
                    </Button>
                  </div>
                </form>
              </motion.div>
            </DialogPrimitive.Popup>
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
}
