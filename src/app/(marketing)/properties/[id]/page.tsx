import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getCachedProperties,
  getCachedPropertyById,
} from "@/lib/properties-server";
import { siteConfig } from "@/config/site";
import { toAbsoluteUrl } from "@/lib/seo";
import { PropertyDetailView } from "@/components/properties/property-detail-view";
import { LocalPropertyDetailClient } from "@/components/properties/local-property-detail-client";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;
  const propRes = await getCachedPropertyById(id);
  const property = propRes.data;

  if (!property) {
    return {
      title: "Estate Not Found",
      description:
        "The requested architectural listing could not be found in our portfolio.",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const pageTitle = `${property.title} — ${property.location}`;
  const fullTitle = `${pageTitle} | ${siteConfig.name}`;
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
      url: toAbsoluteUrl(url),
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
      title: fullTitle,
      description,
      url: toAbsoluteUrl(canonicalPath),
      siteName: siteConfig.name,
      type: "website",
      images: ogImages,
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: ogImages.map((img) => img.url),
    },
  };
}

export default async function PropertyDetailPage({ params }: PageProps) {
  const { id } = await params;
  const [propRes, allPropsRes] = await Promise.all([
    getCachedPropertyById(id),
    getCachedProperties(),
  ]);
  const allProps = allPropsRes.data;
  const property = propRes.data || allProps.find((p) => p.id === id);

  if (!property) {
    if (id.startsWith("prop-")) {
      return <LocalPropertyDetailClient propertyId={id} />;
    }
    notFound();
  }

  return <PropertyDetailView property={property} allProps={allProps} />;
}
