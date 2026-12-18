import type { Metadata } from "next";
import { HouseWalkthrough } from "@/components/sections/hero-walkthrough/house-walkthrough";
import { Stats } from "@/components/sections/stats/stats";
import { FeaturedProperties } from "@/components/sections/featured-properties/featured-properties";
import { FeaturesBento } from "@/components/sections/features-bento/features-bento";
import { PropertiesMapSection } from "@/components/sections/properties-map/properties-map-section";
import { CTA } from "@/components/sections/cta/cta";
import { siteConfig } from "@/config/site";
import { buildHomeGraphJsonLd, serializeJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: {
    absolute: siteConfig.title,
  },
  description: siteConfig.description,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: siteConfig.title,
    description: siteConfig.description,
    url: siteConfig.url,
    siteName: siteConfig.name,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.title,
    description: siteConfig.description,
  },
};

export default function Home() {
  const jsonLd = buildHomeGraphJsonLd();

  return (
    <main className="relative min-h-screen bg-background font-sans text-foreground transition-colors duration-200">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(jsonLd),
        }}
      />
      <HouseWalkthrough />

      <Stats />

      <div className="bg-background">
        <FeaturedProperties />
      </div>

      <FeaturesBento />

      <PropertiesMapSection
        id="locations-map"
        compact={true}
        showSearchAndPurpose={false}
        showPropertyList={false}
        className="py-16 sm:py-24"
      />

      <CTA />
    </main>
  );
}
