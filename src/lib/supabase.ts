import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { stripCaCurrencyPrefix } from "@/lib/geo";
import {
  isMissingCoordinateColumnError,
  mapPropertyToRow,
  mapRowToProperty,
} from "@/lib/supabase-mapper";
import type { Property } from "@/types";

export { mapPropertyToRow, mapRowToProperty };

export type PersistenceFailureReason =
  "unconfigured" | "database_error" | "network_error" | "unauthorized";

export interface MutationResult<T> {
  data: T;
  isLiveSupabase: boolean;
  savedLocallyOnly: boolean;
  failureReason?: PersistenceFailureReason;
  error?: string;
}

export const SUPABASE_STORAGE_BUCKET =
  process.env.NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET || "realestate-bucket";

function getSupabaseEnv() {
  return {
    url: (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim(),
    anonKey: (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim(),
  };
}

export const isSupabaseConfigured = (): boolean => {
  const { url, anonKey } = getSupabaseEnv();
  return (
    Boolean(url) &&
    Boolean(anonKey) &&
    !url.includes("your-project-id") &&
    !url.includes("your-project.supabase.co") &&
    url.startsWith("https://")
  );
};

// Singleton Supabase Client (public read-only anon client)
let cachedClient: SupabaseClient | null = null;

export const getSupabaseClient = (): SupabaseClient | null => {
  if (!isSupabaseConfigured()) {
    return null;
  }
  if (!cachedClient) {
    const { url, anonKey } = getSupabaseEnv();
    cachedClient = createClient(url, anonKey, {
      global: {
        fetch: Object.assign(
          (input: RequestInfo | URL, options: RequestInit = {}) =>
            fetch(input, {
              ...options,
              cache: "no-store",
            }),
          { preconnect: fetch.preconnect }
        ),
      },
    });

    if (typeof window !== "undefined") {
      initSupabaseRealtime();
    }
  }
  return cachedClient;
};

// Helper: read File as base64 data URL (downscaling oversized images for compact local fallback)
export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

async function compressImageInBrowser(
  file: File,
  options: { maxDim: number; quality: number; minBytesToProcess: number }
): Promise<{ blob: Blob; mimeType: string } | null> {
  if (
    typeof document === "undefined" ||
    typeof URL === "undefined" ||
    !file.type.startsWith("image/")
  ) {
    return null;
  }

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const needsResize = Math.max(img.width, img.height) > options.maxDim;
        if (!needsResize && file.size <= options.minBytesToProcess) {
          resolve(null);
          return;
        }

        const scale = Math.min(
          1,
          options.maxDim / Math.max(img.width, img.height)
        );
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        const toBlobAsync = (mime: string) =>
          new Promise<Blob | null>((res) =>
            canvas.toBlob((blob) => res(blob), mime, options.quality)
          );

        void (async () => {
          let blob = await toBlobAsync("image/webp");
          let mimeType = "image/webp";
          if (!blob || blob.type !== "image/webp") {
            blob = await toBlobAsync("image/jpeg");
            mimeType = "image/jpeg";
          }
          if (!blob || (!needsResize && blob.size >= file.size)) {
            resolve(null);
            return;
          }
          resolve({ blob, mimeType });
        })();
      } catch {
        resolve(null);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(null);
    };
    img.src = objectUrl;
  });
}

async function prepareImageFileForUpload(file: File): Promise<File> {
  const compressed = await compressImageInBrowser(file, {
    maxDim: 1920,
    quality: 0.85,
    minBytesToProcess: 1_500_000,
  });
  if (!compressed) return file;

  const baseName = file.name.replace(/\.[^.]+$/, "") || "property-image";
  const ext = compressed.mimeType === "image/webp" ? "webp" : "jpg";
  return new File([compressed.blob], `${baseName}.${ext}`, {
    type: compressed.mimeType,
  });
}

async function readCompactFallbackDataUrl(file: File): Promise<string> {
  const compressed = await compressImageInBrowser(file, {
    maxDim: 1600,
    quality: 0.82,
    minBytesToProcess: 120_000,
  });
  if (compressed) {
    const ext = compressed.mimeType === "image/webp" ? "webp" : "jpg";
    const compactFile = new File([compressed.blob], `fallback.${ext}`, {
      type: compressed.mimeType,
    });
    return readFileAsDataUrl(compactFile);
  }
  return readFileAsDataUrl(file);
}

