import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { ADMIN_SESSION_COOKIE, createAdminSessionToken } from "@/lib/auth";
import { POST as createPropertyRoute } from "@/app/api/admin/properties/route";
import {
  PATCH as updatePropertyRoute,
  DELETE as deletePropertyRoute,
} from "@/app/api/admin/properties/[id]/route";
import nextConfig from "../next.config";
import {
  createProperty,
  dataUrlToImageFile,
  deleteProperty,
  fetchProperties,
  fetchPropertyById,
  getLocalOnlyPropertyIds,
  resetSupabaseCacheForTests,
  updateProperty,
} from "@/lib/supabase";

const originalSupabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const originalAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const originalServiceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;

describe("Property CRUD routes & Supabase unavailable fallback", () => {
  beforeEach(() => {
    resetSupabaseCacheForTests();
    process.env.NEXT_PUBLIC_SUPABASE_URL = "";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "";
  });

  afterEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = originalSupabaseUrl;
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = originalAnonKey;
    process.env.SUPABASE_SERVICE_ROLE_KEY = originalServiceRole;
    resetSupabaseCacheForTests();
  });

  it("blocks unauthenticated and forged admin property API calls", async () => {
    const createUnauth = await createPropertyRoute(
      new Request("http://localhost:3000/api/admin/properties", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `${ADMIN_SESSION_COOKIE}=authenticated`,
        },
        body: JSON.stringify({ title: "Test", location: "LA", price: 1000000 }),
      })
    );
    expect(createUnauth.status).toBe(401);

    const patchUnauth = await updatePropertyRoute(
      new Request("http://localhost:3000/api/admin/properties/prop-1", {
        method: "PATCH",
        body: JSON.stringify({ title: "Updated" }),
      }),
      { params: Promise.resolve({ id: "prop-1" }) }
    );
    expect(patchUnauth.status).toBe(401);

    const deleteUnauth = await deletePropertyRoute(
      new Request("http://localhost:3000/api/admin/properties/prop-1", {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: "prop-1" }) }
    );
    expect(deleteUnauth.status).toBe(401);
  });

  it("validates payloads and reports 503 when Supabase is unavailable on admin API", async () => {
    const token = await createAdminSessionToken("admin");

    const badPayload = await createPropertyRoute(
      new Request("http://localhost:3000/api/admin/properties", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `${ADMIN_SESSION_COOKIE}=${token}`,
        },
        body: JSON.stringify({
          title: "X",
          location: "Malibu",
          purpose: "buy",
          type: "villa",
          price: -50,
        }),
      })
    );
    expect(badPayload.status).toBe(400);

    const unconfiguredCreate = await createPropertyRoute(
      new Request("http://localhost:3000/api/admin/properties", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `${ADMIN_SESSION_COOKIE}=${token}`,
        },
        body: JSON.stringify({
          title: "Ocean Horizon Residence",
          location: "Malibu, California",
          latitude: 34.0259,
          longitude: -118.7798,
          purpose: "buy",
          type: "villa",
          price: 9500000,
        }),
      })
    );
    expect(unconfiguredCreate.status).toBe(503);
    const json = await unconfiguredCreate.json();
    expect(json.isLiveSupabase).toBe(false);
    expect(json.failureReason).toBe("unconfigured");
  });

  it("distinguishes local-only create, edit, and delete when Supabase is unavailable", async () => {
    const initialFetch = await fetchProperties();
    expect(initialFetch.isLiveSupabase).toBe(false);
    expect(initialFetch.isUsingFallback).toBe(true);
    expect(initialFetch.data.length).toBeGreaterThan(0);

    // Create locally when Supabase is unconfigured
    const created = await createProperty({
      title: "Cliffside Glass Villa",
      location: "Big Sur, California",
      latitude: 36.2704,
      longitude: -121.8081,
      purpose: "buy",
      type: "villa",
      bhk: 4,
      bedrooms: 4,
      bathrooms: 5,
      garage: 2,
      price: 12500000,
      formattedPrice: "$12,500,000",
      isLuxury: true,
      homeAreaSqM: 500,
      landAreaSqM: 2500,
      size: "500 m²",
      image: "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9",
    });

    expect(created.isLiveSupabase).toBe(false);
    expect(created.savedLocallyOnly).toBe(true);
    expect(created.failureReason).toBe("unconfigured");
    expect(getLocalOnlyPropertyIds().has(created.data.id)).toBe(true);

    // Read back created property from local fallback
    const fetchedById = await fetchPropertyById(created.data.id);
    expect(fetchedById.data?.title).toBe("Cliffside Glass Villa");
    expect(fetchedById.data?.latitude).toBe(36.2704);

    // Edit property locally
    const edited = await updateProperty(created.data.id, {
      title: "Cliffside Glass Estate",
      price: 13000000,
    });
    expect(edited.isLiveSupabase).toBe(false);
    expect(edited.savedLocallyOnly).toBe(true);
    expect(edited.data.title).toBe("Cliffside Glass Estate");
    expect(edited.data.formattedPrice).toBe("$13,000,000");

    // Delete property locally
    const deleted = await deleteProperty(created.data.id);
    expect(deleted.isLiveSupabase).toBe(false);
    expect(deleted.savedLocallyOnly).toBe(true);
    expect(getLocalOnlyPropertyIds().has(created.data.id)).toBe(false);

    const afterDelete = await fetchPropertyById(created.data.id);
    expect(afterDelete.data).toBeNull();
  });

  it("saves via anon/publishable client when RLS permits and falls back to 503 unconfigured when RLS blocks writes", async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-public-key";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "";

    const token = await createAdminSessionToken("admin");
    const originalFetch = globalThis.fetch;

    // Case 1: Database permits insert with public key & missing lat/lng column -> retries with embedCoordsInSpecs and returns 201
    let insertAttempt = 0;
    globalThis.fetch = (async () => {
      insertAttempt += 1;
      if (insertAttempt === 1) {
        return new Response(
          JSON.stringify({
            code: "PGRST204",
            message:
              "Could not find the 'latitude' column of 'properties' in the schema cache",
          }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(
        JSON.stringify({
          id: "prop-test-created",
          title: "Harbor Glass Residence",
          location: "Malibu, California",
          purpose: "buy",
          type: "villa",
          price: 9500000,
          specs: { __latitude: 34.0259, __longitude: -118.7798 },
        }),
        { status: 201, headers: { "Content-Type": "application/json" } }
      );
    }) as unknown as typeof fetch;

    try {
      const okRes = await createPropertyRoute(
        new Request("http://localhost:3000/api/admin/properties", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            cookie: `${ADMIN_SESSION_COOKIE}=${token}`,
          },
          body: JSON.stringify({
            title: "Harbor Glass Residence",
            location: "Malibu, California",
            latitude: 34.0259,
            longitude: -118.7798,
            purpose: "buy",
            type: "villa",
            price: 9500000,
          }),
        })
      );
      expect(okRes.status).toBe(201);
      const okJson = await okRes.json();
      expect(okJson.isLiveSupabase).toBe(true);
      expect(okJson.data.latitude).toBe(34.0259);

      // Case 2: Database rejects public key write via RLS -> returns 503 unconfigured cleanly
      globalThis.fetch = (async () =>
        new Response(
          JSON.stringify({
            code: "42501",
            message: "new row violates row-level security policy",
          }),
          { status: 403, headers: { "Content-Type": "application/json" } }
        )) as unknown as typeof fetch;

      const blockedRes = await createPropertyRoute(
        new Request("http://localhost:3000/api/admin/properties", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            cookie: `${ADMIN_SESSION_COOKIE}=${token}`,
          },
          body: JSON.stringify({
            title: "Harbor Glass Residence",
            location: "Malibu, California",
            latitude: 34.0259,
            longitude: -118.7798,
            purpose: "buy",
            type: "villa",
            price: 9500000,
          }),
        })
      );

      expect(blockedRes.status).toBe(503);
      const blockedJson = await blockedRes.json();
      expect(blockedJson.isLiveSupabase).toBe(false);
      expect(blockedJson.failureReason).toBe("unconfigured");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("configures generous proxy body limits and converts embedded image data URLs for upload", () => {
    expect(nextConfig.experimental?.proxyClientMaxBodySize).toBe("100mb");

    const png1x1Base64 =
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
    const file = dataUrlToImageFile(png1x1Base64, 0);
    expect(file).not.toBeNull();
    expect(file!.type).toBe("image/png");
    expect(file!.size).toBeGreaterThan(0);

    expect(dataUrlToImageFile("https://example.com/photo.jpg")).toBeNull();
  });
});
