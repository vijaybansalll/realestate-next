"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardStats } from "./dashboard-stats";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  fetchProperties,
  getInitialProperties,
  subscribeToProperties,
} from "@/lib/supabase";
import type { Property } from "@/types";
import { cn } from "@/lib/utils";
import {
  Building2,
  Plus,
  ArrowRight,
  Layers,
  MapPin,
} from "lucide-react";

export function AdminOverview() {
  const [allProperties, setAllProperties] = useState<Property[]>(() =>
    getInitialProperties()
  );

  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      try {
        const res = await fetchProperties();
        if (isMounted) {
          setAllProperties(res.data);
        }
      } catch (err) {
        console.error("Failed to load overview properties", err);
      }
    }
    loadData();

    // Reactive subscription to sync dashboard overview immediately
    const unsubscribe = subscribeToProperties((updatedList) => {
      if (isMounted) {
        setAllProperties(updatedList);
      }
    });

    const handleFocus = () => {
      fetchProperties().then((res) => {
        if (isMounted && res.data) {
          setAllProperties(res.data);
        }
      });
    };
    window.addEventListener("focus", handleFocus);

    return () => {
      isMounted = false;
      unsubscribe();
      window.removeEventListener("focus", handleFocus);
    };
  }, []);

  const recentProperties = allProperties.slice(0, 6);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Private Office Header: clear title, brief context, one primary action */}
      <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Portfolio Overview
          </h1>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Active residences, valuations, and recent updates across CN Estates.
          </p>
        </div>

        <Link
          href="/admin/properties/new"
          className={cn(
            buttonVariants({ variant: "primary", size: "sm" }),
            "w-full gap-1.5 text-xs font-semibold sm:w-auto"
          )}
        >
          <Plus className="size-4" />
          Add New Estate
        </Link>
      </div>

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
                        <div className="flex size-12 items-center justify-center rounded-[4px] border border-border bg-secondary/60 text-accent">
                          <Building2 className="size-6" />
                        </div>
                        <p className="mt-1 text-sm font-semibold text-foreground">
                          Portfolio Currently Empty
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Create your first property listing to begin managing inventory.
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
                          <div className="relative h-10 w-14 shrink-0 overflow-hidden rounded-[2px] border border-border bg-secondary">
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
                            <span className="max-w-[220px] truncate font-medium text-foreground">
                              {prop.title}
                            </span>
                            <span className="truncate text-[11px] text-muted-foreground">
                              {prop.bhk ? `${prop.bhk} BHK · ` : ""}
                              {prop.homeAreaSqM ? `${prop.homeAreaSqM} m²` : prop.size || "Estate"}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="max-w-[160px] truncate px-3 py-3 text-muted-foreground">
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
                <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-[4px] border border-border bg-secondary/60 text-accent">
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
                    <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-[2px] border border-border bg-secondary">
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
                      {prop.bhk ? `${prop.bhk} BHK · ` : ""}
                      {prop.homeAreaSqM ? `${prop.homeAreaSqM} m²` : prop.size || "Estate"}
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
            Showing {recentProperties.length} of {allProperties.length} residences
            in portfolio
          </span>
          <Link
            href="/admin/properties"
            className="inline-flex items-center gap-1 font-medium text-foreground transition-colors hover:text-accent"
          >
            Full Estate Inventory →
          </Link>
        </div>
      </Card>
    </div>
  );
}

export default AdminOverview;
