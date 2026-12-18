import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import {
  SectionBadge,
  SectionHeading,
  SectionDescription,
} from "@/components/common";
import { MotionParallax, MotionReveal } from "@/components/motion/reveal";

export function CTA() {
  return (
    <section id="contact" className="cv-auto w-full py-16 sm:py-24">
      <MotionReveal>
        <div className="mx-auto grid w-full overflow-hidden border-y border-border/80 bg-card shadow-xs md:grid-cols-[0.95fr_1.05fr]">
          <MotionParallax
            yRange={[-34, 34]}
            scaleRange={[1.14, 1.14]}
            clip
            className="relative order-1 min-h-65 md:order-2 md:min-h-115"
          >
            <Image
              src="/images/canadian-wooden-house.jpg"
              alt="Timber-framed residence set in pine grounds"
              fill
              priority={false}
              className="object-cover object-right md:object-center"
              sizes="(max-width: 768px) 100vw, (max-width: 1280px) 55vw, 700px"
            />
          </MotionParallax>

          <MotionParallax
            yRange={[16, -16]}
            className="order-2 flex flex-col items-start justify-center bg-card px-6 py-10 text-left sm:px-10 sm:py-14 md:order-1 lg:px-16 lg:py-20"
            innerClassName="flex flex-col items-start justify-center"
          >
            <SectionBadge variant="glow">Private Advisory</SectionBadge>

            <SectionHeading
              size="lg"
              className="mt-4 font-normal text-foreground"
            >
              Discuss a residence or private site commission
            </SectionHeading>

            <SectionDescription className="mt-4 max-w-md text-muted-foreground">
              Arrange a private viewing or speak directly with a principal
              advisor regarding off-market homes and architectural feasibility.
            </SectionDescription>

            <div className="mt-8 flex flex-wrap items-center gap-6">
              <Link
                href="/contact-us"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-primary px-6 py-2.5 text-xs font-medium text-primary-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_1px_2px_rgba(0,0,0,0.12)] transition-all hover:opacity-92 active:scale-[0.98]"
              >
                <span>Schedule a Viewing</span>
                <ArrowUpRight className="size-4" />
              </Link>
              <Link
                href="/properties"
                className="text-xs font-medium text-foreground underline underline-offset-4 hover:text-accent"
              >
                View Portfolio
              </Link>
            </div>
          </MotionParallax>
        </div>
      </MotionReveal>
    </section>
  );
}

export default CTA;
