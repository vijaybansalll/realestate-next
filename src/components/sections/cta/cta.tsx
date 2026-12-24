import Image from "next/image";
import { siteConfig } from "@/config/site";
import {
  EditorialButton,
  EditorialLink,
} from "@/components/common/editorial-links";
import { MotionReveal } from "@/components/motion/reveal";
import {
  ClipWipeFrame,
  ScrollDepthLayer,
} from "@/components/motion/clip-wipe-frame";
import { HairlineRule } from "@/components/motion/hairline-rule";
import { StaggerTitle } from "@/components/motion/stagger-title";

export function CTA() {
  return (
    <section
      id="contact"
      aria-labelledby="private-advisory-heading"
      className="monograph-dark relative w-full overflow-hidden"
    >
      <HairlineRule
        orientation="horizontal"
        origin="left"
        duration={0.95}
        className="w-full"
      />

      <div className="grid w-full md:grid-cols-12">
        <div className="order-2 flex flex-col justify-between px-5 py-16 sm:px-8 sm:py-24 md:order-1 md:col-span-6 lg:px-14 lg:py-28">
          <div className="max-w-xl">
            <StaggerTitle
              as="h2"
              id="private-advisory-heading"
              text="Discuss a residence or private site commission"
              stagger={0.048}
              delay={0.04}
              duration={0.86}
              className="font-heading text-[clamp(2.75rem,5.2vw,5rem)] leading-[0.9] font-light tracking-[-0.025em] text-[#f5f4f0]"
            />

            <MotionReveal y={14} delay={0.18} duration={0.62}>
              <p className="mt-7 max-w-[44ch] text-base leading-relaxed text-[#a8a69e]">
                Arrange a private viewing or speak directly with a principal
                advisor regarding off-market homes and architectural
                feasibility.
              </p>
            </MotionReveal>

            <MotionReveal
              y={12}
              delay={0.24}
              duration={0.55}
              className="mt-10 flex flex-wrap items-center gap-6"
            >
              <EditorialButton
                href="/contact-us"
                tone="light"
                className="min-h-12 px-7 py-3"
              >
                Schedule a Viewing
              </EditorialButton>
              <EditorialLink href="/properties" tone="light">
                View Portfolio
              </EditorialLink>
            </MotionReveal>
          </div>

          <div className="mt-14 border-t border-white/15 pt-6">
            <div className="flex flex-col gap-2 text-sm text-[#a8a69e] sm:flex-row sm:items-center sm:gap-8">
              <a
                href={`mailto:${siteConfig.contact.email}`}
                className="arch-link-draw w-fit text-[#f5f4f0] hover:text-[#f0c446]"
              >
                {siteConfig.contact.email}
              </a>
              <a
                href={`tel:${siteConfig.contact.phone.replace(/[^0-9+]/g, "")}`}
                className="arch-link-draw w-fit tabular-nums hover:text-[#f5f4f0]"
              >
                {siteConfig.contact.phone}
              </a>
            </div>
          </div>
        </div>

        <ClipWipeFrame
          direction="right"
          duration={1.0}
          scaleFrom={1.05}
          className="relative order-1 min-h-80 md:order-2 md:col-span-6 md:min-h-[38rem]"
          innerClassName="relative h-full w-full"
        >
          <ScrollDepthLayer
            yRange={[-24, 24]}
            clip
            className="relative h-full min-h-80 w-full md:min-h-[38rem]"
          >
            <Image
              src="/images/canadian-wooden-house.jpg"
              alt="Timber-framed residence set in pine grounds"
              fill
              priority={false}
              className="scale-[1.1] object-cover object-center"
              sizes="(max-width: 768px) 100vw, 50vw"
            />
          </ScrollDepthLayer>
        </ClipWipeFrame>
      </div>
    </section>
  );
}

export default CTA;
