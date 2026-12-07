import { Suspense } from "react";
import type { Metadata } from "next";
import { PropertiesCatalog } from "@/components/properties";
import { siteConfig } from "@/config/site";
import PropertiesLoading from "./loading";

export const metadata: Metadata = {
  title: `Selected Residences | ${siteConfig.name}`,
  description:
    "Browse architectural houses, villas, and city loft apartments available for acquisition and seasonal lease.",
  openGraph: {
    title: `Selected Residences | ${siteConfig.name}`,
    description:
      "Architectural homes across coastal, canyon, mountain, and urban settings.",
    url: `${siteConfig.url}/properties`,
    siteName: siteConfig.name,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `Selected Residences | ${siteConfig.name}`,
    description:
      "Architectural homes across coastal, canyon, mountain, and urban settings.",
  },
};

export default function PropertiesPage() {
  return (
    <main className="min-h-screen bg-background pb-24 text-foreground transition-colors duration-200">
      <Suspense fallback={<PropertiesLoading />}>
        <PropertiesCatalog />
      </Suspense>
    </main>
  );
}
