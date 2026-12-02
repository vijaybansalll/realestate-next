import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { ALL_PROPERTIES } from "@/data/properties";
import { hasValidCoordinates, resolvePropertyCoordinates } from "@/lib/geo";
import type { Property } from "@/types";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
export const SUPABASE_STORAGE_BUCKET =
  process.env.NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET || "realestate-bucket";

export const isSupabaseConfigured = (): boolean => {
  return (
    Boolean(supabaseUrl) &&
    Boolean(supabaseAnonKey) &&
    !supabaseUrl.includes("your-project-id") &&
    !supabaseUrl.includes("your-project.supabase.co") &&
    supabaseUrl.startsWith("https://")
  );
};

// Singleton Supabase Client
let cachedClient: SupabaseClient | null = null;

export const getSupabaseClient = (): SupabaseClient | null => {
  if (!isSupabaseConfigured()) {
    return null;
  }
  if (!cachedClient) {
    cachedClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        fetch: (url, options = {}) => {
          return fetch(url, {
            ...options,
            cache: "no-store",
          });
        },
      },
    });

    if (typeof window !== "undefined") {
      initSupabaseRealtime();
    }
  }
  return cachedClient;
};

// Helper: read File as base64 data URL
export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

// Upload multiple property images to Supabase Storage (with data-url fallback)
export async function uploadPropertyImagesToSupabase(
  files: File[]
): Promise<{ urls: string[]; isLiveSupabase: boolean; error?: string }> {
  const supabase = getSupabaseClient();
  const uploadedUrls: string[] = [];
  let uploadError: string | undefined;

  if (supabase) {
    try {
      for (const file of files) {
        const fileExt = file.name.split(".").pop() || "jpg";
        const cleanName = file.name.replace(/[^a-zA-Z0-9]/g, "_");
        const fileName = `${Date.now()}_${Math.random().toString(36).substring(2, 7)}_${cleanName}.${fileExt}`;
        const filePath = `properties/${fileName}`;

        const { error } = await supabase.storage
          .from(SUPABASE_STORAGE_BUCKET)
          .upload(filePath, file, {
            cacheControl: "3600",
            upsert: false,
          });

        if (error) {
          console.warn("Supabase storage upload failed, using data URL fallback:", error.message);
          uploadError = error.message;
          const dataUrl = await readFileAsDataUrl(file);
          uploadedUrls.push(dataUrl);
        } else {
          const { data: publicUrlData } = supabase.storage
            .from(SUPABASE_STORAGE_BUCKET)
            .getPublicUrl(filePath);

          uploadedUrls.push(publicUrlData.publicUrl);
        }
      }

      return { urls: uploadedUrls, isLiveSupabase: !uploadError, error: uploadError };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn("Exception during Supabase storage upload:", message);
      uploadError = message;
    }
  }

  // Fallback: convert files to local data URLs for immediate use
  for (const file of files) {
    const dataUrl = await readFileAsDataUrl(file);
    uploadedUrls.push(dataUrl);
  }

  return { urls: uploadedUrls, isLiveSupabase: false, error: uploadError };
}

// Map DB row (snake_case) to Property type (camelCase)
export function mapRowToProperty(row: Record<string, unknown>): Property {
  const rawSpecs =
    row.specs && typeof row.specs === "object"
      ? ({ ...(row.specs as Record<string, unknown>) } as Record<string, unknown>)
      : undefined;

  const rawLat =
    row.latitude !== undefined && row.latitude !== null
      ? Number(row.latitude)
      : rawSpecs?.__latitude !== undefined
        ? Number(rawSpecs.__latitude)
        : undefined;
  const rawLng =
    row.longitude !== undefined && row.longitude !== null
      ? Number(row.longitude)
      : rawSpecs?.__longitude !== undefined
        ? Number(rawSpecs.__longitude)
        : undefined;

  if (rawSpecs) {
    delete rawSpecs.__latitude;
    delete rawSpecs.__longitude;
  }

  const id = String(row.id);
  const location = (row.location as string) || "Unknown Location";
  const resolved = hasValidCoordinates(rawLat, rawLng)
    ? { lat: rawLat!, lng: rawLng! }
    : resolvePropertyCoordinates({ id, location });

  return {
    id,
    title: (row.title as string) || "Untitled Property",
    location,
    latitude: resolved.lat,
    longitude: resolved.lng,
    purpose: row.purpose === "rent" ? "rent" : "buy",
    type: (row.type as Property["type"]) || "estate",
    bhk: Number(row.bhk) || 3,
    bedrooms: Number(row.bedrooms) || 3,
    bathrooms: Number(row.bathrooms) || 2,
    garage: Number(row.garage) || 1,
    price: Number(row.price) || 0,
    formattedPrice: (row.formatted_price as string) || `$${Number(row.price || 0).toLocaleString()}`,
    isLuxury: Boolean(row.is_luxury),
    homeAreaSqM: Number(row.home_area_sqm) || 200,
    landAreaSqM: Number(row.land_area_sqm) || 300,
    size: (row.size as string) || `${row.home_area_sqm || 200} m²`,
    image: (row.image as string) || "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80",
    images: Array.isArray(row.images) && row.images.length > 0 ? (row.images as string[]) : [row.image as string].filter(Boolean),
    description: (row.description as string) || "",
    features: Array.isArray(row.features) ? (row.features as string[]) : [],
    featured: Boolean(row.featured),
    specs: (rawSpecs as unknown as Property["specs"]) || undefined,
  };
}