export function dataUrlToImageFile(dataUrl: string, index = 0): File | null {
  if (typeof File === "undefined" || !dataUrl.startsWith("data:image/")) {
    return null;
  }
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return null;
  const mimeType = match[1];
  const ext = mimeType.split("/")[1]?.replace("jpeg", "jpg") || "jpg";
  try {
    const binary = atob(match[2]);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new File([bytes], `property-image-${Date.now()}-${index}.${ext}`, {
      type: mimeType,
    });
  } catch {
    return null;
  }
}

// Track IDs that have local-only unsynced modifications
const CACHE_KEY = "realestate_properties_cache";
const LOCAL_ONLY_IDS_KEY = "realestate_local_only_ids";
let inMemoryProperties: Property[] = [];
let inMemoryLocalOnlyIds = new Set<string>();

export function getLocalOnlyPropertyIds(): Set<string> {
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(LOCAL_ONLY_IDS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          inMemoryLocalOnlyIds = new Set(parsed.map(String));
        }
      }
    } catch {
      // Ignore storage parse errors
    }
  }
  return new Set(inMemoryLocalOnlyIds);
}

function saveLocalOnlyIds(ids: Set<string>) {
  inMemoryLocalOnlyIds = new Set(ids);
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(
        LOCAL_ONLY_IDS_KEY,
        JSON.stringify(Array.from(inMemoryLocalOnlyIds))
      );
    } catch {
      // Ignore storage quota errors
    }
  }
}

export function markPropertyLocalOnly(id: string, isLocalOnly: boolean) {
  const next = getLocalOnlyPropertyIds();
  if (isLocalOnly) {
    next.add(id);
  } else {
    next.delete(id);
  }
  saveLocalOnlyIds(next);
}

export function clearAllLocalOnlyMarkers() {
  saveLocalOnlyIds(new Set());
}

export function resetSupabaseCacheForTests() {
  inMemoryProperties = [];
  inMemoryLocalOnlyIds = new Set();
  cachedClient = null;
  inFlightFetchProperties = null;
  lastBrowserFetchAt = 0;
  lastBrowserFetchResult = null;
}

// Upload multiple property images via authenticated admin upload endpoint (per-file to avoid request size limits)
export async function uploadPropertyImagesToSupabase(files: File[]): Promise<{
  urls: string[];
  isLiveSupabase: boolean;
  savedLocallyOnly: boolean;
  failureReason?: PersistenceFailureReason;
  error?: string;
  totalOriginalBytes?: number;
  totalOptimizedBytes?: number;
}> {
  if (typeof window !== "undefined") {
    const urls: string[] = [];
    let allUploadedLive = true;
    let firstFailureReason: PersistenceFailureReason | undefined;
    let firstError: string | undefined;
    let totalOriginalBytes = 0;
    let totalOptimizedBytes = 0;

    for (const file of files) {
      totalOriginalBytes += file.size;
      try {
        const preparedFile = await prepareImageFileForUpload(file);
        const formData = new FormData();
        formData.append("files", preparedFile);

        const response = await fetch("/api/admin/upload", {
          method: "POST",
          body: formData,
        });

        const payload = (await response.json().catch(() => null)) as {
          success?: boolean;
          urls?: string[];
          isLiveSupabase?: boolean;
          failureReason?: PersistenceFailureReason;
          error?: string;
          totalOptimizedBytes?: number;
        } | null;

        if (response.status === 401) {
          return {
            urls: [],
            isLiveSupabase: false,
            savedLocallyOnly: false,
            failureReason: "unauthorized",
            error: "Your admin session expired. Please sign in again.",
          };
        }

        if (
          response.ok &&
          payload?.success &&
          Array.isArray(payload.urls) &&
          payload.urls[0]
        ) {
          urls.push(payload.urls[0]);
          totalOptimizedBytes +=
            typeof payload.totalOptimizedBytes === "number"
              ? payload.totalOptimizedBytes
              : preparedFile.size;
          continue;
        }

        allUploadedLive = false;
        firstFailureReason ||= payload?.failureReason || "database_error";
        firstError ||=
          payload?.error ||
          `Storage upload failed (HTTP ${response.status}). Using local preview only.`;
        const fallbackUrl = await readCompactFallbackDataUrl(file);
        urls.push(fallbackUrl);
        totalOptimizedBytes += Math.round((fallbackUrl.length * 3) / 4);
      } catch (err: unknown) {
        allUploadedLive = false;
        firstFailureReason ||= "network_error";
        firstError ||= err instanceof Error ? err.message : String(err);
        const fallbackUrl = await readCompactFallbackDataUrl(file);
        urls.push(fallbackUrl);
        totalOptimizedBytes += Math.round((fallbackUrl.length * 3) / 4);
      }
    }

    if (allUploadedLive && urls.length === files.length) {
      return {
        urls,
        isLiveSupabase: true,
        savedLocallyOnly: false,
        totalOriginalBytes,
        totalOptimizedBytes,
      };
    }

    return {
      urls,
      isLiveSupabase: false,
      savedLocallyOnly: true,
      failureReason: firstFailureReason,
      error: firstError,
      totalOriginalBytes,
      totalOptimizedBytes,
    };
  }

  const uploadedUrls = await Promise.all(files.map(readFileAsDataUrl));
  return {
    urls: uploadedUrls,
    isLiveSupabase: false,
    savedLocallyOnly: true,
    failureReason: "unconfigured",
    error: "Server upload API is only called from browser sessions.",
  };
}

