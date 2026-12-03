"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Bookmark, GitCompareArrows, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PropertyCard, PropertyInquiryModal } from "@/components/properties";
import { RecentlyViewedSection } from "@/components/properties/recently-viewed-section";
import { ListingAlertsWidget } from "@/components/properties/listing-alerts-widget";
import { PropertyQuickViewSheet } from "@/components/properties/property-quick-view-sheet";
import { selectPropertiesByIds, useProperties } from "@/hooks";
import { useVisitorPreferences } from "@/lib/visitor-preferences";
import type { Property } from "@/types";

export default function SavedPropertiesPage() {
  const { savedIds, clearSaved } = useVisitorPreferences();
  const { properties } = useProperties();
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(
    null
  );
  const [quickViewProperty, setQuickViewProperty] = useState<Property | null>(
    null
  );

  const savedProperties = useMemo(
    () => selectPropertiesByIds(savedIds, properties),
    [savedIds, properties]
  );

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
              <Bookmark className="size-6 text-accent" />
              Saved Properties ({savedProperties.length})
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
              Your bookmarked estates and residences saved across visits in this
              browser.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              render={<Link href="/compare" />}
              className="gap-1.5 text-xs"
            >
              <GitCompareArrows className="size-3.5 text-muted-foreground" />
              Compare Properties
            </Button>

            {savedProperties.length > 0 && (
              <Button
                size="sm"
                variant="outline"
                onClick={clearSaved}
                className="gap-1.5 text-xs text-destructive hover:text-destructive"
              >
                <Trash2 className="size-3.5" />
                Clear Saved
              </Button>
            )}
          </div>
        </div>

        {savedProperties.length === 0 ? (
          <div className="border-y border-border py-14 text-center">
            <p className="text-sm text-muted-foreground">
              You have not saved any properties yet.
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
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {savedProperties.map((prop) => (
              <PropertyCard
                key={prop.id}
                property={prop}
                onInquire={(p) => setSelectedProperty(p)}
                onQuickView={(p) => setQuickViewProperty(p)}
              />
            ))}
          </div>
        )}

        <RecentlyViewedSection properties={properties} />
        <ListingAlertsWidget />
      </div>

      <PropertyQuickViewSheet
        property={quickViewProperty}
        onClose={() => setQuickViewProperty(null)}
        onInquire={(p) => setSelectedProperty(p)}
      />

      <PropertyInquiryModal
        property={selectedProperty}
        onClose={() => setSelectedProperty(null)}
      />
    </main>
  );
}
