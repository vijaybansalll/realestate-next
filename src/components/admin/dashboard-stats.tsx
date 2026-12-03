"use client";

import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Delta, DeltaIcon, DeltaValue } from "./delta";
import type { Property } from "@/types";
import { DollarSign, Building2, KeyRound, TrendingUp } from "lucide-react";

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
    const forLeaseCount = properties.filter((p) => p.purpose === "rent").length;

    const formatCurrency = (val: number) => {
      if (val >= 1_000_000) {
        return `$${(val / 1_000_000).toFixed(1)}M`;
      }
      if (val >= 1_000) {
        return `$${(val / 1_000).toFixed(0)}K`;
      }
      return `$${val.toLocaleString()}`;
    };

    return [
      {
        label: "Portfolio Valuation",
        value: count > 0 ? formatCurrency(totalValue) : "$0",
        delta: count > 0 ? 14.2 : 0,
        hint: count > 0 ? "Live inventory value" : "Add estates to value",
        icon: <DollarSign className="size-4 text-accent" />,
      },
      {
        label: "Active Residences",
        value: `${count}`,
        delta: count > 0 ? 8.5 : 0,
        hint: count > 0 ? "Live in catalog" : "Awaiting first listing",
        icon: <Building2 className="size-4 text-muted-foreground" />,
      },
      {
        label: "For Acquisition",
        value: `${forSaleCount}`,
        delta: forSaleCount > 0 ? 12.0 : 0,
        hint: "Freehold & estate sales",
        icon: <TrendingUp className="size-4 text-muted-foreground" />,
      },
      {
        label: "Private Leases",
        value: `${forLeaseCount}`,
        delta: forLeaseCount > 0 ? 5.8 : 0,
        hint: "Seasonal & annual rentals",
        icon: <KeyRound className="size-4 text-muted-foreground" />,
      },
    ];
  }, [properties]);

  return (
    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((s) => (
        <Card
          key={s.label}
          size="sm"
          className="border-border bg-card shadow-none"
        >
          <CardHeader className="flex flex-row items-center justify-between pb-1.5">
            <CardTitle className="font-sans text-xs font-medium text-muted-foreground">
              {s.label}
            </CardTitle>
            <div className="flex size-7 items-center justify-center rounded-[4px] border border-border bg-secondary/60">
              {s.icon}
            </div>
          </CardHeader>
          <CardContent className="space-y-1">
            <div className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl tabular-nums">
              {s.value}
            </div>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{s.hint}</span>
              {s.delta !== 0 ? (
                <Delta value={s.delta} variant="default">
                  <DeltaIcon />
                  <DeltaValue />
                </Delta>
              ) : null}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
