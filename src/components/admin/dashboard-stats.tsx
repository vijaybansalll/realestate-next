"use client";

import { useMemo } from "react";
import Link from "next/link";
import { MotionStagger, MotionStaggerItem } from "@/components/motion/reveal";
import { MorphNumber } from "@/components/motion/morph-text";
import type { Property } from "@/types";
import {
  ArrowUpRight,
  Building2,
  DollarSign,
  KeyRound,
  Layers,
} from "lucide-react";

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
    const avgValue = count > 0 ? totalValue / count : 0;
    const forSaleCount = properties.filter((p) => p.purpose === "buy").length;
    const forRentCount = properties.filter((p) => p.purpose === "rent").length;
    const featuredCount = properties.filter(
      (p) => p.featured || p.isLuxury
    ).length;

    const formatCurrency = (val: number) => {
      if (val >= 1_000_000_000) return `$${(val / 1_000_000_000).toFixed(2)}B`;
      if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(1)}M`;
      if (val >= 1_000) return `$${(val / 1_000).toFixed(0)}K`;
      return `$${val.toLocaleString()}`;
    };

    const pct = (part: number) =>
      count > 0 ? Math.round((part / count) * 100) : 0;

    return [
      {
        label: "Total Listings",
        value: String(count),
        sub: `${featuredCount} featured in catalog`,
        pct: count > 0 ? 100 : 0,
        href: "/admin/properties",
        icon: Layers,
        accent: true,
      },
      {
        label: "For Sale",
        value: String(forSaleCount),
        sub: `${pct(forSaleCount)}% of portfolio`,
        pct: pct(forSaleCount),
        href: "/admin/properties?purpose=buy",
        icon: Building2,
        accent: false,
      },
      {
        label: "For Lease",
        value: String(forRentCount),
        sub: `${pct(forRentCount)}% of portfolio`,
        pct: pct(forRentCount),
        href: "/admin/properties?purpose=rent",
        icon: KeyRound,
        accent: false,
      },
      {
        label: "Portfolio Valuation",
        value: count > 0 ? formatCurrency(totalValue) : "$0",
        sub: count > 0 ? `Avg. ${formatCurrency(avgValue)}` : "No listings yet",
        pct: count > 0 ? 100 : 0,
        href: "/admin/properties",
        icon: DollarSign,
        accent: false,
      },
    ];
  }, [properties]);

  return (
    <MotionStagger
      trigger="mount"
      stagger={0.05}
      className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4"
    >
      {stats.map((s) => {
        const Icon = s.icon;
        return (
          <MotionStaggerItem key={s.label} hoverLift>
            <Link
              href={s.href}
              className="group flex h-full flex-col justify-between rounded-[8px] border border-border bg-card p-5 transition-colors hover:border-accent/60 hover:bg-secondary/20 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-muted-foreground transition-colors group-hover:text-foreground">
                  {s.label}
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="flex size-7 items-center justify-center rounded-[5px] bg-secondary text-foreground transition-colors group-hover:bg-accent/15 group-hover:text-accent">
                    <Icon className="size-3.5" />
                  </span>
                </div>
              </div>

              <div className="mt-4">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-3xl font-semibold tracking-tight text-foreground tabular-nums">
                    <MorphNumber>{s.value}</MorphNumber>
                  </span>
                  <ArrowUpRight className="size-4 text-muted-foreground opacity-0 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent group-hover:opacity-100" />
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{s.sub}</p>
                <div className="mt-3 h-[2px] w-full overflow-hidden rounded-full bg-border/80">
                  <div
                    className={
                      s.accent
                        ? "h-full rounded-full bg-accent"
                        : "h-full rounded-full bg-foreground/45 transition-colors group-hover:bg-accent"
                    }
                    style={{ width: `${Math.max(s.pct, s.pct > 0 ? 6 : 0)}%` }}
                  />
                </div>
              </div>
            </Link>
          </MotionStaggerItem>
        );
      })}
    </MotionStagger>
  );
}
