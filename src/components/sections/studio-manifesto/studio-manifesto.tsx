"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import {
  ClipWipeFrame,
  HairlineRule,
  ScrollDepthLayer,
  ScrollWordReveal,
  TextRollLabel,
} from "@/components/motion/scroll-choreography";

export function StudioManifesto() {
  return (
    <section
      aria-label="Architectural approach"
      className="relative w-full bg-background px-5 py-16 sm:px-8 sm:py-24 lg:px-14 lg:py-28"
    >
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-end lg:gap-10">
        <div className="lg:col-span-8">
          <ScrollWordReveal
            text="Private Canadian residences chosen for material honesty, daylight orientation, and the quiet permanence of stone, cedar, and glass."
            className="font-heading text-[clamp(2.15rem,4.8vw,4.65rem)] leading-[1.04] font-light tracking-[-0.02em] text-balance text-foreground"
          />

          <HairlineRule
            orientation="horizontal"
            origin="left"
            duration={0.9}
            delay={0.1}
            className="mt-10 max-w-2xl"
          />

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:max-w-2xl">
            <p className="text-[15px] leading-relaxed text-muted-foreground">
              Each residence in the collection is documented directly with its
              site geometry, natural light exposure, and regional market context
              across Ontario, British Columbia, Quebec, and Alberta.
            </p>
            <div className="flex flex-col items-start justify-between gap-5">
              <p className="text-[15px] leading-relaxed text-muted-foreground">
                We advise buyers and families seeking architectural homes or
                private site commissions with discretion and direct principal
                access.
              </p>
              <Link
                href="/properties"
                className="arch-link-draw--rest arch-arrow-trigger arch-roll-trigger inline-flex items-center gap-2 text-xs font-medium tracking-wide text-foreground hover:text-accent"
              >
                <TextRollLabel>Browse the monograph</TextRollLabel>
                <ArrowUpRight className="arch-arrow-icon size-3.5" />
              </Link>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4">
          <ClipWipeFrame
            direction="bottom"
            duration={0.95}
            scaleFrom={1.06}
            className="relative aspect-[4/5] w-full overflow-hidden rounded-xs bg-muted"
            innerClassName="h-full w-full"
          >
            <ScrollDepthLayer
              yRange={[-24, 24]}
              scaleRange={[1.12, 1.06]}
              clip
              className="relative h-full w-full"
            >
              <Image
                src="/images/estates/limestone-living-gallery.jpg"
                alt="Limestone gallery living room opening to an olive courtyard through steel-framed doors"
                fill
                sizes="(max-width: 1024px) 100vw, 33vw"
                className="object-cover object-center"
              />
            </ScrollDepthLayer>
          </ClipWipeFrame>
          <p className="mt-3 text-xs text-muted-foreground">
            Limestone, walnut millwork, and steel-framed garden apertures.
          </p>
        </div>
      </div>
    </section>
  );
}

export default StudioManifesto;
