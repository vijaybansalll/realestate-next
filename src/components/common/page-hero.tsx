import type { ReactNode } from "react";
import Image from "next/image";
import { MotionHeroParallax } from "@/components/motion/reveal";
import {
  StaggerTitle,
  type StaggerTitleLine,
} from "@/components/motion/scroll-choreography";
import { cn } from "@/lib/utils";

export interface PageHeroProps {
  imageSrc: string;
  imageAlt: string;
  topSlot?: ReactNode;
  eyebrow?: ReactNode;
  title?: ReactNode;
  staggerLines?: StaggerTitleLine[];
  description?: ReactNode;
  rightSlot?: ReactNode;
  className?: string;
  contentClassName?: string;
  headingClassName?: string;
  withSideGradient?: boolean;
}

export function PageHero({
  imageSrc,
  imageAlt,
  topSlot,
  eyebrow,
  title,
  staggerLines,
  description,
  rightSlot,
  className,
  contentClassName,
  headingClassName,
  withSideGradient = false,
}: PageHeroProps) {
  const hasRightColumn = Boolean(description || rightSlot);

  return (
    <MotionHeroParallax
      data-page-hero="true"
      className={cn(
        "relative isolate flex min-h-[42svh] items-stretch overflow-hidden bg-black text-white sm:min-h-[54svh]",
        className
      )}
      contentClassName={cn(
        "relative z-20 flex w-full flex-col justify-between gap-7 px-5 pt-24 pb-9 sm:gap-10 sm:px-8 sm:pt-28 sm:pb-14 lg:px-14 lg:pb-16",
        contentClassName
      )}
      background={
        <Image
          src={imageSrc}
          alt={imageAlt}
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
      }
      overlays={
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-linear-to-b from-black/85 via-black/48 to-transparent sm:h-52"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/84 via-black/38 to-black/14"
          />
          {withSideGradient && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-linear-to-r from-black/52 via-black/18 to-transparent"
            />
          )}
        </>
      }
    >
      {/* Upper Navigation Anchor Row */}
      <div className="min-h-4">{topSlot}</div>

      {/* Lower 12-Column Couture Masthead */}
      <div className="grid w-full grid-cols-1 items-end gap-6 md:grid-cols-12 md:gap-8">
        <div className={hasRightColumn ? "md:col-span-8" : "md:col-span-10"}>
          <div
            aria-hidden="true"
            className="mb-5 h-px w-12 bg-[#F0C446]/80 sm:mb-6 sm:w-14"
          />
          {eyebrow && (
            <div className="mb-2.5 text-[11px] font-light tracking-[0.22em] text-white/75 uppercase">
              {eyebrow}
            </div>
          )}
          {staggerLines && staggerLines.length > 0 ? (
            <StaggerTitle
              as="h1"
              mode="chars"
              active={true}
              delay={0.08}
              stagger={0.026}
              duration={0.8}
              lines={staggerLines}
              className={cn(
                "text-left font-heading text-[clamp(2.85rem,6.4vw,6.1rem)] leading-[0.9] font-light tracking-[-0.025em] text-[#FAF8F3]",
                headingClassName
              )}
            />
          ) : typeof title === "string" ? (
            <StaggerTitle
              as="h1"
              mode="words"
              active={true}
              delay={0.08}
              stagger={0.055}
              duration={0.82}
              text={title}
              className={cn(
                "text-left font-heading text-[clamp(2.85rem,6.4vw,6.1rem)] leading-[0.9] font-light tracking-[-0.025em] text-[#FAF8F3]",
                headingClassName
              )}
            />
          ) : (
            <h1
              className={cn(
                "text-left font-heading text-[clamp(2.85rem,6.4vw,6.1rem)] leading-[0.9] font-light tracking-[-0.025em] text-[#FAF8F3]",
                headingClassName
              )}
            >
              {title}
            </h1>
          )}
        </div>

        {hasRightColumn && (
          <div className="flex flex-col items-start gap-5 md:col-span-4 md:border-l md:border-white/20 md:pb-1 md:pl-8">
            {rightSlot}
            {description && (
              <p className="max-w-[32ch] text-[13.5px] leading-[1.68] font-light tracking-[0.015em] text-white/82 sm:text-[14.5px]">
                {description}
              </p>
            )}
          </div>
        )}
      </div>
    </MotionHeroParallax>
  );
}
