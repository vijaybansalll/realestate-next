import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import {
  isMissingCoordinateColumnError,
  mapPropertyToRow,
  mapRowToProperty,
} from "@/lib/supabase-mapper";

export const SUPABASE_STORAGE_BUCKET =
  process.env.NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET || "realestate-bucket";

export function isServerSupabaseConfigured(): boolean {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  const key = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ""
  ).trim();
  return (
    Boolean(url) &&
    Boolean(key) &&
    !url.includes("your-project-id") &&
    !url.includes("your-project.supabase.co") &&
    url.startsWith("https://")
  );
}

export function hasServiceRoleKey(): boolean {
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  return Boolean(key) && !key.includes("your-service-role");
}

export function getSupabaseAdminClient(): SupabaseClient | null {
  if (!isServerSupabaseConfigured()) return null;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!.trim();
  const key = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ""
  ).trim();

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      fetch: Object.assign(
        (input: RequestInfo | URL, init: RequestInit = {}) =>
          fetch(input, { ...init, cache: "no-store" }),
        { preconnect: fetch.preconnect }
      ),
    },
  });
}

const specsSchema = z
  .object({
    homeAreaSqM: z.coerce.number().min(1).max(100000).optional(),
    landAreaSqM: z.coerce.number().min(1).max(1000000).optional(),
    bedrooms: z.coerce.number().int().min(0).max(50).optional(),
    bathrooms: z.coerce.number().int().min(0).max(50).optional(),
    livingRooms: z.union([z.coerce.number(), z.string().max(100)]).optional(),
    pantry: z.union([z.boolean(), z.string().max(120)]).optional(),
    alfrescoOutdoor: z.union([z.boolean(), z.string().max(120)]).optional(),
    garage: z.coerce.number().int().min(0).max(50).optional(),
    garden: z.union([z.boolean(), z.string().max(120)]).optional(),
    pool: z.union([z.boolean(), z.string().max(120)]).optional(),
    wineCellar: z.union([z.boolean(), z.string().max(120)]).optional(),
    smartHome: z.union([z.boolean(), z.string().max(120)]).optional(),
  })
  .passthrough();

export const propertyWriteSchema = z.object({
  title: z.string().trim().min(2).max(160),
  location: z.string().trim().min(2).max(200),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  purpose: z.enum(["buy", "rent"]),
  type: z.enum([
    "estate",
    "villa",
    "penthouse",
    "townhouse",
    "apartment",
    "commercial",
  ]),
  bhk: z.coerce.number().int().min(1).max(50).default(3),
  bedrooms: z.coerce.number().int().min(1).max(50).default(3),
  bathrooms: z.coerce.number().int().min(1).max(50).default(2),
  garage: z.coerce.number().int().min(0).max(50).default(1),
  price: z.coerce.number().min(1).max(2_000_000_000),
  currency: z.enum(["USD", "CAD", "GBP", "EUR"]).optional(),
  formattedPrice: z.string().trim().max(60).optional(),
  isLuxury: z.boolean().default(false),
  homeAreaSqM: z.coerce.number().min(1).max(100000).default(200),
  landAreaSqM: z.coerce.number().min(1).max(1000000).default(300),
  size: z.string().trim().max(80).optional(),
  image: z.string().trim().max(6_000_000).optional(),
  images: z.array(z.string().trim().max(6_000_000)).max(25).optional(),
  description: z.string().trim().max(5000).optional(),
  features: z.array(z.string().trim().max(120)).max(30).optional(),
  featured: z.boolean().default(false),
  specs: specsSchema.optional(),
  nearbyPointsOfInterest: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(120),
        category: z.enum([
          "Transit",
          "Dining",
          "Parks",
          "Schools",
          "Shopping",
          "Healthcare",
        ]),
        distance: z.string().trim().min(1).max(40),
        travelTime: z.string().trim().max(40).optional(),
      })
    )
    .max(25)
    .optional(),
  verified: z.boolean().optional(),
  verifiedNote: z.string().trim().max(160).optional(),
  advisorId: z.string().trim().max(100).optional(),
  listingStatus: z
    .enum(["active", "under-offer", "sold", "leased", "price-reduced"])
    .optional(),
  activityHistory: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(80),
        type: z.enum(["listed", "price-change", "status-change", "updated"]),
        date: z.string().trim().min(1).max(60),
        title: z.string().trim().min(1).max(160),
        detail: z.string().trim().max(300).optional(),
        price: z.coerce.number().min(0).optional(),
        previousPrice: z.coerce.number().min(0).optional(),
        status: z
          .enum(["active", "under-offer", "sold", "leased", "price-reduced"])
          .optional(),
      })
    )
    .max(50)
    .optional(),
  openHouses: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(80),
        date: z.string().trim().min(1).max(40),
        startTime: z.string().trim().min(1).max(20),
        endTime: z.string().trim().min(1).max(20),
        mode: z.enum(["in-person", "virtual"]),
        hostName: z.string().trim().max(120).optional(),
        notes: z.string().trim().max(240).optional(),
      })
    )
    .max(12)
    .optional(),
  tourFormats: z
    .array(
      z.enum(["3d-tour", "video-walkthrough", "floor-plan", "live-viewing"])
    )
    .max(4)
    .optional(),
  tourUrl: z.string().trim().max(600).optional(),
  floorPlanUrl: z.string().trim().max(600).optional(),
  carryingCosts: z
    .object({
      monthlyTax: z.coerce.number().min(0).optional(),
      monthlyMaintenance: z.coerce.number().min(0).optional(),
      monthlyUtilities: z.coerce.number().min(0).optional(),
      isEstimated: z.boolean().optional(),
    })
    .optional(),
  accessibilityFeatures: z
    .array(
      z.enum([
        "step-free-entry",
        "elevator-access",
        "accessible-bathroom",
        "wide-doorways",
        "main-level-suite",
      ])
    )
    .max(5)
    .optional(),
  rentalDetails: z
    .object({
      leaseDuration: z.string().trim().max(120).optional(),
      utilitiesIncluded: z.string().trim().max(200).optional(),
      furnished: z.enum(["Furnished", "Unfurnished", "Optional"]).optional(),
      depositRequirement: z.string().trim().max(160).optional(),
      petPolicy: z.string().trim().max(160).optional(),
    })
    .optional(),
  commercialDetails: z
    .object({
      useType: z
        .enum(["Retail", "Office", "Mixed-Use", "Hospitality", "Gallery"])
        .optional(),
      zoning: z.string().trim().max(120).optional(),
      parkingSpaces: z.coerce.number().int().min(0).max(5000).optional(),
      leaseTerm: z.string().trim().max(120).optional(),
    })
    .optional(),
});

export const propertyUpdateSchema = propertyWriteSchema.partial();

export {
  isMissingCoordinateColumnError,
  mapPropertyToRow as buildServerPropertyRow,
  mapRowToProperty,
};
