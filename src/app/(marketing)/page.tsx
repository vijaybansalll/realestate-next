import {
  HouseWalkthrough,
  AccordionGallery,
  SpatialTransformation,
  FeaturedProperties,
  PropertiesMapSection,
  StickyShowcase,
  Stats,
  CTA,
} from "@/components/sections";
import { SectionHeader } from "@/components/common";
import { PORTFOLIO_GALLERY_ITEMS } from "@/data";

export default function Home() {
  return (
    <main className="relative min-h-screen bg-background font-sans text-foreground transition-colors duration-200">
      <HouseWalkthrough />

      <div className="bg-background">
        <FeaturedProperties />

        <Stats />

        <section
          id="properties"
          className="w-full scroll-mt-24 border-y border-border/70 bg-secondary/20 px-5 py-16 sm:px-8 sm:py-24 lg:px-14"
        >
          <div className="w-full">
            <SectionHeader
              align="center"
              badge="Residential Categories"
              title="Homes Defined by Proportion & Material"
              size="lg"
              description="Coastal glass pavilions, hillside limestone houses, and timber residences positioned for light and natural shelter."
              className="mb-10 sm:mb-14"
            />

            <AccordionGallery
              items={PORTFOLIO_GALLERY_ITEMS}
              defaultIndex={0}
              expandRatio={0.52}
              trigger="hover"
              accentColor="var(--accent)"
              overlayColor="var(--card)"
              textColor="var(--card-foreground)"
              grayscale={false}
              showLabels
              className="residential-categories-gallery"
              duration={0.45}
              ease="power2.out"
              parallax={0.2}
              tilt={0}
              stagger={0.04}
              height={460}
              gap={12}
              radius={2}
              orientation="horizontal"
              autoPlay={false}
              pauseOnHover={true}
            />
          </div>
        </section>

        <SpatialTransformation />
      </div>

      <PropertiesMapSection
        id="locations-map"
        showPropertyList={false}
        className="bg-card/50 py-16 sm:py-24"
      />

      <section
        id="showcase"
        className="w-full px-5 py-16 sm:px-8 sm:py-24 lg:px-14"
      >
        <SectionHeader
          align="center"
          badge="Material Studies"
          title="Architectural Perspectives"
          description="Completed commissions alongside early site plans and structural timber studies."
          size="lg"
          className="mb-0"
        />
        <StickyShowcase />
      </section>

      <CTA />
    </main>
  );
}
