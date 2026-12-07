import { z } from "zod";
import {
  getSupabaseAdminClient,
  hasServiceRoleKey,
} from "@/lib/supabase-admin";
import type { ListingAlertSubscription, Property } from "@/types";

const globalAlertsStore = globalThis as typeof globalThis & {
  __localAlertsStore?: ListingAlertSubscription[];
};

function getLocalAlerts(): ListingAlertSubscription[] {
  if (!globalAlertsStore.__localAlertsStore) {
    globalAlertsStore.__localAlertsStore = [];
  }
  return globalAlertsStore.__localAlertsStore;
}

export function resetAlertsStoreForTests() {
  globalAlertsStore.__localAlertsStore = [];
}

export const listingAlertCreateSchema = z
  .object({
    email: z
      .string()
      .trim()
      .email("Please enter a valid email address.")
      .max(160),
    purpose: z.enum(["all", "buy", "rent"]).default("all"),
    propertyType: z
      .enum(["all", "estate", "villa", "penthouse", "townhouse", "apartment"])
      .default("all"),
    location: z
      .string()
      .trim()
      .max(160)
      .transform((v) => (v.toLowerCase() === "all" ? "" : v))
      .default(""),
    maxPrice: z.coerce.number().min(1000).max(2_000_000_000).optional(),
    minBedrooms: z.coerce.number().int().min(1).max(20).optional(),
    frequency: z.enum(["instant", "weekly"]).default("instant"),
  })
  .strict();

export type ListingAlertCreateInput = z.infer<typeof listingAlertCreateSchema>;

function mapAlertRow(row: Record<string, unknown>): ListingAlertSubscription {
  return {
    id: String(row.id),
    email: String(row.email || ""),
    purpose:
      row.purpose === "buy" || row.purpose === "rent" ? row.purpose : "all",
    propertyType:
      row.property_type === "estate" ||
      row.property_type === "villa" ||
      row.property_type === "penthouse" ||
      row.property_type === "townhouse" ||
      row.property_type === "apartment"
        ? row.property_type
        : "all",
    location: String(row.location || ""),
    maxPrice:
      row.max_price !== null && row.max_price !== undefined
        ? Number(row.max_price)
        : undefined,
    minBedrooms:
      row.min_bedrooms !== null && row.min_bedrooms !== undefined
        ? Number(row.min_bedrooms)
        : undefined,
    frequency: row.frequency === "weekly" ? "weekly" : "instant",
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

export function matchesListingAlert(
  property: Property,
  alert: Pick<
    ListingAlertSubscription,
    "purpose" | "propertyType" | "location" | "maxPrice" | "minBedrooms"
  >
): boolean {
  if (alert.purpose !== "all" && property.purpose !== alert.purpose) {
    return false;
  }
  if (alert.propertyType !== "all" && property.type !== alert.propertyType) {
    return false;
  }
  const normalizedLocation = alert.location.trim().toLowerCase();
  if (
    normalizedLocation &&
    normalizedLocation !== "all" &&
    !property.location.toLowerCase().includes(normalizedLocation)
  ) {
    return false;
  }
  if (alert.maxPrice && property.price > alert.maxPrice) {
    return false;
  }
  if (alert.minBedrooms && property.bedrooms < alert.minBedrooms) {
    return false;
  }
  return true;
}

export async function createListingAlert(
  input: ListingAlertCreateInput
): Promise<{ data: ListingAlertSubscription; isLiveSupabase: boolean }> {
  const createdAt = new Date().toISOString();
  const fallback: ListingAlertSubscription = {
    id: `alert-${crypto.randomUUID()}`,
    email: input.email,
    purpose: input.purpose,
    propertyType: input.propertyType,
    location: input.location,
    maxPrice: input.maxPrice,
    minBedrooms: input.minBedrooms,
    frequency: input.frequency,
    createdAt,
  };

  if (hasServiceRoleKey()) {
    const supabase = getSupabaseAdminClient();
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from("listing_alerts")
          .insert([
            {
              email: input.email,
              purpose: input.purpose,
              property_type: input.propertyType,
              location: input.location,
              max_price: input.maxPrice ?? null,
              min_bedrooms: input.minBedrooms ?? null,
              frequency: input.frequency,
            },
          ])
          .select("*")
          .single();

        if (!error && data) {
          return {
            data: mapAlertRow(data as Record<string, unknown>),
            isLiveSupabase: true,
          };
        }
      } catch {
        // Fallback below
      }
    }
  }

  getLocalAlerts().unshift(fallback);
  return { data: fallback, isLiveSupabase: false };
}

export async function listListingAlerts(): Promise<{
  data: ListingAlertSubscription[];
  isLiveSupabase: boolean;
}> {
  if (hasServiceRoleKey()) {
    const supabase = getSupabaseAdminClient();
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from("listing_alerts")
          .select("*")
          .order("created_at", { ascending: false });

        if (!error && Array.isArray(data)) {
          return {
            data: data.map((row) =>
              mapAlertRow(row as Record<string, unknown>)
            ),
            isLiveSupabase: true,
          };
        }
      } catch {
        // Fallback below
      }
    }
  }

  return { data: [...getLocalAlerts()], isLiveSupabase: false };
}
