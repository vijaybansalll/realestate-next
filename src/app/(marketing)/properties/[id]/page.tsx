import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPin, ArrowLeft, ChevronDown } from "lucide-react";
import { ALL_PROPERTIES } from "@/data/properties";
import { fetchPropertyById, fetchProperties } from "@/lib/supabase";
import { siteConfig } from "@/config/site";
import { PropertyGridGallery } from "@/components/properties/property-grid-gallery";
import { PropertySpecsGrid } from "@/components/properties/property-specs-grid";
import { PropertyCard } from "@/components/properties/property-card";
import { PropertyDetailInquiryForm } from "@/components/properties/property-detail-inquiry-form";
import { PropertyNearbyPois } from "@/components/properties/property-nearby-pois";
import { PropertyVerifiedBadge } from "@/components/properties/listing-freshness-badge";
import { PropertyDetailActions } from "@/components/properties/property-detail-actions";
import { RecentlyViewedSection } from "@/components/properties/recently-viewed-section";
import { PropertyDetailMap } from "@/components/maps/property-detail-map";
import { getRecommendedProperties } from "@/lib/recommendations";
import { resolvePropertyCoordinates } from "@/lib/geo";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;
  const propRes = await fetchPropertyById(id);
  const property = propRes.data || ALL_PROPERTIES.find((p) => p.id === id);

  if (!property) {
    return {
      title: `Estate Not Found | ${siteConfig.name}`,
      description:
        "The requested architectural listing could not be found in our portfolio.",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const pageTitle = `${property.title} — ${property.location} | ${siteConfig.name}`;
  const summaryFallback = `${property.bhk} BHK ${property.type} in ${property.location} (${property.homeAreaSqM} m², ${property.formattedPrice}) available ${property.purpose === "buy" ? "for acquisition" : "for luxury lease"}.`;
  const description = property.description?.trim() || summaryFallback;
  const canonicalPath = `/properties/${property.id}`;
  const ogImages = (
    property.images && property.images.length > 0
      ? property.images.slice(0, 4)
      : [property.image]
  )
    .filter((img): img is string => Boolean(img && !img.startsWith("data:")))
    .map((url) => ({
      url,
      width: 1200,
      height: 800,
      alt: `${property.title} in ${property.location}`,
    }));

  return {
    title: pageTitle,
    description,
    keywords: [
      property.title,
      property.location,
      property.type,
      property.purpose === "buy" ? "luxury estate for sale" : "luxury lease",
      ...(property.features || []),
    ],
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      title: pageTitle,
      description,
      url: `${siteConfig.url}${canonicalPath}`,
      siteName: siteConfig.name,
      type: "website",
      images: ogImages,
    },
    twitter: {
      card: "summary_large_image",
      title: pageTitle,
      description,
      images: ogImages.map((img) => img.url),
    },
  };
}

export default async function PropertyDetailPage({ params }: PageProps) {
  const { id } = await params;
  const [propRes, allPropsRes] = await Promise.all([
    fetchPropertyById(id),
    fetchProperties(),
  ]);
  const allProps =
    allPropsRes.data.length > 0 ? allPropsRes.data : ALL_PROPERTIES;
  const property =
    propRes.data ||
    allProps.find((p) => p.id === id) ||
    ALL_PROPERTIES.find((p) => p.id === id);

  if (!property) {
    notFound();
  }

  const allImages =
    property.images && property.images.length > 0
      ? property.images
      : [property.image];

  const coords = resolvePropertyCoordinates(property);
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
      priceCurrency: "USD",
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

  return (
    <main className="min-h-screen bg-background pt-24 pb-24 text-foreground transition-colors duration-200 sm:pt-28">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <div className="w-full px-5 sm:px-8 lg:px-14">
        {/* Navigation & Breadcrumb */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/properties"
            className="inline-flex items-center gap-2 rounded-[4px] border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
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

        {/* Primary Listing Header: Title, Location, Price, Save/Compare */}
        <div className="mb-12 flex flex-col justify-between gap-6 border-b border-border/70 pb-8 md:flex-row md:items-end">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2.5 text-xs text-muted-foreground">
              <span className="font-medium text-foreground">
                {property.purpose === "buy"
                  ? "For Acquisition"
                  : "Private Lease"}
              </span>
              <span>·</span>
              <span className="capitalize">{property.type}</span>
              <span>·</span>
              <span>
                {property.bedrooms} Beds · {property.bathrooms} Baths ·{" "}
                {property.homeAreaSqM} m²
              </span>
              <PropertyVerifiedBadge
                verified={property.verified}
                note={property.verifiedNote}
              />
            </div>

            <h1 className="font-heading text-4xl font-normal tracking-tight text-foreground sm:text-5xl">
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
              <span className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                {property.formattedPrice}
              </span>
            </div>

            <PropertyDetailActions
              propertyId={property.id}
              propertyTitle={property.title}
            />
          </div>
        </div>

        {/* Photography First */}
      </div>

      <div className="mb-16">
        <PropertyGridGallery images={allImages} title={property.title} />
      </div>

      <div className="w-full px-5 sm:px-8 lg:px-14">
        {/* Deliberate Rhythm: Overview & Inquiry Up Front; Secondary Specs Below */}
        <div className="grid grid-cols-1 gap-14 lg:grid-cols-3">
          <div className="space-y-12 lg:col-span-2">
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
              <PropertyDetailMap property={property} />
            </section>

            {/* Collapsible Secondary Information */}
            <div className="divide-y divide-border/70 border-y border-border/70">
              <details className="group py-6">
                <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-medium text-foreground">
                  <span>Specifications &amp; Amenities</span>
                  <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" />
                </summary>
                <div className="pt-6">
                  <PropertySpecsGrid property={property} />
                </div>
              </details>

              <details className="group py-6">
                <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-medium text-foreground">
                  <span>Nearby Points of Interest</span>
                  <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" />
                </summary>
                <div className="pt-6">
                  <PropertyNearbyPois property={property} />
                </div>
              </details>
            </div>
          </div>

          {/* Primary Single Inquiry Column */}
          <div className="lg:col-span-1">
            <div className="border-t border-border/70 pt-8 lg:sticky lg:top-28 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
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
                View Full Catalog →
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
