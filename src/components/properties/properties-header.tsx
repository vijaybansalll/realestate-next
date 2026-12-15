import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Home as HomeIcon } from "lucide-react";
import { siteConfig } from "@/config/site";

export interface PropertiesHeaderProps {
  totalCount: number;
}

export function PropertiesHeader({ totalCount }: PropertiesHeaderProps) {
  return (
    <section
      data-page-hero="true"
      className="relative isolate flex min-h-[56svh] items-end overflow-hidden bg-[#171716] text-white sm:min-h-[62svh]"
    >
      <Image
        src="/images/estates/limestone-living-gallery.jpg"
        alt="A sunlit limestone estate interior"
        fill
        priority
        sizes="100vw"
        className="z-0 object-cover object-center"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-32 bg-gradient-to-b from-[#f5f3ef]/80 via-[#f5f3ef]/40 to-transparent sm:h-40 dark:from-black/70 dark:via-black/35 dark:to-transparent"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 z-10 bg-gradient-to-t from-black/75 via-black/30 to-transparent"
      />

      <div className="relative z-20 flex w-full items-end justify-between gap-8 px-5 pt-36 pb-12 text-white sm:px-8 sm:pb-16 lg:px-14 lg:pb-20">
        <div className="max-w-3xl">
          <nav
            aria-label="Breadcrumb"
            className="mb-6 flex items-center gap-2 text-xs text-white/75"
          >
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-white"
            >
              <HomeIcon className="size-3.5" />
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-white">Estates</span>
          </nav>

          <p className="text-xs font-medium tracking-[0.2em] text-white uppercase drop-shadow-[0_1px_8px_rgba(0,0,0,0.65)] sm:text-sm">
            The {siteConfig.name} portfolio
          </p>
          <h1 className="mt-3 max-w-4xl font-heading text-4xl leading-[1.08] font-normal tracking-tight text-white drop-shadow-[0_2px_14px_rgba(0,0,0,0.55)] sm:text-6xl lg:text-7xl">
            Residences &amp; private estates
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/95 drop-shadow-[0_1px_8px_rgba(0,0,0,0.6)] sm:text-base">
            Architecturally considered homes, selected for their material craft,
            natural light, and relationship to place.
          </p>
        </div>

        <div className="hidden shrink-0 items-end gap-2 pb-1 text-right sm:flex">
          <span className="font-heading text-3xl font-normal tabular-nums">
            {String(totalCount).padStart(2, "0")}
          </span>
          <span className="pb-1 text-xs text-white/75">residences</span>
          <ArrowUpRight className="mb-2 ml-2 size-4 text-white/75" />
        </div>
      </div>
    </section>
  );
}

export default PropertiesHeader;
