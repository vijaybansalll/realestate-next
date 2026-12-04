"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { InquiryRecord, Property } from "@/types";
import {
  ArrowUpRight,
  Building2,
  DollarSign,
  KeyRound,
  Mail,
} from "lucide-react";

interface DashboardStatsProps {
  properties?: Property[];
  inquiries?: InquiryRecord[];
}

export function DashboardStats({
  properties = [],
  inquiries: externalInquiries,
}: DashboardStatsProps) {
  const [fetchedInquiries, setFetchedInquiries] = useState<InquiryRecord[]>([]);
  const [inquiriesLoaded, setInquiriesLoaded] = useState(
    Boolean(externalInquiries)
  );

  useEffect(() => {
    if (externalInquiries) return;

    let isMounted = true;

    const loadInquiries = () => {
      fetch("/api/admin/inquiries")
        .then(async (res) => {
          if (!res.ok) return null;
          return (await res.json()) as {
            success?: boolean;
            data?: InquiryRecord[];
          };
        })
        .then((json) => {
          if (!isMounted) return;
          if (json?.success && Array.isArray(json.data)) {
            setFetchedInquiries(json.data);
          }
          setInquiriesLoaded(true);
        })
        .catch(() => {
          if (isMounted) setInquiriesLoaded(true);
        });
    };

    loadInquiries();
    window.addEventListener("focus", loadInquiries);

    return () => {
      isMounted = false;
      window.removeEventListener("focus", loadInquiries);
    };
  }, [externalInquiries]);

  const inquiries = externalInquiries ?? fetchedInquiries;

  const stats = useMemo(() => {
    const count = properties.length;
    const totalValue = properties.reduce(
      (sum, p) => sum + (Number(p.price) || 0),
      0
    );
    const forSaleCount = properties.filter((p) => p.purpose === "buy").length;
    const forRentCount = properties.filter((p) => p.purpose === "rent").length;
    const totalEmailsSent = inquiries.length;
    const newEmailsCount = inquiries.filter((i) => i.status === "new").length;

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
        label: "Emails Sent by Users",
        value: inquiriesLoaded ? `${totalEmailsSent}` : "—",
        hint: "Contact & tour inquiries",
        meta: inquiriesLoaded ? `${newEmailsCount} new` : "Loading",
        href: "/admin/inquiries",
        icon: <Mail className="size-4 text-accent" />,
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
  }, [properties, inquiries, inquiriesLoaded]);

  return (
    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((s) => (
        <Link
          key={s.label}
          href={s.href}
          className="group block rounded-[2px] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <Card
            size="sm"
            className="h-full border-border bg-card shadow-none transition-colors group-hover:border-accent/60 group-hover:bg-surface-raised"
          >
            <CardHeader className="flex flex-row items-center justify-between pb-1.5">
              <CardTitle className="font-sans text-xs font-medium text-muted-foreground transition-colors group-hover:text-foreground">
                {s.label}
              </CardTitle>
              <div className="flex size-7 items-center justify-center rounded-[4px] border border-border bg-secondary/60 transition-colors group-hover:border-accent/40">
                {s.icon}
              </div>
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="text-xl font-semibold tracking-tight text-foreground tabular-nums sm:text-2xl">
                {s.value}
              </div>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{s.hint}</span>
                <span className="inline-flex items-center gap-1 font-medium text-foreground/80 transition-colors group-hover:text-accent">
                  <span>{s.meta}</span>
                  <ArrowUpRight className="size-3 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
                </span>
              </div>
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  );
}
