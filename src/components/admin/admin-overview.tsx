"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardStats } from "./dashboard-stats";
import { Button, buttonVariants } from "@/components/ui/button";
import { useProperties } from "@/hooks";
import { siteConfig } from "@/config/site";
import type { InquiryRecord } from "@/types";
import { cn } from "@/lib/utils";
import {
  Building2,
  ExternalLink,
  LayoutGrid,
  Mail,
  Plus,
  ArrowRight,
  Layers,
  MapPin,
  MessageSquare,
  Pencil,
} from "lucide-react";
import { toast } from "@/components/ui/sonner";
import { MorphLabel } from "@/components/motion/morph-text";
import { AdminPageHeader } from "./layout";

export function AdminOverview() {
  const { properties: allProperties } = useProperties({
    refreshOnFocus: true,
  });
  const [recentLeads, setRecentLeads] = useState<InquiryRecord[]>([]);
  const [isDispatchingAlerts, setIsDispatchingAlerts] = useState(false);

  useEffect(() => {
    let mounted = true;

    fetch("/api/admin/inquiries", {
      cache: "no-store",
      credentials: "same-origin",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { data?: InquiryRecord[] } | null) => {
        if (mounted && Array.isArray(json?.data)) {
          setRecentLeads(json.data.slice(0, 6));
        }
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, []);

  const handleDispatchAlerts = async () => {
    setIsDispatchingAlerts(true);
    try {
      const res = await fetch("/api/alerts/dispatch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({}),
      });
      const json = (await res.json()) as {
        success?: boolean;
        smtpConfigured?: boolean;
        dispatchedCount?: number;
        dueCount?: number;
        totalAlerts?: number;
        error?: string;
      };
      if (!res.ok) {
        toast.error(json.error || "Could not dispatch saved-search alerts.");
        return;
      }
      if (!json.smtpConfigured) {
        toast.message(
          `${json.dueCount ?? 0} of ${json.totalAlerts ?? 0} alert(s) are due, but SMTP credentials (EMAIL_USER / EMAIL_PASS) are not configured.`
        );
        return;
      }
      toast.success(
        `Dispatched ${json.dispatchedCount ?? 0} email alert digest(s) out of ${json.totalAlerts ?? 0} saved subscriptions.`
      );
    } catch {
      toast.error("Failed to dispatch saved-search email alerts.");
    } finally {
      setIsDispatchingAlerts(false);
    }
  };

  const recentProperties = allProperties.slice(0, 6);

  return (
    <div className="space-y-6 pb-6">
      <AdminPageHeader
        title="Portfolio Overview"
        icon={<LayoutGrid className="size-4" />}
        description={`Active inventory, valuation metrics, and incoming inquiries for ${siteConfig.name}.`}
        actions={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isDispatchingAlerts}
              onClick={handleDispatchAlerts}
              className="h-9 w-full cursor-pointer gap-1.5 rounded-[5px] text-xs font-medium sm:w-auto"
            >
              <Mail className="size-3.5" />
              <MorphLabel>
                {isDispatchingAlerts ? "Dispatching…" : "Dispatch Alerts"}
              </MorphLabel>
            </Button>
            <Link
              href="/admin/properties/new"
              className={cn(
                buttonVariants({ variant: "primary", size: "sm" }),
                "h-9 w-full gap-1.5 rounded-[5px] text-xs font-medium sm:w-auto"
              )}
            >
              <Plus className="size-4" />
              Add Listing
            </Link>
          </div>
        }
      />

      {/* Executive 4-column KPI strip */}
      <DashboardStats properties={allProperties} />

      {/* Main Split: Recent Listings (8 cols) + Recent Inquiries (4 cols) */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Recent Portfolio Ledger */}
        <section className="flex flex-col overflow-hidden rounded-[8px] border border-border bg-card xl:col-span-8">
          <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
            <div className="flex items-center gap-2.5">
              <span className="flex size-7 items-center justify-center rounded-[5px] bg-accent/12 text-accent">
                <Layers className="size-3.5" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Recent Listings
                </h2>
                <p className="text-[11px] text-muted-foreground">
                  Latest additions in the active portfolio
                </p>
              </div>
            </div>

            <Link
              href="/admin/properties"
              className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-accent"
            >
              <span>All ({allProperties.length})</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </div>

          <div className="flex-1">
            {recentProperties.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                <span className="flex size-12 items-center justify-center rounded-[8px] border border-border bg-secondary/50 text-accent">
                  <Building2 className="size-5" />
                </span>
                <p className="mt-3 text-sm font-medium text-foreground">
                  No listings yet
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Add your first residence to start managing inventory.
                </p>
                <Link
                  href="/admin/properties/new"
                  className={cn(
                    buttonVariants({ variant: "primary", size: "sm" }),
                    "mt-4 gap-1.5 rounded-[5px] text-xs"
                  )}
                >
                  <Plus className="size-3.5" /> Add First Listing
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-border/70">
                {recentProperties.map((prop) => {
                  const thumb =
                    (Array.isArray(prop.images) && prop.images[0]) ||
                    prop.image ||
                    "/images/canadian-wooden-house.jpg";
                  return (
                    <div
                      key={prop.id}
                      className="flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-secondary/30 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-[6px] border border-border bg-secondary">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={thumb}
                            alt={prop.title}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-medium text-foreground">
                              {prop.title}
                            </span>
                            {prop.featured && (
                              <span className="size-1.5 shrink-0 rounded-full bg-accent" />
                            )}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-muted-foreground">
                            <span className="inline-flex items-center gap-1 truncate">
                              <MapPin className="size-3 shrink-0" />
                              {prop.location}
                            </span>
                            <span className="hidden sm:inline">·</span>
                            <span className="hidden tabular-nums sm:inline">
                              {prop.bhk ? `${prop.bhk} BHK` : ""}
                              {prop.homeAreaSqM
                                ? ` · ${prop.homeAreaSqM} m²`
                                : ""}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                        <div className="flex items-center gap-2.5">
                          <span className="rounded-full border border-border bg-secondary/60 px-2.5 py-0.5 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                            {prop.purpose === "buy" ? "Sale" : "Lease"}
                          </span>
                          <span className="text-sm font-semibold text-foreground tabular-nums">
                            {prop.formattedPrice ||
                              `$${Number(prop.price).toLocaleString()}`}
                          </span>
                        </div>

                        <div className="flex items-center gap-1">
                          <Link
                            href={`/admin/properties/${prop.id}/edit`}
                            aria-label={`Edit ${prop.title}`}
                            className="inline-flex size-8 items-center justify-center rounded-[5px] border border-border bg-background text-foreground transition-colors hover:border-accent hover:text-accent"
                          >
                            <Pencil className="size-3.5" />
                          </Link>
                          <Link
                            href={`/properties/${prop.id}`}
                            target="_blank"
                            aria-label={`View ${prop.title}`}
                            className="inline-flex size-8 items-center justify-center rounded-[5px] border border-border bg-background text-muted-foreground transition-colors hover:text-foreground"
                          >
                            <ExternalLink className="size-3.5" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Right: Incoming Inquiries Feed */}
        <section className="flex flex-col overflow-hidden rounded-[8px] border border-border bg-card xl:col-span-4">
          <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
            <div className="flex items-center gap-2.5">
              <span className="flex size-7 items-center justify-center rounded-[5px] bg-secondary text-foreground">
                <MessageSquare className="size-3.5" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Recent Inquiries
                </h2>
                <p className="text-[11px] text-muted-foreground">
                  {recentLeads.length} latest lead
                  {recentLeads.length === 1 ? "" : "s"}
                </p>
              </div>
            </div>
            <Link
              href="/admin/emails"
              className="text-xs font-medium text-muted-foreground transition-colors hover:text-accent"
            >
              Emails →
            </Link>
          </div>

          <div className="flex-1 p-4">
            {recentLeads.length === 0 ? (
              <div className="flex h-full min-h-[180px] flex-col items-center justify-center rounded-[6px] border border-dashed border-border p-6 text-center">
                <MessageSquare className="size-5 text-muted-foreground/50" />
                <p className="mt-2 text-xs font-medium text-foreground">
                  No recent inquiries
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  New leads will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {recentLeads.map((lead) => (
                  <div
                    key={lead.id}
                    className="rounded-[6px] border border-border/80 bg-background p-3 transition-colors hover:border-accent/50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-semibold text-foreground">
                        {lead.name}
                      </p>
                      <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-[9.5px] font-medium text-muted-foreground uppercase">
                        {lead.source || "web"}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-[11px] text-muted-foreground">
                      {lead.propertyTitle || "General Inquiry"}
                    </p>
                    {lead.notes && (
                      <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-foreground/80">
                        {lead.notes}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export default AdminOverview;
