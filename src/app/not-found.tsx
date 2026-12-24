import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import {
  HairlineRule,
  StaggerTitle,
} from "@/components/motion/scroll-choreography";

export default function NotFound() {
  return (
    <main className="monograph-dark flex min-h-screen flex-col justify-between px-5 py-12 sm:px-8 lg:px-14 lg:py-16">
      <div className="flex items-center justify-between text-xs text-[#a8a69e]">
        <span>CN Estates</span>
        <span>Plate missing</span>
      </div>

      <div className="my-16 max-w-4xl">
        <StaggerTitle
          as="p"
          mode="chars"
          active={true}
          stagger={0.075}
          duration={0.9}
          text="404"
          className="font-heading text-[clamp(6rem,19vw,15rem)] leading-[0.82] font-light tracking-[-0.03em] text-[#f0c446] tabular-nums"
        />

        <HairlineRule
          orientation="horizontal"
          origin="left"
          duration={0.9}
          className="mt-8 max-w-xl"
        />

        <StaggerTitle
          as="h1"
          active={true}
          delay={0.22}
          stagger={0.055}
          text="This residence page could not be found."
          className="mt-8 font-heading text-[clamp(2.25rem,5vw,4.25rem)] leading-[0.96] font-light tracking-[-0.025em] text-[#f5f4f0]"
        />

        <p className="mt-4 max-w-[46ch] text-[15px] leading-relaxed text-[#a8a69e]">
          The architectural listing or route you requested may have been moved
          or withdrawn from the active collection.
        </p>

        <div className="mt-10 flex flex-wrap items-center gap-6">
          <Link
            href="/properties"
            className="arch-btn-wipe arch-arrow-trigger inline-flex min-h-11 items-center gap-2 rounded-xs bg-[#f5f4f0] px-6 py-2.5 text-xs font-medium tracking-wide text-[#0b0b0a]"
          >
            <span>Browse Residences</span>
            <ArrowUpRight className="arch-arrow-icon size-4" />
          </Link>
          <Link
            href="/"
            className="arch-link-draw--rest inline-flex items-center gap-2 text-xs font-medium text-[#f5f4f0] hover:text-[#f0c446]"
          >
            <ArrowLeft className="size-3.5" />
            <span>Return Home</span>
          </Link>
        </div>
      </div>

      <div className="border-t border-white/15 pt-5 text-xs text-[#a8a69e]">
        Ontario · British Columbia · Quebec · Alberta
      </div>
    </main>
  );
}
