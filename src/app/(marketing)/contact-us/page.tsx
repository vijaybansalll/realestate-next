import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ContactSection } from "@/components/contact";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: `Contact Us | Private Concierge & Advisory | ${siteConfig.name}`,
  description: `Connect with the ${siteConfig.name} private advisory team. Inquire about bespoke acquisitions, private architectural viewings, and off-market residences.`,
  openGraph: {
    title: `Contact Us | ${siteConfig.name}`,
    description: `Connect with the ${siteConfig.name} private advisory team. Inquire about bespoke acquisitions, private architectural viewings, and off-market residences.`,
    url: `${siteConfig.url}/contact-us`,
    siteName: siteConfig.name,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `Contact Us | ${siteConfig.name}`,
    description: `Connect with the ${siteConfig.name} private advisory team. Inquire about bespoke acquisitions, private architectural viewings, and off-market residences.`,
  },
};

export default function ContactUsPage() {
  return (
    <main className="min-h-screen bg-background pb-16 text-foreground transition-colors duration-200 sm:pb-24">
      <section
        data-page-hero="true"
        className="relative isolate flex min-h-[42svh] items-end overflow-hidden bg-[#171716] text-white sm:min-h-[48svh]"
      >
        <Image
          src="/images/estates/canyon-ridge-estate.jpg"
          alt="A private residence set into a natural landscape"
          fill
          priority
          sizes="100vw"
          className="-z-10 object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-32 bg-gradient-to-b from-[#f5f3ef]/80 via-[#f5f3ef]/40 to-transparent sm:h-40 dark:from-black/70 dark:via-black/35 dark:to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-t from-black/75 via-black/30 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-black/50 via-black/15 to-transparent"
        />
        <div className="w-full px-5 pt-32 pb-12 sm:px-8 sm:pb-16 lg:px-14">
          <Link
            href="/"
            className="group mb-7 inline-flex items-center gap-2 text-xs font-medium text-white/80 transition-colors hover:text-white"
          >
            <ArrowLeft className="size-3.5 transition-transform duration-200 group-hover:-translate-x-1" />
            <span>Return to Portfolio</span>
          </Link>
          <p className="text-[11px] font-medium tracking-[0.22em] text-white/75 uppercase">
            Private advisory
          </p>
          <h1 className="mt-3 max-w-3xl font-heading text-4xl leading-[1.08] font-normal tracking-tight text-white sm:text-6xl">
            A more considered way to find home.
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base">
            Speak with an advisor about a private showing, an off-market
            acquisition, or the right property for your next chapter.
          </p>
        </div>
      </section>

      <ContactSection
        className="w-full px-5 py-14 sm:px-8 sm:py-20 lg:px-14"
        title="Speak with our advisory team"
        description="Tell us what you are looking for. We will connect you with an advisor who understands the property and the place."
      />
    </main>
  );
}
