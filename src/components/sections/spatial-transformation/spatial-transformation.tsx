"use client";

import Image from "next/image";
import { BeforeAfterSlider } from "./before-after-slider";
import { SectionHeader } from "@/components/common";

export function SpatialTransformation() {
  return (
    <section
      id="transformation"
      className="w-full scroll-mt-24 px-5 py-16 sm:px-8 sm:py-24 lg:px-14"
    >
      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        <div className="w-full max-w-xl">
          <SectionHeader
            badge="Transformation"
            title="Restoration & Spatial Architecture"
            titleAs="h3"
            size="default"
            description="Every property undergoes a comprehensive visual and architectural assessment. Drag the slider to witness our bespoke spatial staging and atmospheric illumination."
          />
        </div>

        <div className="w-full overflow-hidden rounded-[2px] border border-border/70 bg-card shadow-[0_14px_36px_-22px_rgba(36,35,33,0.22)]">
          <BeforeAfterSlider
            showLabels
            className="aspect-[4/3] h-full w-full rounded-none"
            labels={{
              before: "Architectural Blueprint",
              after: "Property Built",
            }}
            before={
              <div className="relative h-full w-full">
                <Image
                  src="/architect-blueprint-plan.png"
                  alt="Architectural property map blueprint"
                  fill
                  draggable={false}
                  className="object-cover object-center"
                  sizes="(max-width: 1024px) 100vw, 55vw"
                />
              </div>
            }
            after={
              <div className="relative h-full w-full">
                <Image
                  src="/property-built-after.png"
                  alt="Completed architectural property built"
                  fill
                  draggable={false}
                  className="object-cover object-center"
                  sizes="(max-width: 1024px) 100vw, 55vw"
                />
              </div>
            }
          />
        </div>
      </div>
    </section>
  );
}

export default SpatialTransformation;
