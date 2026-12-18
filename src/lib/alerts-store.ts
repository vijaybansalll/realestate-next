import { z } from "zod";
import { isSmtpConfigured, sendSavedSearchAlertEmail } from "@/lib/email";
import { fetchProperties } from "@/lib/supabase";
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
    name: z.string().trim().max(120).optional(),
    email: z
      .string()
      .trim()
      .max(160)
      .pipe(z.email("Please enter a valid email address.")),
    purpose: z.enum(["all", "buy", "rent"]).default("all"),
    propertyType: z
      .enum([
        "all",
        "estate",
        "villa",
        "penthouse",
        "townhouse",
        "apartment",
        "commercial",
      ])
      .default("all"),
    location: z
      .string()
      .trim()
      .max(160)
      .transform((v) => (v.toLowerCase() === "all" ? "" : v))
      .default(""),
    maxPrice: z.coerce.number().min(1000).max(2_000_000_000).optional(),
    minBedrooms: z.coerce.number().int().min(1).max(20).optional(),
    frequency: z.enum(["instant", "daily", "weekly"]).default("instant"),
  })
  .strict();

export type ListingAlertCreateInput = z.infer<typeof listingAlertCreateSchema>;

function mapAlertRow(row: Record<string, unknown>): ListingAlertSubscription {
  return {
    id: String(row.id),
    name: typeof row.name === "string" && row.name ? row.name : undefined,
    email: String(row.email || ""),
    purpose:
      row.purpose === "buy" || row.purpose === "rent" ? row.purpose : "all",
    propertyType:
      row.property_type === "estate" ||
      row.property_type === "villa" ||
      row.property_type === "penthouse" ||
      row.property_type === "townhouse" ||
      row.property_type === "apartment" ||
      row.property_type === "commercial"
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
    frequency:
      row.frequency === "weekly"
        ? "weekly"
        : row.frequency === "daily"
          ? "daily"
          : "instant",
    createdAt: String(row.created_at || new Date().toISOString()),
    lastDispatchedAt:
      typeof row.last_dispatched_at === "string" && row.last_dispatched_at
        ? row.last_dispatched_at
        : undefined,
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
    name: input.name?.trim() || undefined,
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
              name: fallback.name || "",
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

export async function markListingAlertDispatched(
  id: string,
  dispatchedAt = new Date().toISOString()
): Promise<void> {
  const local = getLocalAlerts().find((item) => item.id === id);
  if (local) {
    local.lastDispatchedAt = dispatchedAt;
  }

  if (hasServiceRoleKey()) {
    const supabase = getSupabaseAdminClient();
    if (supabase) {
      try {
        await supabase
          .from("listing_alerts")
          .update({ last_dispatched_at: dispatchedAt })
          .eq("id", id);
      } catch {
        // Non-blocking timestamp update
      }
    }
  }
}

export function isAlertDueForDispatch(
  alert: ListingAlertSubscription,
  nowMs = Date.now()
): boolean {
  if (!alert.lastDispatchedAt) return true;
  const lastMs = new Date(alert.lastDispatchedAt).getTime();
  if (Number.isNaN(lastMs)) return true;

  const elapsedMs = nowMs - lastMs;
  if (alert.frequency === "weekly") {
    return elapsedMs >= 6.5 * 24 * 60 * 60 * 1000;
  }
  if (alert.frequency === "daily") {
    return elapsedMs >= 23 * 60 * 60 * 1000;
  }
  return elapsedMs >= 15 * 60 * 1000;
}

export interface AlertDispatchResult {
  smtpConfigured: boolean;
  totalAlerts: number;
  dueCount: number;
  dispatchedCount: number;
  skippedCount: number;
  results: Array<{
    alertId: string;
    email: string;
    frequency: ListingAlertSubscription["frequency"];
    status:
      | "sent"
      | "skipped_not_due"
      | "skipped_no_matches"
      | "smtp_unconfigured"
      | "error";
    matchCount: number;
    error?: string;
  }>;
}

export async function dispatchSavedSearchAlerts(options?: {
  forceAll?: boolean;
  nowMs?: number;
  properties?: Property[];
}): Promise<AlertDispatchResult> {
  const forceAll = Boolean(options?.forceAll);
  const nowMs = options?.nowMs ?? Date.now();
  const [alertsRes, propsRes] = await Promise.all([
    listListingAlerts(),
    options?.properties
      ? Promise.resolve({ data: options.properties })
      : fetchProperties(),
  ]);

  const alerts = alertsRes.data;
  const properties = propsRes.data;
  const smtpConfigured = isSmtpConfigured();

  const dueAlerts = alerts.filter(
    (alert) => forceAll || isAlertDueForDispatch(alert, nowMs)
  );

  if (!smtpConfigured) {
    return {
      smtpConfigured: false,
      totalAlerts: alerts.length,
      dueCount: dueAlerts.length,
      dispatchedCount: 0,
      skippedCount: alerts.length,
      results: alerts.map((alert) => ({
        alertId: alert.id,
        email: alert.email,
        frequency: alert.frequency,
        status: "smtp_unconfigured",
        matchCount: properties.filter((p) => matchesListingAlert(p, alert))
          .length,
      })),
    };
  }

  let dispatchedCount = 0;
  let skippedCount = 0;
  const results: AlertDispatchResult["results"] = [];

  for (const alert of alerts) {
    const isDue = forceAll || isAlertDueForDispatch(alert, nowMs);
    const matching = properties.filter((prop) =>
      matchesListingAlert(prop, alert)
    );

    if (!isDue) {
      skippedCount += 1;
      results.push({
        alertId: alert.id,
        email: alert.email,
        frequency: alert.frequency,
        status: "skipped_not_due",
        matchCount: matching.length,
      });
      continue;
    }

    if (matching.length === 0) {
      skippedCount += 1;
      results.push({
        alertId: alert.id,
        email: alert.email,
        frequency: alert.frequency,
        status: "skipped_no_matches",
        matchCount: 0,
      });
      continue;
    }

    try {
      const sendRes = await sendSavedSearchAlertEmail({
        recipientEmail: alert.email,
        searchName: alert.name,
        location: alert.location,
        frequency: alert.frequency,
        mode: "digest",
        matches: matching.map((prop) => ({
          id: prop.id,
          title: prop.title,
          location: prop.location,
          formattedPrice: prop.formattedPrice,
          purpose: prop.purpose,
        })),
      });

      if (sendRes.sent) {
        await markListingAlertDispatched(
          alert.id,
          new Date(nowMs).toISOString()
        );
        dispatchedCount += 1;
        results.push({
          alertId: alert.id,
          email: alert.email,
          frequency: alert.frequency,
          status: "sent",
          matchCount: matching.length,
        });
      } else {
        skippedCount += 1;
        results.push({
          alertId: alert.id,
          email: alert.email,
          frequency: alert.frequency,
          status: "smtp_unconfigured",
          matchCount: matching.length,
        });
      }
    } catch (err) {
      skippedCount += 1;
      results.push({
        alertId: alert.id,
        email: alert.email,
        frequency: alert.frequency,
        status: "error",
        matchCount: matching.length,
        error:
          err instanceof Error ? err.message : "Failed to send alert email",
      });
    }
  }

  return {
    smtpConfigured: true,
    totalAlerts: alerts.length,
    dueCount: dueAlerts.length,
    dispatchedCount,
    skippedCount,
    results,
  };
}
