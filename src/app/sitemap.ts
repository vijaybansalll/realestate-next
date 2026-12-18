import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { siteConfig } from "@/config/site";
import { getCachedProperties } from "@/lib/properties-server";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: siteConfig.url,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${siteConfig.url}/properties`,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${siteConfig.url}/contact-us`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${siteConfig.url}/saved`,
      changeFrequency: "weekly",
      priority: 0.5,
    },
    {
      url: `${siteConfig.url}/privacy`,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];

  try {
    const res = await getCachedProperties();
    const propertyRoutes: MetadataRoute.Sitemap = (res.data || [])
      .filter((p) => p.listingStatus !== "sold")
      .map((property) => ({
        url: `${siteConfig.url}/properties/${property.id}`,
        lastModified: property.updatedAt || property.createdAt || undefined,
        changeFrequency: "weekly",
        priority: 0.8,
      }));

    return [...staticRoutes, ...propertyRoutes];
  } catch {
    return staticRoutes;
  }
}
