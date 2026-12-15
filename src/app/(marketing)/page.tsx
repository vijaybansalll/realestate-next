import { HouseWalkthrough } from "@/components/sections/hero-walkthrough/house-walkthrough";
import { Stats } from "@/components/sections/stats/stats";
import { FeaturedProperties } from "@/components/sections/featured-properties/featured-properties";
import { FeaturesBento } from "@/components/sections/features-bento/features-bento";
import { PropertiesMapSection } from "@/components/sections/properties-map/properties-map-section";
import { CTA } from "@/components/sections/cta/cta";

export default function Home() {
  return (
    <main className="relative min-h-screen bg-background font-sans text-foreground transition-colors duration-200">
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
