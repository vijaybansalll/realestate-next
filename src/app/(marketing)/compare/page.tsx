"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  GitCompareArrows,
  Minus,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ALL_PROPERTIES } from "@/data/properties";
import { fetchProperties, getInitialProperties } from "@/lib/supabase";
import {
  MAX_COMPARE_ITEMS,
  useVisitorPreferences,
} from "@/lib/visitor-preferences";
import type { Property } from "@/types";

function formatAmenityValue(val: unknown): string {
  if (val === true) return "Yes";
  if (val === false || val === undefined || val === null) return "No";
  return String(val);
}

export default function ComparePropertiesPage() {
  const { compareIds, toggleCompare, removeCompare, clearCompare } =
    useVisitorPreferences();
  const [properties, setProperties] = useState<Property[]>(ALL_PROPERTIES);
  const [addSelectValue, setAddSelectValue] = useState("");

  useEffect(() => {
    let mounted = true;
    Promise.resolve().then(() => {
      const cached = getInitialProperties();
      if (mounted && cached.length > 0) setProperties(cached);
    });
    fetchProperties().then((res) => {
      if (mounted && res.data.length > 0) {
        setProperties(res.data);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const compared = compareIds
    .map((id) => properties.find((p) => p.id === id))
    .filter((p): p is Property => Boolean(p));

  const availableToAdd = properties.filter((p) => !compareIds.includes(p.id));

  const handleAddProperty = () => {
    if (!addSelectValue) return;
    toggleCompare(addSelectValue);
    setAddSelectValue("");
  };

  const rows: Array<{
    label: string;
    render: (p: Property) => React.ReactNode;
  }> = [
    {
      label: "Offering Price",
      render: (p) => (
        <span className="font-semibold text-foreground">
          {p.formattedPrice}
        </span>
      ),
    },
    {
      label: "Listing Purpose",
      render: (p) => (p.purpose === "buy" ? "For Acquisition" : "Luxury Lease"),
    },
    {
      label: "Architecture",
      render: (p) => <span className="capitalize">{p.type}</span>,
    },
    {
      label: "Location",
      render: (p) => p.location,
    },
    {
      label: "Price per m²",
      render: (p) =>
        p.homeAreaSqM > 0
          ? `$${Math.round(p.price / p.homeAreaSqM).toLocaleString()}/m²`
          : "—",
    },
    {
      label: "Configuration",
      render: (p) => `${p.bhk} BHK`,
    },
    {
      label: "Bedrooms / Baths",
      render: (p) => `${p.bedrooms} Beds / ${p.bathrooms} Baths`,
    },
    {
      label: "Garage Bays",
      render: (p) => `${p.garage} Cars`,
    },
    {
      label: "Interior Home Area",
      render: (p) => `${p.homeAreaSqM.toLocaleString()} m²`,
    },
    {
      label: "Land Parcel Area",
      render: (p) => `${p.landAreaSqM.toLocaleString()} m²`,
    },
    {
      label: "Pool / Spa",
      render: (p) => formatAmenityValue(p.specs?.pool),
    },
    {
      label: "Landscaped Garden",
      render: (p) => formatAmenityValue(p.specs?.garden),
    },
    {
      label: "Smart Home",
      render: (p) => formatAmenityValue(p.specs?.smartHome),
    },
    {
      label: "Wine Cellar",
      render: (p) => formatAmenityValue(p.specs?.wineCellar),
    },
    {
      label: "Luxury Tier",
      render: (p) =>
        p.isLuxury ? (
          <span className="inline-flex items-center gap-1 font-medium text-accent">
            <Check className="size-3.5" /> Signature
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            <Minus className="size-3.5" /> Standard
          </span>
        ),
    },
    {
      label: "Key Features",
      render: (p) => (
        <div className="flex flex-wrap gap-1">
          {(p.features || []).slice(0, 4).map((f) => (
            <Badge
              key={f}
              variant="outline"
              className="border-border text-[10px]"
            >
              {f}
            </Badge>
          ))}
        </div>
      ),
    },
  ];

  return (
    <main className="min-h-screen bg-background pt-24 pb-24 text-foreground transition-colors duration-200">
      <div className="w-full px-5 sm:px-8 lg:px-14">
        <div className="mb-8 flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
          <div>
            <Link
              href="/properties"
              className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="size-3.5" />
              Back to Estates Catalog
            </Link>
            <h1 className="flex items-center gap-2.5 text-3xl font-normal tracking-tight sm:text-4xl">
              <GitCompareArrows className="size-6 text-accent" />
              Side-by-Side Comparison ({compared.length}/{MAX_COMPARE_ITEMS})
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
              Evaluate price, dimensions, locations, and signature amenities
              across up to four residences.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {compared.length < MAX_COMPARE_ITEMS &&
              availableToAdd.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <select
                    aria-label="Select property to add to comparison"
                    value={addSelectValue}
                    onChange={(e) => setAddSelectValue(e.target.value)}
                    className="h-9 rounded-[4px] border border-border bg-card px-3 text-xs text-foreground"
                  >
                    <option value="">Add property to compare...</option>
                    {availableToAdd.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} ({p.formattedPrice})
                      </option>
                    ))}
                  </select>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={!addSelectValue}
                    onClick={handleAddProperty}
                    className="h-9 gap-1 text-xs"
                  >
                    <Plus className="size-3.5" />
                    Add
                  </Button>
                </div>
              )}

            {compared.length > 0 && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={clearCompare}
                className="h-9 gap-1.5 text-xs text-destructive hover:text-destructive"
              >
                <Trash2 className="size-3.5" />
                Clear All
              </Button>
            )}
          </div>
        </div>

        {compared.length === 0 ? (
          <div className="border-y border-border py-14 text-center">
            <p className="text-sm text-muted-foreground">
              No properties selected to compare yet.
            </p>
            <Button
              size="sm"
              variant="primary"
              render={<Link href="/properties" />}
              className="mt-4 min-h-10 px-5"
            >
              Browse Properties
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-[2px] border border-border bg-card">
            <table className="w-full min-w-[680px] border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="w-44 bg-secondary/40 p-4 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                    Specification
                  </th>
                  {compared.map((prop) => (
                    <th key={prop.id} className="min-w-[210px] p-4 align-top">
                      <div className="relative overflow-hidden rounded-[2px] border border-border">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={prop.image}
                          alt={prop.title}
                          className="aspect-[4/3] w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removeCompare(prop.id)}
                          aria-label={`Remove ${prop.title}`}
                          className="absolute top-2 right-2 flex size-6 cursor-pointer items-center justify-center rounded-[4px] bg-image-overlay/85 text-image-overlay-foreground hover:bg-destructive"
                        >
                          <X className="size-3.5" />
                        </button>
                      </div>
                      <Link
                        href={`/properties/${prop.id}`}
                        className="mt-3 block text-sm font-semibold text-foreground hover:text-accent hover:underline"
                      >
                        {prop.title}
                      </Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {rows.map((row) => (
                  <tr key={row.label} className="hover:bg-secondary/30">
                    <td className="bg-secondary/40 px-4 py-3.5 font-medium text-muted-foreground">
                      {row.label}
                    </td>
                    {compared.map((prop) => (
                      <td
                        key={`${prop.id}-${row.label}`}
                        className="px-4 py-3.5 text-foreground"
                      >
                        {row.render(prop)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
