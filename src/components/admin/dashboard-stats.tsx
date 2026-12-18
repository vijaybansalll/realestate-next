"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MotionStagger, MotionStaggerItem } from "@/components/motion/reveal";
import type { Property } from "@/types";
import { ArrowUpRight, Building2, DollarSign, KeyRound } from "lucide-react";

interface DashboardStatsProps {
  properties?: Property[];
}

export function DashboardStats({ properties = [] }: DashboardStatsProps) {
  const stats = useMemo(() => {
    const count = properties.length;
    const totalValue = properties.reduce(
      (sum, p) => sum + (Number(p.price) || 0),
      0
    );
    const forSaleCount = properties.filter((p) => p.purpose === "buy").length;
    const forRentCount = properties.filter((p) => p.purpose === "rent").length;

    const formatCurrency = (val: number) => {
      if (val >= 1_000_000) {
        return `$${(val / 1_000_000).toFixed(1)}M`;
      }
      if (val >= 1_000) {
        return `$${(val / 1_000).toFixed(0)}K`;
      }
      return `$${val.toLocaleString()}`;
    };

    const sharePercent = (part: number) =>
      count > 0 ? `${Math.round((part / count) * 100)}% of catalog` : "0%";

    return [
      {
        label: "Available Sell Properties",
        value: `${forSaleCount}`,
        hint: "Listed for sale",
        meta: sharePercent(forSaleCount),
        href: "/admin/properties?purpose=buy",
        icon: <Building2 className="size-4 text-accent" />,
      },
      {
        label: "Available Rent Properties",
        value: `${forRentCount}`,
        hint: "Listed for rent",
        meta: sharePercent(forRentCount),
        href: "/admin/properties?purpose=rent",
        icon: <KeyRound className="size-4 text-muted-foreground" />,
      },
      {
        label: "Portfolio Valuation",
        value: count > 0 ? formatCurrency(totalValue) : "$0",
        hint: `${count} total ${count === 1 ? "residence" : "residences"}`,
        meta: count > 0 ? "Active inventory" : "Empty",
        href: "/admin/properties",
        icon: <DollarSign className="size-4 text-muted-foreground" />,
      },
    ];
  }, [properties]);

  return (
    <MotionStagger
      trigger="mount"
      stagger={0.07}
      className="grid grid-cols-1 gap-3.5 sm:grid-cols-3"
    >
      {stats.map((s) => (
        <MotionStaggerItem key={s.label} hoverLift>
          <Link
            href={s.href}
            className="group block h-full rounded-lg focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <Card
              size="sm"
              className="h-full border-border bg-card shadow-none transition-colors group-hover:border-accent/60 group-hover:bg-surface-raised"
            >
              <CardHeader className="flex flex-row items-center justify-between pb-1.5">
                <CardTitle className="font-sans text-xs font-medium text-muted-foreground transition-colors group-hover:text-foreground">
                  {s.label}
                </CardTitle>
                <div className="flex items-center gap-1.5">
                  {s.icon}
                  <ArrowUpRight className="size-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                </div>
              </CardHeader>

              <CardContent className="pt-0">
                <div className="text-2xl font-semibold tracking-tight text-foreground tabular-nums sm:text-3xl">
                  {s.value}
                </div>
                <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
                  <span>{s.hint}</span>
                  <span className="font-medium text-foreground/80">
                    {s.meta}
                  </span>
                </div>
              </CardContent>
            </Card>
          </Link>
        </MotionStaggerItem>
      ))}
    </MotionStagger>
  );
}
