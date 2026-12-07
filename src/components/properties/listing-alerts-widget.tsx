"use client";

import { useState } from "react";
import { BellRing, CheckCircle2, Loader2 } from "lucide-react";
import type { PropertyPurpose, PropertyType } from "@/types";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";

interface ListingAlertsWidgetProps {
  defaultPurpose?: "all" | PropertyPurpose;
  defaultPropertyType?: "all" | PropertyType;
  defaultLocation?: string;
  defaultMaxPrice?: number;
  defaultMinBedrooms?: number;
}

export function ListingAlertsWidget({
  defaultPurpose = "all",
  defaultPropertyType = "all",
  defaultLocation = "",
  defaultMaxPrice,
  defaultMinBedrooms,
}: ListingAlertsWidgetProps) {
  const [email, setEmail] = useState("");
  const [purpose, setPurpose] = useState<"all" | PropertyPurpose>(
    defaultPurpose
  );
  const [propertyType, setPropertyType] = useState<"all" | PropertyType>(
    defaultPropertyType
  );
  const [location, setLocation] = useState(
    defaultLocation === "all" ? "" : defaultLocation
  );
  const [maxPrice, setMaxPrice] = useState<string>(
    defaultMaxPrice ? String(defaultMaxPrice) : ""
  );
  const [minBedrooms, setMinBedrooms] = useState<string>(
    defaultMinBedrooms ? String(defaultMinBedrooms) : ""
  );
  const [frequency, setFrequency] = useState<"instant" | "weekly">("instant");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [subscribedSummary, setSubscribedSummary] = useState<{
    email: string;
    matchingCount: number;
  } | null>(null);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes("@")) {
      toast.error("Please enter a valid email address for alerts.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          purpose,
          propertyType,
          location: location.trim(),
          maxPrice: maxPrice ? Number(maxPrice) : undefined,
          minBedrooms: minBedrooms ? Number(minBedrooms) : undefined,
          frequency,
        }),
      });
      const json = (await response.json()) as {
        success?: boolean;
        matchingCount?: number;
        error?: string;
      };

      if (!response.ok || !json.success) {
        toast.error(json.error || "Could not create listing alert.");
        return;
      }

      setSubscribedSummary({
        email: email.trim(),
        matchingCount: json.matchingCount ?? 0,
      });
      toast.success("Listing Alert Subscribed", {
        description: `We'll notify ${email.trim()} when matching homes become available.`,
      });
    } catch {
      toast.error("Network error while subscribing to alerts.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section id="alerts" className="my-16 border-t border-border pt-14">
      <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-md space-y-2.5">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[0.18em] text-muted-foreground uppercase">
            <BellRing className="size-3.5 text-accent" />
            Portfolio Alerts
          </div>
          <h2 className="font-heading text-2xl font-normal tracking-tight text-foreground sm:text-3xl">
            Receive notices when matching residences list
          </h2>
          <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
            Record your preferred neighborhood, residence type, and budget for
            instant or weekly updates as new homes enter the portfolio.
          </p>
        </div>

        {subscribedSummary ? (
          <div className="flex flex-1 flex-col items-start justify-center gap-2 rounded-[4px] border border-border bg-card p-6 text-xs">
            <div className="flex items-center gap-2 font-medium text-foreground">
              <CheckCircle2 className="size-4 text-accent" />
              Alert active for {subscribedSummary.email}
            </div>
            <p className="text-muted-foreground">
              Your criteria matches{" "}
              <strong className="text-foreground">
                {subscribedSummary.matchingCount}
              </strong>{" "}
              active residence{subscribedSummary.matchingCount === 1 ? "" : "s"}
              . New listings will be sent automatically.
            </p>
            <button
              type="button"
              onClick={() => setSubscribedSummary(null)}
              className="mt-1 cursor-pointer font-medium text-accent underline underline-offset-4"
            >
              Create another alert
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubscribe}
            className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-3"
          >
            <input
              type="email"
              required
              placeholder="Your email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-[4px] border border-border bg-card px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground sm:col-span-2"
            />

            <select
              value={frequency}
              onChange={(e) =>
                setFrequency(e.target.value === "weekly" ? "weekly" : "instant")
              }
              aria-label="Alert frequency"
              className="rounded-[4px] border border-border bg-card px-3 py-2 text-xs text-foreground"
            >
              <option value="instant">Instant Alerts</option>
              <option value="weekly">Weekly Digest</option>
            </select>

            <input
              type="text"
              placeholder="Preferred city or neighborhood"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="rounded-[4px] border border-border bg-card px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground"
            />

            <select
              value={purpose}
              onChange={(e) =>
                setPurpose(e.target.value as "all" | PropertyPurpose)
              }
              aria-label="Purchase or lease"
              className="rounded-[4px] border border-border bg-card px-3 py-2 text-xs text-foreground"
            >
              <option value="all">Buy or Lease</option>
              <option value="buy">Acquisition Only</option>
              <option value="rent">Lease Only</option>
            </select>

            <select
              value={propertyType}
              onChange={(e) =>
                setPropertyType(e.target.value as "all" | PropertyType)
              }
              aria-label="Architecture type"
              className="rounded-[4px] border border-border bg-card px-3 py-2 text-xs text-foreground"
            >
              <option value="all">All Property Types</option>
              <option value="estate">Estate</option>
              <option value="villa">Villa</option>
              <option value="penthouse">Penthouse</option>
              <option value="townhouse">Townhouse</option>
              <option value="apartment">Apartment</option>
            </select>

            <input
              type="number"
              min={1000}
              step={50000}
              placeholder="Max Budget ($)"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="rounded-[4px] border border-border bg-card px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground"
            />

            <input
              type="number"
              min={1}
              max={15}
              placeholder="Min Bedrooms"
              value={minBedrooms}
              onChange={(e) => setMinBedrooms(e.target.value)}
              className="rounded-[4px] border border-border bg-card px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground"
            />

            <Button
              type="submit"
              variant="primary"
              disabled={isSubmitting}
              className="h-9 cursor-pointer rounded-[4px] text-xs font-medium"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                  Subscribing...
                </>
              ) : (
                "Subscribe to Alerts"
              )}
            </Button>
          </form>
        )}
      </div>
    </section>
  );
}
