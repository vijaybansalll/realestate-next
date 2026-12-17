import Link from "next/link";
import {
  MapPin,
  ArrowLeft,
} from "lucide-react";
import type { Property } from "@/types";
import { siteConfig } from "@/config/site";
import { MotionAccordion } from "@/components/motion/reveal";
import { PropertyGridGallery } from "@/components/properties/property-grid-gallery";
import { PropertySpecsGrid } from "@/components/properties/property-specs-grid";
import { PropertyCard } from "@/components/properties/property-card";
import { PropertyDetailInquiryForm } from "@/components/properties/property-detail-inquiry-form";
import { PropertyNearbyPois } from "@/components/properties/property-nearby-pois";
import {
  ListingStatusBadge,
  PropertyVerifiedBadge,
} from "@/components/properties/listing-freshness-badge";
import { PropertyActivityTimeline } from "@/components/properties/property-activity-timeline";
import { PropertyDetailActions } from "@/components/properties/property-detail-actions";
import { RecentlyViewedSection } from "@/components/properties/recently-viewed-section";
import { LazyPropertyDetailMap } from "@/components/maps/lazy-property-detail-map";
import { resolveListingStatus } from "@/lib/freshness";
import { getRecommendedProperties } from "@/lib/recommendations";
import { resolveListingCurrency, resolvePropertyCoordinates } from "@/lib/geo";

interface PropertyDetailViewProps {
  property: Property;
  allProps: Property[];
}

