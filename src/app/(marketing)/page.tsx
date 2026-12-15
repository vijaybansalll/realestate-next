import {
  HouseWalkthrough,
  Stats,
  FeaturedProperties,
  FeaturesBento,
  PropertiesMapSection,
  CTA,
} from "@/components/sections";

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
        showPropertyList={false}
        className="bg-card/50 py-16 sm:py-24"
      />

      <CTA />
    </main>
  );
}
