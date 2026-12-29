import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { PageHero } from "@/components/common";
import { ContactSection } from "@/components/contact";
import { ArchLink } from "@/components/motion/arch-interactions";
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
        className="min-h-[48svh] sm:min-h-[56svh]"
        withSideGradient
        topSlot={
          <ArchLink
            href="/"
            className="gap-2 text-xs font-light tracking-[0.06em] text-white/80 hover:text-white"
          >
            <ArrowLeft className="size-3.5" />
            <span>Return to Portfolio</span>
          </ArchLink>
        }
        eyebrow="Private advisory"
        staggerLines={[
          { text: "A considered way" },
          { text: "to find home.", className: "text-[#F0C446]" },
        ]}
        description="Speak with a principal advisor about a private showing, an off-market acquisition, or the right site for your next chapter."
      />

      <ContactSection
        className="w-full px-5 py-14 sm:px-8 sm:py-20 lg:px-14"
        title="Speak with our advisory team"
        description="Tell us what you are looking for. We will connect you with an advisor who understands the property and the place."
      />
    </main>
  );
}