// Map Property (camelCase) to DB row (snake_case)
export function mapPropertyToRow(
  property: Partial<Property>,
  options: { embedCoordsInSpecs?: boolean } = {}
) {
  const imagesList = property.images && property.images.length > 0 
    ? property.images 
    : (property.image ? [property.image] : []);
  const coverImage = property.image || (imagesList[0] || "");
  const homeArea = property.homeAreaSqM !== undefined ? Number(property.homeAreaSqM) : undefined;
  const landArea = property.landAreaSqM !== undefined ? Number(property.landAreaSqM) : undefined;
  const numPrice = property.price !== undefined ? Number(property.price) : undefined;

  const row: Record<string, unknown> = {};

  if (property.title !== undefined) row.title = property.title;
  if (property.location !== undefined) row.location = property.location;
  if (!options.embedCoordsInSpecs) {
    if (hasValidCoordinates(property.latitude, property.longitude)) {
      row.latitude = Number(property.latitude);
      row.longitude = Number(property.longitude);
    }
  }
  if (property.purpose !== undefined) row.purpose = property.purpose;
  if (property.type !== undefined) row.type = property.type;
  if (property.bhk !== undefined) row.bhk = Number(property.bhk);
  if (property.bedrooms !== undefined) row.bedrooms = Number(property.bedrooms);
  if (property.bathrooms !== undefined) row.bathrooms = Number(property.bathrooms);
  if (property.garage !== undefined) row.garage = Number(property.garage);
  if (numPrice !== undefined) row.price = numPrice;
  if (property.formattedPrice !== undefined) {
    row.formatted_price = property.formattedPrice;
  } else if (numPrice !== undefined) {
    row.formatted_price = `$${numPrice.toLocaleString()}`;
  }
  if (property.isLuxury !== undefined) row.is_luxury = Boolean(property.isLuxury);
  if (homeArea !== undefined) row.home_area_sqm = homeArea;
  if (landArea !== undefined) row.land_area_sqm = landArea;
  if (property.size !== undefined) {
    row.size = property.size;
  } else if (homeArea !== undefined) {
    row.size = `${homeArea} m²`;
  }
  if (property.image !== undefined || property.images !== undefined) {
    row.image = coverImage;
    row.images = imagesList.length > 0 ? imagesList : [coverImage].filter(Boolean);
  }
  if (property.description !== undefined) row.description = property.description;
  if (property.features !== undefined) row.features = property.features;
  if (property.featured !== undefined) row.featured = Boolean(property.featured);
  if (property.specs !== undefined || (options.embedCoordsInSpecs && hasValidCoordinates(property.latitude, property.longitude))) {
    const specsPayload: Record<string, unknown> = {
      ...((property.specs as unknown as Record<string, unknown>) || {}),
    };
    if (options.embedCoordsInSpecs && hasValidCoordinates(property.latitude, property.longitude)) {
      specsPayload.__latitude = Number(property.latitude);
      specsPayload.__longitude = Number(property.longitude);
    }
    row.specs = specsPayload;
  }

  return row;
}

function isMissingCoordinateColumnError(message?: string): boolean {
  if (!message) return false;
  const lower = message.toLowerCase();
  return lower.includes("latitude") || lower.includes("longitude");
}

