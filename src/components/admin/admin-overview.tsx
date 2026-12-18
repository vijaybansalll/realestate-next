"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardStats } from "./dashboard-stats";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useProperties } from "@/hooks";
import { siteConfig } from "@/config/site";
import type { InquiryRecord } from "@/types";
import { cn } from "@/lib/utils";
import {
  Building2,
  LayoutGrid,
  Mail,
  Plus,
  ArrowRight,
  Layers,
  MapPin,
  TrendingUp,
} from "lucide-react";
import { toast } from "@/components/ui/sonner";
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
          setRecentLeads(json.data.slice(0, 5));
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
    <div className="space-y-6">
      <AdminPageHeader
        title="Portfolio Overview"
        icon={<LayoutGrid className="size-4" />}
        description={`Active residences, valuations, and recent updates across ${siteConfig.name}.`}
        actions={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isDispatchingAlerts}
              onClick={handleDispatchAlerts}
              className="h-9 w-full cursor-pointer gap-1.5 text-xs font-semibold sm:w-auto"
            >
              <Mail className="size-3.5" />
              {isDispatchingAlerts ? "Dispatching..." : "Dispatch Alerts"}
            </Button>
            <Link
              href="/admin/properties/new"
              className={cn(
                buttonVariants({ variant: "primary", size: "sm" }),
                "h-9 w-full gap-1.5 text-xs font-semibold sm:w-auto"
              )}
            >
              <Plus className="size-4" />
              Add New Estate
            </Link>
          </div>
        }
      />

      {/* Compact Metrics Grid */}
      <DashboardStats properties={allProperties} />

      {/* Recent Portfolio Ledger */}
      <Card className="flex flex-col justify-between border-border bg-card shadow-none">
        <CardHeader className="flex flex-col gap-3 border-b border-border pb-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 font-sans text-base font-semibold text-foreground">
              <Layers className="size-4 text-accent" />
              Recent Portfolio Additions
            </CardTitle>
            <CardDescription className="mt-0.5 text-xs text-muted-foreground">
              Latest architectural listings in the private collection.
            </CardDescription>
          </div>
          <Link
            href="/admin/properties"
            className={cn(
              buttonVariants({ variant: "ghost", size: "sm" }),
              "gap-1 self-start text-xs text-muted-foreground hover:text-foreground sm:self-auto"
            )}
          >
            View Directory ({allProperties.length})
            <ArrowRight className="size-3.5" />
          </Link>
        </CardHeader>

        <CardContent className="flex-1 p-0">
          {/* Desktop Table View */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-secondary/40 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                <tr>
                  <th className="px-4 py-3">Estate</th>
                  <th className="px-3 py-3">Location</th>
                  <th className="px-3 py-3">Price</th>
                  <th className="px-3 py-3">Category</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70 text-xs">
                {recentProperties.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-14 text-center">
                      <div className="mx-auto flex max-w-sm flex-col items-center justify-center gap-2">
                        <div className="flex size-12 items-center justify-center rounded-lg border border-border bg-secondary/60 text-accent">
                          <Building2 className="size-6" />
                        </div>
                        <p className="mt-1 text-sm font-semibold text-foreground">
                          Portfolio Currently Empty
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Create your first property listing to begin managing
                          inventory.
                        </p>
                        <Link
                          href="/admin/properties/new"
                          className={cn(
                            buttonVariants({ variant: "primary", size: "sm" }),
                            "mt-3 gap-1.5 text-xs font-semibold"
                          )}
                        >
                          <Plus className="size-3.5" /> Add First Estate
                        </Link>
                      </div>
                    </td>
                  </tr>
                ) : (
                  recentProperties.map((prop) => (
                    <tr
                      key={prop.id}
                      className="group transition-colors hover:bg-secondary/35"
                    >
                      <td className="px-4 py-3 font-medium text-foreground">
                        <div className="flex items-center gap-3">
                          <div className="relative h-10 w-14 shrink-0 overflow-hidden rounded-xl border border-border bg-secondary">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={
                                (Array.isArray(prop.images) &&
                                  prop.images[0]) ||
                                prop.image ||
                                "/images/canadian-wooden-house.jpg"
                              }
                              alt={prop.title}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="flex min-w-0 flex-col">
                            <span className="max-w-55 truncate font-medium text-foreground">
                              {prop.title}
                            </span>
                            <span className="truncate text-[11px] text-muted-foreground">
                              {prop.bhk ? `${prop.bhk} BHK - ` : ""}
                              {prop.homeAreaSqM
                                ? `${prop.homeAreaSqM} m²`
                                : prop.size || "Estate"}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="max-w-40 truncate px-3 py-3 text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <MapPin className="size-3 shrink-0 text-muted-foreground" />
                          <span className="truncate">{prop.location}</span>
                        </span>
                      </td>
                      <td className="px-3 py-3 font-semibold whitespace-nowrap text-foreground tabular-nums">
                        {prop.formattedPrice ||
                          `$${Number(prop.price).toLocaleString()}`}
                      </td>
                      <td className="px-3 py-3">
                        <Badge
                          variant="outline"
                          className="border-border bg-secondary/50 text-[10px] font-medium tracking-wider text-muted-foreground uppercase"
                        >
                          {prop.purpose === "buy" ? "For Sale" : "For Lease"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/admin/properties/${prop.id}/edit`}
                          className={cn(
                            buttonVariants({ variant: "outline", size: "xs" }),
                            "text-xs"
                          )}
                        >
                          Edit
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List View (<md) */}
          <div className="block divide-y divide-border md:hidden">
            {recentProperties.length === 0 ? (
              <div className="p-6 text-center">
                <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-lg border border-border bg-secondary/60 text-accent">
                  <Building2 className="size-6" />
                </div>
                <p className="text-sm font-semibold text-foreground">
                  No Estates in Portfolio
                </p>
                <Link
                  href="/admin/properties/new"
                  className={cn(
                    buttonVariants({ variant: "primary", size: "sm" }),
                    "mt-3 gap-1.5 text-xs font-semibold"
                  )}
                >
                  <Plus className="size-3.5" /> Add First Estate
                </Link>
              </div>
            ) : (
              recentProperties.map((prop) => (
                <div key={prop.id} className="space-y-3 p-3.5">
                  <div className="flex items-center gap-3">
                    <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-xl border border-border bg-secondary">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={
                          (Array.isArray(prop.images) && prop.images[0]) ||
                          prop.image ||
                          "/images/canadian-wooden-house.jpg"
                        }
                        alt={prop.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-foreground">
                        {prop.title}
                      </span>
                      <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted-foreground">
                        <MapPin className="size-3 shrink-0" />
                        <span className="truncate">{prop.location}</span>
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <Badge
                          variant="outline"
                          className="border-border px-1.5 py-0 text-[10px] font-medium text-muted-foreground uppercase"
                        >
                          {prop.purpose === "buy" ? "For Sale" : "For Lease"}
                        </Badge>
                        <span className="text-xs font-semibold text-foreground tabular-nums">
                          {prop.formattedPrice ||
                            `$${Number(prop.price).toLocaleString()}`}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-border/60 pt-2">
                    <span className="text-[11px] text-muted-foreground">
                      {prop.bhk ? `${prop.bhk} BHK - ` : ""}
                      {prop.homeAreaSqM
                        ? `${prop.homeAreaSqM} m²`
                        : prop.size || "Estate"}
                    </span>
                    <Link
                      href={`/admin/properties/${prop.id}/edit`}
                      className={cn(
                        buttonVariants({ variant: "outline", size: "xs" }),
                        "h-8 px-3 text-xs"
                      )}
                    >
                      Edit Listing
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>

        <div className="flex flex-col justify-between gap-2 border-t border-border bg-secondary/30 p-3 text-xs text-muted-foreground sm:flex-row sm:items-center sm:p-3.5">
          <span>
            Showing {recentProperties.length} of {allProperties.length}{" "}
            residences in portfolio
          </span>
          <Link
            href="/admin/properties"
            className="inline-flex items-center gap-1 font-medium text-foreground transition-colors hover:text-accent"
          >
            Full Estate Inventory
          </Link>
        </div>
      </Card>

      {/* Lead Source Context */}
      <Card className="border-border bg-card shadow-none">
        <CardHeader className="border-b border-border pb-3">
          <CardTitle className="flex items-center gap-2 font-sans text-sm font-semibold text-foreground">
            <TrendingUp className="size-4 text-accent" />
            Recent Lead Context ({recentLeads.length})
          </CardTitle>
          <CardDescription className="text-xs text-muted-foreground">
            Which property, search query, or campaign originated recent
            inquiries.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 pt-4 text-xs">
          {recentLeads.length === 0 ? (
            <p className="text-muted-foreground">
              Incoming lead context will appear here as visitors submit
              inquiries.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {recentLeads.map((lead) => (
                <div
                  key={lead.id}
                  className="rounded-lg border border-border/80 bg-background p-3"
                >
                  <p className="truncate font-medium text-foreground">
                    {lead.name} - {lead.propertyTitle || "General Inquiry"}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Source: {lead.source || "website"}
                    {lead.notes ? ` - ${lead.notes}` : ""}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default AdminOverview;
