import { describe, expect, test } from "bun:test";
import manifest from "../src/app/manifest";
import robots from "../src/app/robots";
import { siteConfig } from "../src/config/site";
import {
  buildCollectionPageJsonLd,
  buildContactPageJsonLd,
  buildHomeGraphJsonLd,
  buildRealEstateListingJsonLd,
  serializeJsonLd,
  toAbsoluteUrl,
} from "../src/lib/seo";
import type { Property } from "../src/types";

const SAMPLE_PROPERTY: Property = {
  id: "prop-seo-1",
  title: "Cedar Pavilion",
  location: "Muskoka, Ontario",
  latitude: 45.05,
  longitude: -79.4,
  purpose: "buy",
  type: "estate",
  bhk: 4,
  bedrooms: 4,
  bathrooms: 5,
  garage: 3,
  price: 6850000,
  currency: "CAD",
  formattedPrice: "$6,850,000",
  isLuxury: true,
  homeAreaSqM: 540,
  landAreaSqM: 4200,
  size: "540 m²",
  image: "/images/canadian-wooden-house.jpg",
  images: ["/images/canadian-wooden-house.jpg"],
  description: "Architectural timber residence overlooking Lake Joseph.",
};

describe("SEO utilities, structured data & metadata routes", () => {
  test("resolves relative and absolute URLs safely", () => {
    expect(toAbsoluteUrl("/properties/1")).toBe(
      `${siteConfig.url}/properties/1`
    );
    expect(toAbsoluteUrl("contact-us")).toBe(`${siteConfig.url}/contact-us`);
    expect(toAbsoluteUrl("https://cdn.example.com/photo.jpg")).toBe(
      "https://cdn.example.com/photo.jpg"
    );
  });

  test("escapes '<' characters inside serialized JSON-LD payloads", () => {
    const serialized = serializeJsonLd({
      name: "Villa </script><script>alert(1)</script>",
    });
    expect(serialized.includes("<")).toBe(false);
    expect(serialized).toContain("\\u003c/script>");
  });

  test("builds valid home, collection, contact, and listing JSON-LD graphs", () => {
    const homeGraph = buildHomeGraphJsonLd();
    expect(homeGraph["@graph"]).toHaveLength(2);
    expect(homeGraph["@graph"][0]["@type"]).toBe("RealEstateAgent");
    expect(homeGraph["@graph"][1]["@type"]).toBe("WebSite");

    const collectionGraph = buildCollectionPageJsonLd();
    expect(collectionGraph["@graph"][0]["@type"]).toBe("CollectionPage");
    expect(collectionGraph["@graph"][1]["@type"]).toBe("BreadcrumbList");

    const contactGraph = buildContactPageJsonLd();
    expect(contactGraph["@graph"][0]["@type"]).toBe("ContactPage");

    const listingGraph = buildRealEstateListingJsonLd(SAMPLE_PROPERTY);
    expect(listingGraph["@graph"][0]["@type"]).toBe("RealEstateListing");
    expect(listingGraph["@graph"][1]["@type"]).toBe("BreadcrumbList");
    expect(listingGraph["@graph"][0].offers.price).toBe(SAMPLE_PROPERTY.price);
    expect(listingGraph["@graph"][0].address.addressCountry).toBe("CA");
  });

  test("returns valid manifest and robots metadata", () => {
    const webManifest = manifest();
    expect(webManifest.name).toBe(siteConfig.title);
    expect(webManifest.start_url).toBe("/");
    expect(webManifest.icons?.length).toBeGreaterThan(0);

    const robotsConfig = robots();
    expect(robotsConfig.sitemap).toBe(`${siteConfig.url}/sitemap.xml`);
  });
});