export function getInitialProperties(): Property[] {
  if (typeof window !== "undefined") {
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const normalized = (parsed as Property[]).map((item) =>
            item.formattedPrice
              ? {
                  ...item,
                  formattedPrice: stripCaCurrencyPrefix(item.formattedPrice),
                }
              : item
          );
          inMemoryProperties = normalized;
          return normalized;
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
  lastBrowserFetchAt = 0;
  lastBrowserFetchResult = null;
  savePropertiesToCache(props);

  listeners.forEach((fn) => {
    try {
      fn(props);
    } catch (err) {
      console.error("Error executing property listener:", err);
    }
  });

  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("properties-updated", { detail: props })
    );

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
              const mapped = mergeLocalOnlyProperties(
                data.map(mapRowToProperty)
              );
              notifyPropertiesChanged(mapped);
            }
          } catch (err) {
            console.warn(
              "Failed to refetch properties after realtime event:",
              err
            );
          }
        }
      )
      .subscribe();
  } catch (err) {
    console.warn("Could not setup Supabase realtime subscription:", err);
  }
}

export type FetchPropertiesResult = {
  data: Property[];
  isLiveSupabase: boolean;
  isUsingFallback: boolean;
  error?: string;
};

const BROWSER_FETCH_TTL_MS = 15_000;
let inFlightFetchProperties: Promise<FetchPropertiesResult> | null = null;
let lastBrowserFetchAt = 0;
let lastBrowserFetchResult: FetchPropertiesResult | null = null;

function mergeLocalOnlyProperties(remoteList: Property[]): Property[] {
  const localIds = getLocalOnlyPropertyIds();
  if (localIds.size === 0) return remoteList;

  const localById = new Map<string, Property>();
  for (const item of getInitialProperties()) {
    if (localIds.has(item.id)) {
      localById.set(item.id, item);
    }
  }
  if (localById.size === 0) return remoteList;

  const mergedRemote = remoteList.map((item) => {
    const localOverride = localById.get(item.id);
    if (localOverride) {
      localById.delete(item.id);
      return localOverride;
    }
    return item;
  });

  return [...localById.values(), ...mergedRemote];
}

async function fetchPropertiesInternal(): Promise<FetchPropertiesResult> {
  const supabase = getSupabaseClient();

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("properties")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        console.warn(
          "Supabase query failed, falling back to local dataset:",
          error.message
        );
        return {
          data: getInitialProperties(),
          isLiveSupabase: false,
          isUsingFallback: true,
          error: error.message,
        };
      }

      if (data) {
        const mapped = mergeLocalOnlyProperties(data.map(mapRowToProperty));
        savePropertiesToCache(mapped);
        return {
          data: mapped,
          isLiveSupabase: true,
          isUsingFallback: false,
        };
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn("Supabase fetch exception, using fallback:", message);
      return {
        data: getInitialProperties(),
        isLiveSupabase: false,
        isUsingFallback: true,
        error: message,
      };
    }
  }

  return {
    data: getInitialProperties(),
    isLiveSupabase: false,
    isUsingFallback: true,
  };
}

