import Link from "next/link";
import { ArrowUpRight, Home as HomeIcon } from "lucide-react";
import { PageHero } from "@/components/common";
import { MorphLabel, MorphNumber } from "@/components/motion/morph-text";
import { siteConfig } from "@/config/site";

export interface PropertiesHeaderProps {
  totalCount: number;
}

export function PropertiesHeader({ totalCount }: PropertiesHeaderProps) {
  return (
    <PageHero
      imageSrc="/images/estates/limestone-living-gallery.jpg"
      imageAlt="A sunlit limestone estate interior"
      className="min-h-[58svh] sm:min-h-[64svh]"
      topSlot={
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-xs font-light tracking-[0.06em] text-white/75"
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
      eyebrow={`The ${siteConfig.name} collection`}
      staggerLines={[
        { text: "Residences &" },
        { text: "Private Estates", className: "text-[#F0C446]" },
      ]}
      description="Architecturally considered homes across Canada, selected for material craft, natural light, and enduring setting."
      rightSlot={
        <div className="flex items-end gap-3 text-left">
          <div>
            <span className="block font-heading text-5xl leading-none font-light text-[#FAF8F3] tabular-nums sm:text-6xl">
              <MorphNumber>{String(totalCount).padStart(2, "0")}</MorphNumber>
            </span>
            <span className="mt-1.5 block text-[11px] font-light tracking-[0.16em] text-white/70 uppercase">
              <MorphLabel>
                {totalCount === 1 ? "active residence" : "active residences"}
              </MorphLabel>
            </span>
          </div>
          <ArrowUpRight className="mb-1.5 size-4 text-[#F0C446]" />
        </div>
      }
    />
  );
}

export default PropertiesHeader;
