import { siteConfig } from "@/config/site";
import { resolveListingCurrency, resolvePropertyCoordinates } from "@/lib/geo";
import type { Property } from "@/types";

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export function toAbsoluteUrl(pathOrUrl: string): string {
  if (!pathOrUrl) return siteConfig.url;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const normalized = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
  return `${siteConfig.url}${normalized}`;
}

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function buildOrganizationJsonLd() {
  return {
    "@type": "RealEstateAgent",
    "@id": `${siteConfig.url}/#organization`,
    name: siteConfig.name,
    url: siteConfig.url,
    description: siteConfig.description,
    logo: toAbsoluteUrl("/icon.png"),
    image: toAbsoluteUrl("/images/canadian-wooden-house.jpg"),
    email: siteConfig.contact.email,
    telephone: siteConfig.contact.phone,
    address: {
      "@type": "PostalAddress",
      streetAddress: "181 Bay Street, Suite 2400",
      addressLocality: "Toronto",
      addressRegion: "ON",
      postalCode: "M5J 2T3",
      addressCountry: "CA",
    },
    areaServed: ["Ontario", "British Columbia", "Quebec", "Alberta", "Canada"],
    sameAs: [siteConfig.social.instagram, siteConfig.social.linkedin],
  };
}

export function buildWebsiteJsonLd() {
  return {
    "@type": "WebSite",
    "@id": `${siteConfig.url}/#website`,
    url: siteConfig.url,
    name: siteConfig.name,
    description: siteConfig.description,
    inLanguage: "en-CA",
    publisher: {
      "@id": `${siteConfig.url}/#organization`,
    },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${siteConfig.url}/properties?search={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function buildBreadcrumbJsonLd(items: BreadcrumbItem[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: toAbsoluteUrl(item.path),
    })),
  };
}

export function buildHomeGraphJsonLd() {
  const organization = buildOrganizationJsonLd();
  const website = buildWebsiteJsonLd();
  return {
    "@context": "https://schema.org",
    "@graph": [organization, website] as [typeof organization, typeof website],
  };
}

export function buildCollectionPageJsonLd() {
  const page = {
    "@type": "CollectionPage" as const,
    "@id": `${siteConfig.url}/properties#webpage`,
    url: toAbsoluteUrl("/properties"),
    name: `Selected Residences | ${siteConfig.name}`,
    description:
      "Browse architectural houses, villas, and city residences available for acquisition and seasonal lease across Canada.",
    isPartOf: { "@id": `${siteConfig.url}/#website` },
    inLanguage: "en-CA",
  };
  const breadcrumb = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Estates", path: "/properties" },
  ]);
  return {
    "@context": "https://schema.org",
    "@graph": [page, breadcrumb] as [typeof page, typeof breadcrumb],
  };
}

export function buildContactPageJsonLd() {
  const page = {
    "@type": "ContactPage" as const,
    "@id": `${siteConfig.url}/contact-us#webpage`,
    url: toAbsoluteUrl("/contact-us"),
    name: `Contact Us & Private Advisory | ${siteConfig.name}`,
    description: `Connect with the ${siteConfig.name} private advisory team regarding architectural estates and off-market acquisitions.`,
    isPartOf: { "@id": `${siteConfig.url}/#website` },
    mainEntity: { "@id": `${siteConfig.url}/#organization` },
  };
  const breadcrumb = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Contact Us", path: "/contact-us" },
  ]);
  return {
    "@context": "https://schema.org",
    "@graph": [page, breadcrumb] as [typeof page, typeof breadcrumb],
  };
}

export function buildRealEstateListingJsonLd(property: Property) {
  const rawImages =
    property.images && property.images.length > 0
      ? property.images
      : [property.image];
  const images = rawImages
    .filter((img): img is string => Boolean(img && !img.startsWith("data:")))
    .map((img) => toAbsoluteUrl(img));
  const coords = resolvePropertyCoordinates(property);
  const currency = resolveListingCurrency(property);
  const listingUrl = toAbsoluteUrl(`/properties/${property.id}`);

  const availability =
    property.listingStatus === "sold" || property.listingStatus === "leased"
      ? "https://schema.org/SoldOut"
      : "https://schema.org/InStock";

  const listing = {
    "@type": "RealEstateListing" as const,
    "@id": `${listingUrl}#listing`,
    name: property.title,
    description:
      property.description?.trim() ||
      `${property.bhk} BHK ${property.type} in ${property.location}`,
    url: listingUrl,
    image: images,
    datePosted: property.createdAt || undefined,
    dateModified: property.updatedAt || undefined,
    address: {
      "@type": "PostalAddress" as const,
      addressLocality: property.location,
      addressCountry: "CA",
    },
    geo: {
      "@type": "GeoCoordinates" as const,
      latitude: coords.lat,
      longitude: coords.lng,
    },
    offers: {
      "@type": "Offer" as const,
      price: property.price,
      priceCurrency: currency,
      availability,
      url: listingUrl,
      seller: {
        "@type": "RealEstateAgent" as const,
        name: siteConfig.name,
        url: siteConfig.url,
      },
    },
    numberOfRooms: property.bedrooms,
    numberOfBedrooms: property.bedrooms,
    numberOfBathroomsTotal: property.bathrooms,
    floorSize: {
      "@type": "QuantitativeValue" as const,
      value: property.homeAreaSqM,
      unitCode: "MTK",
    },
  };
  const breadcrumb = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Estates", path: "/properties" },
    { name: property.title, path: `/properties/${property.id}` },
  ]);

  return {
    "@context": "https://schema.org",
    "@graph": [listing, breadcrumb] as [typeof listing, typeof breadcrumb],
  };
}
