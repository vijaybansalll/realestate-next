"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useProperties } from "@/hooks";
import { MotionPulse } from "@/components/motion/primitives";
import { PropertyDetailView } from "@/components/properties/property-detail-view";

interface LocalPropertyDetailClientProps {
  propertyId: string;
}

export function LocalPropertyDetailClient({
  propertyId,
}: LocalPropertyDetailClientProps) {
  const { properties, isLoaded } = useProperties({ enabled: true });
  const matched = properties.find((p) => p.id === propertyId);

  if (matched) {
    return <PropertyDetailView property={matched} allProps={properties} />;
  }

  if (!isLoaded) {
    return (
      <main className="min-h-screen bg-background px-5 pt-28 pb-24 sm:px-8 lg:px-14">
        <MotionPulse className="space-y-6">
          <div className="h-8 w-36 rounded bg-muted" />
          <div className="h-12 w-2/3 rounded bg-muted" />
          <div className="h-90 w-full rounded bg-muted" />
        </MotionPulse>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background px-5 pt-28 pb-24 text-foreground sm:px-8 lg:px-14">
      <div className="mx-auto max-w-xl rounded-lg border border-border bg-card p-8 text-center">
        <h1 className="font-heading text-3xl font-normal tracking-tight text-foreground">
          Estate Not Found
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This listing is no longer available in the active catalog or local
          browser cache.
        </p>
        <Link
          href="/properties"
          className="mt-6 inline-flex items-center gap-2 rounded-lg border border-border bg-primary px-4 py-2 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <ArrowLeft className="size-3.5" />
          <span>Browse All Estates</span>
        </Link>
      </div>
    </main>
  );
}
