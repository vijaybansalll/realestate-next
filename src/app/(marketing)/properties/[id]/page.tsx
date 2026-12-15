import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ALL_PROPERTIES } from "@/data/properties";
import { fetchPropertyById, fetchProperties } from "@/lib/supabase";
import { siteConfig } from "@/config/site";
import { PropertyDetailView } from "@/components/properties/property-detail-view";
import { LocalPropertyDetailClient } from "@/components/properties/local-property-detail-client";

const getCachedPropertyById = cache((id: string) => fetchPropertyById(id));
const getCachedProperties = cache(() => fetchProperties());

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;
  const propRes = await getCachedPropertyById(id);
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
    getCachedPropertyById(id),
    getCachedProperties(),
  ]);
  const allProps =
    allPropsRes.data.length > 0 ? allPropsRes.data : ALL_PROPERTIES;
  const property =
    propRes.data ||
    allProps.find((p) => p.id === id) ||
    ALL_PROPERTIES.find((p) => p.id === id);

  if (!property) {
    if (id.startsWith("prop-")) {
      return <LocalPropertyDetailClient propertyId={id} />;
    }
    notFound();
  }

  return <PropertyDetailView property={property} allProps={allProps} />;
}