export function PropertyDetailView({
  property,
  allProps,
}: PropertyDetailViewProps) {
  const allImages =
    property.images && property.images.length > 0
      ? property.images
      : [property.image];

  const coords = resolvePropertyCoordinates(property);
  const currency = resolveListingCurrency(property);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: property.title,
    description:
      property.description ||
      `${property.bhk} BHK ${property.type} in ${property.location}`,
    url: `${siteConfig.url}/properties/${property.id}`,
    image: allImages.filter((img) => !img.startsWith("data:")),
    address: {
      "@type": "PostalAddress",
      addressLocality: property.location,
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: coords.lat,
      longitude: coords.lng,
    },
    offers: {
      "@type": "Offer",
      price: property.price,
      priceCurrency: currency,
      availability: "https://schema.org/InStock",
    },
    numberOfRooms: property.bedrooms,
    floorSize: {
      "@type": "QuantitativeValue",
      value: property.homeAreaSqM,
      unitCode: "MTK",
    },
  };

  // Personalized recommendations scored by location, budget, type, and features
  const recommendations = getRecommendedProperties(property, allProps, 3);
  const listingStatus = resolveListingStatus(property);

  return (
    <main className="min-h-screen bg-background pb-24 text-foreground transition-colors duration-200">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      {/* Property Images Gallery First (serves as top hero stage behind transparent navbar) */}
      <PropertyGridGallery
        images={allImages}
        title={property.title}
        asHero
      />

      <div className="w-full px-5 pt-6 sm:px-8 sm:pt-8 lg:px-14">
        {/* Navigation & Breadcrumb */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/properties"
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            <span>Back to Estates</span>
          </Link>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Link href="/" className="transition-colors hover:text-foreground">
              Home
            </Link>
            <span>/</span>
            <Link
              href="/properties"
              className="transition-colors hover:text-foreground"
            >
              Estates
            </Link>
            <span>/</span>
            <span className="max-w-[180px] truncate text-foreground sm:max-w-xs">
              {property.title}
            </span>
          </div>
        </div>

        {/* Primary Listing Header: Title, Location, Price, Save Action */}
        <div className="mb-10 flex flex-col justify-between gap-6 border-b border-border/70 pb-7 sm:mb-12 sm:pb-8 md:flex-row md:items-end">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground sm:gap-2.5">
              <span className="font-medium text-foreground">
                {property.purpose === "buy"
                  ? "For Acquisition"
                  : "Private Lease"}
              </span>
              <span>-</span>
              <span className="capitalize">{property.type}</span>
              <span>-</span>
              <span>
                {property.bhk} BHK - {property.homeAreaSqM} m²
              </span>
              <ListingStatusBadge status={listingStatus} />
              <PropertyVerifiedBadge
                verified={property.verified}
                note={property.verifiedNote}
              />
            </div>

            <h1 className="font-heading text-3xl font-normal tracking-tight text-foreground sm:text-5xl">
              {property.title}
            </h1>

            <a
              href="#property-location-map"
              className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              <MapPin className="size-4 shrink-0 text-accent" />
              <span className="underline-offset-4 hover:underline">
                {property.location}
              </span>
            </a>
          </div>

          <div className="flex flex-col gap-3 md:items-end">
            <div>
              <span className="block text-xs text-muted-foreground md:text-right">
                Offering Price
              </span>
              <span className="text-2xl font-semibold tracking-tight text-foreground sm:text-4xl">
                {property.formattedPrice}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 md:justify-end">
              <PropertyDetailActions
                propertyId={property.id}
                propertyTitle={property.title}
              />
              <a
                href="#inquire-privately"
                className="inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-xs font-medium text-primary-foreground shadow-xs transition-all hover:opacity-92 active:scale-[0.98] lg:hidden"
              >
                Inquire Privately
              </a>
            </div>
          </div>
        </div>

        {/* Deliberate Rhythm: Overview & Inquiry Up Front; Secondary Specs Below */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-3 lg:gap-14">
          <div className="space-y-10 sm:space-y-12 lg:col-span-2">
            {/* Overview */}
            <section className="space-y-4">
              <h2 className="font-heading text-2xl font-normal tracking-tight text-foreground sm:text-3xl">
                Architecture &amp; Setting
              </h2>
              <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                {property.description}
              </p>
            </section>

            {/* Always-Visible Exact Property Location Map */}
            <section
              id="property-location-map"
              className="scroll-mt-28 border-t border-border/70 pt-10"
            >
              <LazyPropertyDetailMap property={property} />
            </section>

            {/* Collapsible Secondary Information */}
            <div className="divide-y divide-border/70 border-y border-border/70">
              <MotionAccordion
                defaultOpen
                className="py-6"
                triggerClassName="text-sm font-medium text-foreground"
                title={<span>Specifications &amp; Amenities</span>}
                bodyClassName="pt-6"
              >
                <PropertySpecsGrid property={property} />
              </MotionAccordion>

              <MotionAccordion
                defaultOpen
                className="py-6"
                triggerClassName="text-sm font-medium text-foreground"
                title={<span>Nearby Points of Interest</span>}
                bodyClassName="pt-6"
              >
                <PropertyNearbyPois property={property} />
              </MotionAccordion>
            </div>

            {/* Listing Activity & Status History */}
            <PropertyActivityTimeline property={property} />
          </div>

          {/* Primary Single Inquiry Column */}
          <div id="inquire-privately" className="scroll-mt-24 lg:col-span-1">
            <div className="space-y-6 border-t border-border/70 pt-8 lg:sticky lg:top-28 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
              <div className="border-b border-border pb-4">
                <h2 className="font-heading text-2xl font-normal tracking-tight text-foreground">
                  Inquire Privately
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Arrange a private showing or request property documentation.
                </p>
              </div>

              <PropertyDetailInquiryForm property={property} />
            </div>
          </div>
        </div>

        {/* Recommended Estates Showcase */}
        {recommendations.length > 0 && (
          <section className="mt-20 border-t border-border pt-12">
            <div className="mb-8 flex items-end justify-between">
              <div>
                <span className="text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase">
                  Tailored Recommendations
                </span>
                <h2 className="mt-1 font-heading text-2xl font-normal tracking-tight text-foreground sm:text-3xl">
                  Similar Residences
                </h2>
              </div>
              <Link
                href="/properties"
                className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                View Full Catalog 
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {recommendations.map((rec) => (
                <PropertyCard
                  key={rec.property.id}
                  property={rec.property}
                  matchReasons={rec.matchReasons}
                />
              ))}
            </div>
          </section>
        )}

        {/* Recently Viewed Estates */}
        <RecentlyViewedSection
          excludePropertyId={property.id}
          properties={allProps}
        />
      </div>
    </main>
  );
}
