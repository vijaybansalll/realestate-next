import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHero } from "@/components/common";
import { ContactSection } from "@/components/contact";
import { siteConfig } from "@/config/site";
import { buildContactPageJsonLd, serializeJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Contact Us & Private Advisory",
  description: `Connect with the ${siteConfig.name} private advisory team. Inquire about bespoke acquisitions, private architectural viewings, and off-market residences.`,
  alternates: {
    canonical: "/contact-us",
  },
  openGraph: {
    title: `Contact Us & Private Advisory | ${siteConfig.name}`,
    description: `Connect with the ${siteConfig.name} private advisory team. Inquire about bespoke acquisitions, private architectural viewings, and off-market residences.`,
    url: `${siteConfig.url}/contact-us`,
    siteName: siteConfig.name,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `Contact Us & Private Advisory | ${siteConfig.name}`,
    description: `Connect with the ${siteConfig.name} private advisory team. Inquire about bespoke acquisitions, private architectural viewings, and off-market residences.`,
  },
};

export default function ContactUsPage() {
  const jsonLd = buildContactPageJsonLd();

  return (
    <main className="min-h-screen bg-background pb-16 text-foreground transition-colors duration-200 sm:pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(jsonLd),
        }}
      />
      <PageHero
        imageSrc="/images/estates/canyon-ridge-estate.jpg"
        imageAlt="A private residence set into a natural landscape"
        className="min-h-[42svh] sm:min-h-[48svh]"
        contentClassName="pb-12 sm:pb-16"
        withSideGradient
        topSlot={
          <Link
            href="/"
            className="group mb-7 inline-flex items-center gap-2 text-xs font-medium text-white/80 transition-colors hover:text-white"
          >
            <ArrowLeft className="size-3.5 transition-transform duration-200 group-hover:-translate-x-1" />
            <span>Return to Portfolio</span>
          </Link>
        }
        eyebrow="Private advisory"
        title="A more considered way to find home."
        headingClassName="sm:text-6xl"
        description="Speak with an advisor about a private showing, an off-market acquisition, or the right property for your next chapter."
      />

      <ContactSection
        className="w-full px-5 py-14 sm:px-8 sm:py-20 lg:px-14"
        title="Speak with our advisory team"
        description="Tell us what you are looking for. We will connect you with an advisor who understands the property and the place."
      />
    </main>
  );
}