export async function fetchProperties(): Promise<FetchPropertiesResult> {
  if (typeof window === "undefined") {
    return fetchPropertiesInternal();
  }

  if (
    lastBrowserFetchResult &&
    Date.now() - lastBrowserFetchAt < BROWSER_FETCH_TTL_MS
  ) {
    return lastBrowserFetchResult;
  }

  if (!inFlightFetchProperties) {
    inFlightFetchProperties = fetchPropertiesInternal()
      .then((res) => {
        if (res.isLiveSupabase) {
          lastBrowserFetchAt = Date.now();
          lastBrowserFetchResult = res;
        }
        return res;
      })
      .finally(() => {
        inFlightFetchProperties = null;
      });
  }

  return inFlightFetchProperties;
}

export async function fetchPropertyById(
  id: string
): Promise<{ data: Property | null; isLiveSupabase: boolean; error?: string }> {
  if (getLocalOnlyPropertyIds().has(id)) {
    const localFound = getInitialProperties().find((p) => p.id === id) || null;
    if (localFound) {
      return { data: localFound, isLiveSupabase: false };
    }
  }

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
): Promise<MutationResult<Property>> {
  const newId = `prop-${Date.now()}`;
  const coverImage =
    propertyData.image || (propertyData.images && propertyData.images[0]) || "";
  const allImages =
    propertyData.images && propertyData.images.length > 0
      ? propertyData.images
      : [coverImage].filter(Boolean);

  const nowIso = new Date().toISOString();
  const newProperty: Property = {
    ...propertyData,
    id: newId,
    image: coverImage,
    images: allImages,
    listingStatus: propertyData.listingStatus || "active",
    createdAt: propertyData.createdAt || nowIso,
    updatedAt: propertyData.updatedAt || nowIso,
    activityHistory:
      propertyData.activityHistory && propertyData.activityHistory.length > 0
        ? propertyData.activityHistory
        : [
            {
              id: `evt-listed-${Date.now()}`,
              type: "listed",
              date: nowIso,
              title:
                propertyData.purpose === "rent"
                  ? "Offered for Private Lease"
                  : "Listed on Market",
              detail: `Introduced at ${
                propertyData.formattedPrice ||
                `$${Number(propertyData.price || 0).toLocaleString()}`
              }`,
              price: propertyData.price,
              status: propertyData.listingStatus || "active",
            },
          ],
    formattedPrice:
      propertyData.formattedPrice ||
      `$${Number(propertyData.price || 0).toLocaleString()}`,
  };

  const saveLocally = (
    reason: PersistenceFailureReason,
    error?: string
  ): MutationResult<Property> => {
    const currentList = getInitialProperties();
    const updated = [
      newProperty,
      ...currentList.filter((p) => p.id !== newProperty.id),
    ];
    markPropertyLocalOnly(newProperty.id, true);
    notifyPropertiesChanged(updated);
    return {
      data: newProperty,
      isLiveSupabase: false,
      savedLocallyOnly: true,
      failureReason: reason,
      error,
    };
  };

  if (typeof window !== "undefined") {
    try {
      const response = await fetch("/api/admin/properties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newProperty),
      });

      const result = (await response.json().catch(() => null)) as {
        success?: boolean;
        data?: Property;
        isLiveSupabase?: boolean;
        failureReason?: PersistenceFailureReason;
        error?: string;
      } | null;

      if (response.status === 401) {
        return {
          data: newProperty,
          isLiveSupabase: false,
          savedLocallyOnly: false,
          failureReason: "unauthorized",
          error:
            result?.error ||
            "Your admin session expired. Please sign in again.",
        };
      }

      if (response.ok && result?.success && result.data) {
        const saved = result.data;
        const currentList = getInitialProperties();
        const updated = [
          saved,
          ...currentList.filter((p) => p.id !== saved.id),
        ];
        markPropertyLocalOnly(saved.id, false);
        notifyPropertiesChanged(updated);
        return {
          data: saved,
          isLiveSupabase: true,
          savedLocallyOnly: false,
        };
      }

      const reason =
        result?.failureReason ||
        (response.status === 503 ? "unconfigured" : "database_error");
      return saveLocally(
        reason,
        result?.error || `Database save failed (HTTP ${response.status}).`
      );
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      return saveLocally("network_error", message);
    }
  }

  // Direct server/test fallback when invoked outside browser
  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const row = { id: newId, ...mapPropertyToRow(newProperty) };
      let { data, error } = await supabase
        .from("properties")
        .insert([row])
        .select()
        .single();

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

      if (!error && data) {
        const saved = mapRowToProperty(data);
        const currentList = getInitialProperties();
        const updated = [
          saved,
          ...currentList.filter((p) => p.id !== saved.id),
        ];
        markPropertyLocalOnly(saved.id, false);
        notifyPropertiesChanged(updated);
        return {
          data: saved,
          isLiveSupabase: true,
          savedLocallyOnly: false,
        };
      }

      return saveLocally("database_error", error?.message || "Insert failed.");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      return saveLocally("database_error", message);
    }
  }

  return saveLocally("unconfigured", "Supabase client not configured");
}

