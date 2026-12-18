import type { ReactNode } from "react";
import Image from "next/image";
import { MotionHeroParallax } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";

export interface PageHeroProps {
  imageSrc: string;
  imageAlt: string;
  topSlot?: ReactNode;
  eyebrow?: ReactNode;
  title: ReactNode;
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
  description,
  rightSlot,
  className,
  contentClassName,
  headingClassName,
  withSideGradient = false,
}: PageHeroProps) {
  return (
    <MotionHeroParallax
      data-page-hero="true"
      className={cn(
        "relative isolate flex min-h-[38svh] items-end overflow-hidden bg-black text-white sm:min-h-[44svh]",
        className
      )}
      contentClassName={cn(
        "relative z-20 flex w-full flex-col justify-between gap-4 px-5 pt-32 pb-10 sm:flex-row sm:items-end sm:px-8 sm:pt-36 sm:pb-12 lg:px-14",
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
            className="pointer-events-none absolute inset-x-0 top-0 z-10 h-32 bg-linear-to-b from-black/70 via-black/35 to-transparent sm:h-40"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-t from-black/80 via-black/40 to-black/15"
          />
          {withSideGradient && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-r from-black/50 via-black/15 to-transparent"
            />
          )}
        </>
      }
    >
      <div className="max-w-3xl">
        {topSlot}
        {eyebrow && (
          <div className="text-[11px] font-medium tracking-[0.2em] text-white/80 uppercase">
            {eyebrow}
          </div>
        )}
        <h1
          className={cn(
            "font-heading text-3xl leading-[1.08] font-normal tracking-tight text-white sm:text-5xl",
            eyebrow ? "mt-2" : "",
            headingClassName
          )}
        >
          {title}
        </h1>
        {description && (
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/85 sm:text-base">
            {description}
          </p>
        )}
      </div>

      {rightSlot}
    </MotionHeroParallax>
  );
}
