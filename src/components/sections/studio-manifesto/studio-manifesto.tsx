"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { EditorialLink } from "@/components/common/editorial-links";
import {
  ClipWipeFrame,
  ScrollDepthLayer,
} from "@/components/motion/clip-wipe-frame";
import { HairlineRule } from "@/components/motion/hairline-rule";
import { ScrollWordReveal } from "@/components/motion/scroll-word-reveal";

const MANIFESTO_EASE = [0.22, 1, 0.36, 1] as const;

export function StudioManifesto() {
  const reducedMotion = Boolean(useReducedMotion());

  return (
    <section
      aria-label="Architectural approach"
      className="relative w-full bg-background px-5 py-16 sm:px-8 sm:py-24 lg:px-14 lg:py-28"
    >
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-12 lg:grid-cols-12 lg:items-end lg:gap-12">
        <div className="lg:col-span-8">
          <ScrollWordReveal
            text="Private Canadian residences chosen for material honesty, daylight orientation, and the quiet permanence of stone, cedar, and glass."
            className="font-heading text-[clamp(2.15rem,4.8vw,4.65rem)] leading-[1.04] font-light tracking-[-0.02em] text-balance text-foreground"
          />

          <HairlineRule
            orientation="horizontal"
            origin="left"
            duration={0.95}
            delay={0.08}
            className="mt-10 max-w-2xl"
          />

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:max-w-2xl">
            <motion.p
              initial={reducedMotion ? false : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: "some" }}
              transition={{ duration: 0.65, delay: 0.08, ease: MANIFESTO_EASE }}
              className="text-[15px] leading-relaxed text-muted-foreground"
            >
              Each residence in the collection is documented directly with its
              site geometry, natural light exposure, and regional market context
              across Ontario, British Columbia, Quebec, and Alberta.
            </motion.p>

            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: "some" }}
              transition={{ duration: 0.65, delay: 0.18, ease: MANIFESTO_EASE }}
              className="flex flex-col items-start justify-between gap-5"
            >
              <p className="text-[15px] leading-relaxed text-muted-foreground">
                We advise buyers and families seeking architectural homes or
                private site commissions with discretion and direct principal
                access.
              </p>
              <EditorialLink href="/properties">
                Browse the monograph
              </EditorialLink>
            </motion.div>
          </div>
        </div>

        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: "some" }}
          transition={{ duration: 0.78, delay: 0.12, ease: MANIFESTO_EASE }}
          className="lg:col-span-4"
        >
          <ClipWipeFrame
            direction="bottom"
            duration={0.95}
            scaleFrom={1.06}
            className="relative aspect-[4/5] w-full overflow-hidden rounded-xs bg-muted"
            innerClassName="h-full w-full"
          >
            <ScrollDepthLayer
              yRange={[-24, 24]}
              scaleRange={[1.12, 1.05]}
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

          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 8 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={{ duration: 0.55, delay: 0.24, ease: MANIFESTO_EASE }}
            className="mt-3.5 flex items-center gap-3"
          >
            <span className="h-px w-6 shrink-0 bg-accent" aria-hidden="true" />
            <p className="text-xs text-muted-foreground">
              Limestone, walnut millwork, and steel-framed garden apertures.
            </p>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

export default StudioManifesto;