export async function updateProperty(
  id: string,
  updates: Partial<Property>
): Promise<MutationResult<Property>> {
  if (updates.images && updates.images.length > 0 && !updates.image) {
    updates.image = updates.images[0];
  } else if (
    updates.image &&
    (!updates.images || updates.images.length === 0)
  ) {
    updates.images = [updates.image];
  }

  const saveLocally = (
    reason: PersistenceFailureReason,
    error?: string
  ): MutationResult<Property> => {
    const nowIso = new Date().toISOString();
    const currentList = getInitialProperties();
    const updatedList = currentList.map((p) => {
      if (p.id === id) {
        const nextHistory = [
          ...(updates.activityHistory ?? p.activityHistory ?? []),
        ];
        let nextStatus = updates.listingStatus ?? p.listingStatus ?? "active";
        if (typeof updates.price === "number" && updates.price !== p.price) {
          const diff = updates.price - p.price;
          nextHistory.unshift({
            id: `evt-price-${Date.now()}`,
            type: "price-change",
            date: nowIso,
            title: `${diff < 0 ? "Price Reduced" : "Price Adjusted"} (${diff < 0 ? "-" : "+"}$${Math.abs(diff).toLocaleString()})`,
            detail: `Updated from $${p.price.toLocaleString()} to $${updates.price.toLocaleString()}`,
            price: updates.price,
            previousPrice: p.price,
          });
          if (!updates.listingStatus && diff < 0) {
            nextStatus = "price-reduced";
          }
        }
        if (
          updates.listingStatus &&
          updates.listingStatus !== (p.listingStatus || "active")
        ) {
          nextHistory.unshift({
            id: `evt-status-${Date.now()}`,
            type: "status-change",
            date: nowIso,
            title: `Status changed to ${updates.listingStatus}`,
            detail: `Updated from ${p.listingStatus || "active"}`,
            status: updates.listingStatus,
          });
        }
        return {
          ...p,
          ...updates,
          listingStatus: nextStatus,
          activityHistory: nextHistory.slice(0, 50),
          updatedAt: nowIso,
          featured:
            updates.featured !== undefined
              ? Boolean(updates.featured)
              : p.featured,
          isLuxury:
            updates.isLuxury !== undefined
              ? Boolean(updates.isLuxury)
              : p.isLuxury,
          image: updates.image || p.image,
          images: updates.images || p.images || [updates.image || p.image],
          formattedPrice:
            updates.formattedPrice ||
            (updates.price !== undefined
              ? `$${Number(updates.price).toLocaleString()}${(updates.purpose ?? p.purpose) === "rent" ? "/mo" : ""}`
              : p.formattedPrice),
        };
      }
      return p;
    });
    markPropertyLocalOnly(id, true);
    notifyPropertiesChanged(updatedList);
    const updatedProperty =
      updatedList.find((p) => p.id === id) || ({ id, ...updates } as Property);

    return {
      data: updatedProperty,
      isLiveSupabase: false,
      savedLocallyOnly: true,
      failureReason: reason,
      error,
    };
  };

  if (typeof window !== "undefined") {
    try {
      const response = await fetch(
        `/api/admin/properties/${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updates),
        }
      );

      const result = (await response.json().catch(() => null)) as {
        success?: boolean;
        data?: Property;
        isLiveSupabase?: boolean;
        failureReason?: PersistenceFailureReason;
        error?: string;
      } | null;

      if (response.status === 401) {
        const current = getInitialProperties().find((p) => p.id === id);
        return {
          data: current || ({ id, ...updates } as Property),
          isLiveSupabase: false,
          savedLocallyOnly: false,
          failureReason: "unauthorized",
          error:
            result?.error ||
            "Your admin session expired. Please sign in again.",
        };
      }

      if (response.ok && result?.success && result.data) {
        const updated = result.data;
        const currentList = getInitialProperties();
        const updatedList = currentList.map((p) => (p.id === id ? updated : p));
        markPropertyLocalOnly(id, false);
        notifyPropertiesChanged(updatedList);
        return {
          data: updated,
          isLiveSupabase: true,
          savedLocallyOnly: false,
        };
      }

      const reason =
        result?.failureReason ||
        (response.status === 503 ? "unconfigured" : "database_error");
      return saveLocally(
        reason,
        result?.error || `Database update failed (HTTP ${response.status}).`
      );
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      return saveLocally("network_error", message);
    }
  }

  const supabase = getSupabaseClient();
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

      if (!error && data) {
        const updated = mapRowToProperty(data);
        const currentList = getInitialProperties();
        const updatedList = currentList.map((p) => (p.id === id ? updated : p));
        markPropertyLocalOnly(id, false);
        notifyPropertiesChanged(updatedList);
        return {
          data: updated,
          isLiveSupabase: true,
          savedLocallyOnly: false,
        };
      }

      return saveLocally("database_error", error?.message || "Update failed.");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      return saveLocally("database_error", message);
    }
  }

  return saveLocally("unconfigured", "Supabase client not configured");
}

export async function deleteProperty(id: string): Promise<{
  success: boolean;
  isLiveSupabase: boolean;
  savedLocallyOnly: boolean;
  failureReason?: PersistenceFailureReason;
  error?: string;
}> {
  const removeFromLocal = () => {
    const currentList = getInitialProperties();
    const updatedList = currentList.filter((p) => p.id !== id);
    markPropertyLocalOnly(id, false);
    notifyPropertiesChanged(updatedList);
  };

  if (typeof window !== "undefined") {
    try {
      const response = await fetch(
        `/api/admin/properties/${encodeURIComponent(id)}`,
        {
          method: "DELETE",
        }
      );

      const result = (await response.json().catch(() => null)) as {
        success?: boolean;
        isLiveSupabase?: boolean;
        failureReason?: PersistenceFailureReason;
        error?: string;
      } | null;

      if (response.status === 401) {
        return {
          success: false,
          isLiveSupabase: false,
          savedLocallyOnly: false,
          failureReason: "unauthorized",
          error:
            result?.error ||
            "Your admin session expired. Please sign in again.",
        };
      }

      if (response.ok && result?.success) {
        removeFromLocal();
        return {
          success: true,
          isLiveSupabase: true,
          savedLocallyOnly: false,
        };
      }

      const reason =
        result?.failureReason ||
        (response.status === 503 ? "unconfigured" : "database_error");
      removeFromLocal();
      return {
        success: false,
        isLiveSupabase: false,
        savedLocallyOnly: true,
        failureReason: reason,
        error:
          result?.error || `Database delete failed (HTTP ${response.status}).`,
      };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      removeFromLocal();
      return {
        success: false,
        isLiveSupabase: false,
        savedLocallyOnly: true,
        failureReason: "network_error",
        error: message,
      };
    }
  }

  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { error } = await supabase.from("properties").delete().eq("id", id);
      removeFromLocal();
      if (!error) {
        return {
          success: true,
          isLiveSupabase: true,
          savedLocallyOnly: false,
        };
      }
      return {
        success: false,
        isLiveSupabase: false,
        savedLocallyOnly: true,
        failureReason: "database_error",
        error: error.message,
      };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      removeFromLocal();
      return {
        success: false,
        isLiveSupabase: false,
        savedLocallyOnly: true,
        failureReason: "database_error",
        error: message,
      };
    }
  }

  removeFromLocal();
  return {
    success: false,
    isLiveSupabase: false,
    savedLocallyOnly: true,
    failureReason: "unconfigured",
    error: "Supabase client not configured",
  };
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
    const { error: tableError } = await supabase
      .from("properties")
      .select("id")
      .limit(1);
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
        message: `Table "public.properties" is present in Supabase, but permission is denied for the anon API role (code 42501). Run the schema.sql script in Supabase SQL Editor.`,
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
      message:
        "Connected to Supabase! Table 'properties' is live and ready for CRUD operations.",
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