// In-Memory & Local Storage Cache with Reactive Event Bus
const CACHE_KEY = "realestate_properties_cache";
let inMemoryProperties: Property[] = [...ALL_PROPERTIES];

export function getInitialProperties(): Property[] {
  if (typeof window !== "undefined") {
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          inMemoryProperties = parsed;
          return parsed;
        }
      }
    } catch {
      // Ignore JSON parse errors
    }
  }
  return inMemoryProperties;
}

export function savePropertiesToCache(props: Property[]) {
  inMemoryProperties = props;
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(props));
      localStorage.setItem(
        "realestate_properties_last_updated",
        Date.now().toString()
      );
    } catch {
      // Ignore quota errors
    }
  }
}

// Global Reactivity & Mutation Event Bus
export type PropertiesListener = (properties: Property[]) => void;
const listeners = new Set<PropertiesListener>();

let broadcastChannel: BroadcastChannel | null = null;
if (typeof window !== "undefined") {
  try {
    if ("BroadcastChannel" in window) {
      broadcastChannel = new BroadcastChannel("realestate_properties_sync");
      broadcastChannel.onmessage = (event) => {
        if (
          event.data?.type === "PROPERTIES_UPDATED" &&
          Array.isArray(event.data.properties)
        ) {
          inMemoryProperties = event.data.properties;
          try {
            localStorage.setItem(CACHE_KEY, JSON.stringify(inMemoryProperties));
          } catch {}
          listeners.forEach((fn) => {
            try {
              fn(inMemoryProperties);
            } catch (err) {
              console.error(err);
            }
          });
        }
      };
    }

    // Cross-tab fallback via storage event
    window.addEventListener("storage", (e) => {
      if (e.key === "realestate_properties_last_updated") {
        const updated = getInitialProperties();
        listeners.forEach((fn) => {
          try {
            fn(updated);
          } catch (err) {
            console.error(err);
          }
        });
      }
    });
  } catch {
    // Ignore init errors
  }
}

export function subscribeToProperties(
  listener: PropertiesListener
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function notifyPropertiesChanged(updatedProperties?: Property[]) {
  const props = updatedProperties || inMemoryProperties;
  savePropertiesToCache(props);

  // 1. Notify all in-app subscriber components immediately
  listeners.forEach((fn) => {
    try {
      fn(props);
    } catch (err) {
      console.error("Error executing property listener:", err);
    }
  });

  // 2. Dispatch DOM custom event for standard listeners
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("properties-updated", { detail: props })
    );

    // 3. Broadcast across tabs
    if (broadcastChannel) {
      try {
        broadcastChannel.postMessage({
          type: "PROPERTIES_UPDATED",
          properties: props,
        });
      } catch {}
    }
  }
}

// Supabase Realtime Postgres Changes Subscription
let realtimeInitialized = false;
export function initSupabaseRealtime() {
  if (typeof window === "undefined" || realtimeInitialized) return;
  const supabase = getSupabaseClient();
  if (!supabase) return;

  try {
    realtimeInitialized = true;
    supabase
      .channel("public-properties-sync")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "properties" },
        async () => {
          try {
            const { data, error } = await supabase
              .from("properties")
              .select("*")
              .order("created_at", { ascending: false });

            if (!error && data) {
              const mapped = data.map(mapRowToProperty);
              notifyPropertiesChanged(mapped);
            }
          } catch (err) {
            console.warn("Failed to refetch properties after realtime event:", err);
          }
        }
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          console.log("Subscribed to Supabase Realtime changes for properties table.");
        }
      });
  } catch (err) {
    console.warn("Could not setup Supabase realtime subscription:", err);
  }
}

type FetchPropertiesResult = {
  data: Property[];
  isLiveSupabase: boolean;
  error?: string;
};

let inFlightFetchProperties: Promise<FetchPropertiesResult> | null = null;

async function fetchPropertiesInternal(): Promise<FetchPropertiesResult> {
  const supabase = getSupabaseClient();

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("properties")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        console.warn("Supabase query failed, falling back to local dataset:", error.message);
        return {
          data: getInitialProperties(),
          isLiveSupabase: false,
          error: error.message,
        };
      }

      if (data) {
        const mapped = data.map(mapRowToProperty);
        savePropertiesToCache(mapped);
        return { data: mapped, isLiveSupabase: true };
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn("Supabase fetch exception, using fallback:", message);
    }
  }

  return {
    data: getInitialProperties(),
    isLiveSupabase: false,
  };
}

