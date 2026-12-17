import Link from "next/link";
import { ArrowUpRight, Home as HomeIcon } from "lucide-react";
import { PageHero } from "@/components/common";
import { siteConfig } from "@/config/site";

export interface PropertiesHeaderProps {
  totalCount: number;
}

export function PropertiesHeader({ totalCount }: PropertiesHeaderProps) {
  return (
    <PageHero
      imageSrc="/images/estates/limestone-living-gallery.jpg"
      imageAlt="A sunlit limestone estate interior"
      className="min-h-[56svh] sm:min-h-[62svh]"
      contentClassName="pt-36 pb-12 sm:pb-16 lg:pb-20 gap-8"
      topSlot={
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
      }
      eyebrow={`The ${siteConfig.name} portfolio`}
      title={
        <>
          Residences &amp; private estates
        </>
      }
      headingClassName="max-w-4xl sm:text-6xl lg:text-7xl drop-shadow-[0_2px_14px_rgba(0,0,0,0.55)]"
      description="Architecturally considered homes, selected for their material craft, natural light, and relationship to place."
      rightSlot={
        <div className="hidden shrink-0 items-end gap-2 pb-1 text-right sm:flex">
          <span className="font-heading text-3xl font-normal tabular-nums">
            {String(totalCount).padStart(2, "0")}
          </span>
          <span className="pb-1 text-xs text-white/75">residences</span>
          <ArrowUpRight className="mb-2 ml-2 size-4 text-white/75" />
        </div>
      }
    />
  );
}

export default PropertiesHeader;
