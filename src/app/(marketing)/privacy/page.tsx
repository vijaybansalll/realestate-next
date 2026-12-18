import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { PrivacyPreferencesClient } from "@/components/privacy/privacy-preferences-client";

export const metadata: Metadata = {
  title: "Privacy & Consent Preferences",
  description: `Review how ${siteConfig.name} handles session storage, inquiries, and alert preferences, and customize your consent settings.`,
  alternates: {
    canonical: "/privacy",
  },
  openGraph: {
    title: `Privacy & Consent Preferences | ${siteConfig.name}`,
    description: `Customize privacy, session personalization, and listing alert preferences for ${siteConfig.name}.`,
    url: `${siteConfig.url}/privacy`,
    siteName: siteConfig.name,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `Privacy & Consent Preferences | ${siteConfig.name}`,
    description: `Customize privacy, session personalization, and listing alert preferences for ${siteConfig.name}.`,
  },
};

export default function PrivacyPreferencesPage() {
  return <PrivacyPreferencesClient />;
}