export async function fetchProperties(): Promise<FetchPropertiesResult> {
  if (typeof window === "undefined") {
    return fetchPropertiesInternal();
  }

  if (!inFlightFetchProperties) {
    inFlightFetchProperties = fetchPropertiesInternal().finally(() => {
      inFlightFetchProperties = null;
    });
  }

  return inFlightFetchProperties;
}

export async function fetchPropertyById(
  id: string
): Promise<{ data: Property | null; isLiveSupabase: boolean; error?: string }> {
  const supabase = getSupabaseClient();

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("properties")
        .select("*")
        .eq("id", id)
        .single();

      if (!error && data) {
        return { data: mapRowToProperty(data), isLiveSupabase: true };
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn("Supabase fetch by ID error:", message);
    }
  }

  const currentList = getInitialProperties();
  const found = currentList.find((p) => p.id === id) || null;
  return { data: found, isLiveSupabase: false };
}

export async function createProperty(
  propertyData: Omit<Property, "id">
): Promise<{ data: Property; isLiveSupabase: boolean; error?: string }> {
  const supabase = getSupabaseClient();
  const newId = `prop-${Date.now()}`;
  
  const coverImage = propertyData.image || (propertyData.images && propertyData.images[0]) || "";
  const allImages = propertyData.images && propertyData.images.length > 0 
    ? propertyData.images 
    : [coverImage].filter(Boolean);

  const newProperty: Property = {
    ...propertyData,
    id: newId,
    image: coverImage,
    images: allImages,
    formattedPrice:
      propertyData.formattedPrice || `$${Number(propertyData.price || 0).toLocaleString()}`,
  };

  if (supabase) {
    try {
      const row = {
        id: newId,
        ...mapPropertyToRow(newProperty),
      };
      let { data, error } = await supabase.from("properties").insert([row]).select().single();

      if (error && isMissingCoordinateColumnError(error.message)) {
        const fallbackRow = {
          id: newId,
          ...mapPropertyToRow(newProperty, { embedCoordsInSpecs: true }),
        };
        const retryRes = await supabase
          .from("properties")
          .insert([fallbackRow])
          .select()
          .single();
        data = retryRes.data;
        error = retryRes.error;
      }

      if (error) {
        console.warn("Supabase create failed, saving to local state:", error.message);
        const currentList = getInitialProperties();
        const updated = [newProperty, ...currentList.filter((p) => p.id !== newProperty.id)];
        notifyPropertiesChanged(updated);
        return { data: newProperty, isLiveSupabase: false, error: error.message };
      } else if (data) {
        const saved = mapRowToProperty(data);
        const currentList = getInitialProperties();
        const updated = [saved, ...currentList.filter((p) => p.id !== saved.id)];
        notifyPropertiesChanged(updated);
        return { data: saved, isLiveSupabase: true };
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn("Supabase insert exception:", message);
      const currentList = getInitialProperties();
      const updated = [newProperty, ...currentList.filter((p) => p.id !== newProperty.id)];
      notifyPropertiesChanged(updated);
      return { data: newProperty, isLiveSupabase: false, error: message };
    }
  }

  const currentList = getInitialProperties();
  const updated = [newProperty, ...currentList.filter((p) => p.id !== newProperty.id)];
  notifyPropertiesChanged(updated);
  return { data: newProperty, isLiveSupabase: false, error: "Supabase client not configured" };
}

export async function updateProperty(
  id: string,
  updates: Partial<Property>
): Promise<{ data: Property; isLiveSupabase: boolean; error?: string }> {
  const supabase = getSupabaseClient();

  // Ensure cover image and images array sync
  if (updates.images && updates.images.length > 0 && !updates.image) {
    updates.image = updates.images[0];
  } else if (updates.image && (!updates.images || updates.images.length === 0)) {
    updates.images = [updates.image];
  }

  let dbError: string | undefined;

  if (supabase) {
    try {
      const rowUpdates = mapPropertyToRow(updates);
      let { data, error } = await supabase
        .from("properties")
        .update(rowUpdates)
        .eq("id", id)
        .select()
        .single();

      if (error && isMissingCoordinateColumnError(error.message)) {
        const fallbackUpdates = mapPropertyToRow(updates, {
          embedCoordsInSpecs: true,
        });
        const retryRes = await supabase
          .from("properties")
          .update(fallbackUpdates)
          .eq("id", id)
          .select()
          .single();
        data = retryRes.data;
        error = retryRes.error;
      }

      if (error) {
        console.warn("Supabase update failed:", error.message);
        dbError = error.message;
      } else if (data) {
        const updated = mapRowToProperty(data);
        const currentList = getInitialProperties();
        const updatedList = currentList.map((p) => (p.id === id ? updated : p));
        notifyPropertiesChanged(updatedList);
        return { data: updated, isLiveSupabase: true };
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn("Supabase update exception:", message);
      dbError = message;
    }
  }

  // Fallback to local state update
  const currentList = getInitialProperties();
  const updatedList = currentList.map((p) => {
    if (p.id === id) {
      return {
        ...p,
        ...updates,
        featured: updates.featured !== undefined ? Boolean(updates.featured) : p.featured,
        isLuxury: updates.isLuxury !== undefined ? Boolean(updates.isLuxury) : p.isLuxury,
        image: updates.image || p.image,
        images: updates.images || p.images || [updates.image || p.image],
        formattedPrice:
          updates.price !== undefined
            ? `$${Number(updates.price).toLocaleString()}`
            : updates.formattedPrice || p.formattedPrice,
      };
    }
    return p;
  });
  notifyPropertiesChanged(updatedList);

  const updatedProperty = updatedList.find((p) => p.id === id)!;
  return { data: updatedProperty, isLiveSupabase: false, error: dbError };
}

export async function deleteProperty(
  id: string
): Promise<{ success: boolean; isLiveSupabase: boolean; error?: string }> {
  const supabase = getSupabaseClient();
  const currentList = getInitialProperties();
  const removeFromLocal = () => {
    const updatedList = currentList.filter((p) => p.id !== id);
    notifyPropertiesChanged(updatedList);
  };

  if (supabase) {
    try {
      const { error } = await supabase.from("properties").delete().eq("id", id);
      removeFromLocal();
      if (!error) {
        return { success: true, isLiveSupabase: true };
      }
      console.warn("Supabase delete failed:", error.message);
      return { success: true, isLiveSupabase: false, error: error.message };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn("Supabase delete exception:", message);
      removeFromLocal();
      return { success: true, isLiveSupabase: false, error: message };
    }
  }

  removeFromLocal();
  return { success: true, isLiveSupabase: false, error: "Supabase client not configured" };
}

export async function testSupabaseConnection(): Promise<{
  isConnected: boolean;
  tableExists: boolean;
  isPermissionDenied?: boolean;
  bucketExists: boolean;
  message: string;
  error?: string;
}> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      isConnected: false,
      tableExists: false,
      bucketExists: false,
      message: "Supabase credentials are missing or not configured in .env.",
    };
  }

  try {
    const { error: tableError } = await supabase.from("properties").select("id").limit(1);
    const isPermissionDenied =
      tableError?.code === "42501" ||
      tableError?.message?.toLowerCase().includes("permission denied");
    const tableExists = !tableError;

    let bucketExists = false;
    try {
      const { error: listError } = await supabase.storage
        .from(SUPABASE_STORAGE_BUCKET)
        .list("", { limit: 1 });
      bucketExists = !listError;
    } catch {
      bucketExists = false;
    }

    if (isPermissionDenied) {
      return {
        isConnected: true,
        tableExists: true,
        isPermissionDenied: true,
        bucketExists,
        message: `Table "public.properties" is present in Supabase, but permission is denied for the anon API role (code 42501). Run the GRANT permissions snippet in Supabase SQL Editor.`,
        error: tableError?.message,
      };
    }

    if (!tableExists) {
      return {
        isConnected: true,
        tableExists: false,
        bucketExists,
        message: `Project authenticated, but table "public.properties" was not found in schema cache. Run the schema.sql in Supabase SQL Editor.`,
        error: tableError?.message,
      };
    }

    return {
      isConnected: true,
      tableExists: true,
      bucketExists,
      message: "Connected to Supabase! Table 'properties' is live and ready for CRUD operations.",
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      isConnected: false,
      tableExists: false,
      bucketExists: false,
      message: `Connection failed: ${message}`,
      error: message,
    };
  }
}
