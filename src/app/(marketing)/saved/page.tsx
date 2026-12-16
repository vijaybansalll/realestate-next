"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { MOTION_EASE, MOTION_SPRING } from "@/components/motion/reveal";
import { ArrowLeft, Bookmark, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PropertyCard, PropertyInquiryModal } from "@/components/properties";
import { RecentlyViewedSection } from "@/components/properties/recently-viewed-section";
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
    <main className="min-h-screen bg-background pb-24 text-foreground transition-colors duration-200">
      <section
        data-page-hero="true"
        className="relative isolate flex min-h-[38svh] items-end overflow-hidden bg-[#171716] text-white sm:min-h-[44svh]"
      >
        <Image
          src="/images/estates/alpine-timber-retreat.jpg"
          alt="Saved residences portfolio backdrop"
          fill
          priority
          sizes="100vw"
          className="-z-10 object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-32 bg-gradient-to-b from-black/70 via-black/35 to-transparent sm:h-40"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-t from-black/80 via-black/45 to-black/15"
        />

        <div className="relative z-20 flex w-full flex-col justify-between gap-4 px-5 pt-32 pb-10 sm:flex-row sm:items-end sm:px-8 sm:pt-36 sm:pb-12 lg:px-14">
          <div>
            <Link
              href="/properties"
              className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-white/80 transition-colors hover:text-white"
            >
              <ArrowLeft className="size-3.5" />
              Back to Estates Catalog
            </Link>
            <h1 className="flex items-center gap-2.5 font-heading text-3xl font-normal tracking-tight text-white sm:text-5xl">
              <Bookmark className="size-6 text-white/90 sm:size-7" />
              Saved Properties ({savedProperties.length})
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-white/80">
              Your bookmarked estates and residences saved across visits in this
              browser.
            </p>
          </div>

          {savedProperties.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={clearSaved}
                className="gap-1.5 border-white/30 bg-black/40 text-xs text-white backdrop-blur-sm hover:bg-white/15 hover:text-white"
              >
                <Trash2 className="size-3.5" />
                Clear Saved
              </Button>
            </div>
          )}
        </div>
      </section>

      <div className="w-full px-5 pt-10 sm:px-8 sm:pt-14 lg:px-14">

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
            <AnimatePresence mode="popLayout">
              {savedProperties.map((prop, index) => (
                <motion.div
                  key={prop.id}
                  layout="position"
                  initial={{ opacity: 0, y: 16, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  transition={{
                    duration: 0.4,
                    delay: Math.min(index, 6) * 0.05,
                    ease: MOTION_EASE,
                    layout: MOTION_SPRING,
                  }}
                >
                  <PropertyCard
                    property={prop}
                    onInquire={(p) => setSelectedProperty(p)}
                    onQuickView={(p) => setQuickViewProperty(p)}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}

        <RecentlyViewedSection properties={properties} />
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
