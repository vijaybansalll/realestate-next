import { Suspense } from "react";
import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { SavedPropertiesClient } from "@/components/saved/saved-properties-client";
import SavedLoading from "./loading";

export const metadata: Metadata = {
  title: "Saved Hub & Property Alerts",
  description: `Manage your bookmarked Canadian residences, private notes, shareable shortlists, saved search alerts, and viewing request follow-ups on ${siteConfig.name}.`,
  alternates: {
    canonical: "/saved",
  },
  openGraph: {
    title: `Saved Hub & Property Alerts | ${siteConfig.name}`,
    description: `Organize bookmarked estates, saved search alerts, and private inquiry follow-ups on ${siteConfig.name}.`,
    url: `${siteConfig.url}/saved`,
    siteName: siteConfig.name,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `Saved Hub & Property Alerts | ${siteConfig.name}`,
    description: `Organize bookmarked estates, saved search alerts, and private inquiry follow-ups on ${siteConfig.name}.`,
  },
};

export default function SavedPropertiesPage() {
  return (
    <Suspense fallback={<SavedLoading />}>
      <SavedPropertiesClient />
    </Suspense>
  );
}
