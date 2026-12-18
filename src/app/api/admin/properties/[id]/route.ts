import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/auth";
import {
  buildServerPropertyRow,
  getSupabaseAdminClient,
  hasServiceRoleKey,
  isMissingCoordinateColumnError,
  mapRowToProperty,
  propertyUpdateSchema,
  propertyWriteSchema,
} from "@/lib/supabase-admin";
import type { ListingActivityEvent, Property } from "@/types";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  const session = await verifyAdminRequest(request);
  if (!session) {
    return NextResponse.json(
      { success: false, error: "Unauthorized" },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  if (!id || id.length > 120) {
    return NextResponse.json(
      { success: false, error: "Invalid property ID." },
      { status: 400 }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = propertyUpdateSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: parsed.error.issues[0]?.message || "Invalid update payload.",
      },
      { status: 400 }
    );
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json(
      {
        success: false,
        isLiveSupabase: false,
        failureReason: "unconfigured",
        error: "Supabase is not configured on the server.",
      },
      { status: 503 }
    );
  }

  let updates = parsed.data as Partial<Property>;

  // Automatically record price or listing status transitions into activityHistory
  try {
    const existingRes = await supabase
      .from("properties")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (existingRes.data) {
      const current = mapRowToProperty(
        existingRes.data as Record<string, unknown>
      );
      const nowIso = new Date().toISOString();
      const nextHistory: ListingActivityEvent[] = [
        ...(updates.activityHistory ?? current.activityHistory ?? []),
      ];

      if (
        typeof updates.price === "number" &&
        updates.price !== current.price
      ) {
        const diff = updates.price - current.price;
        const absDiff = Math.abs(diff).toLocaleString();
        const priceAction = diff < 0 ? "Price Reduced" : "Price Adjusted";
        nextHistory.unshift({
          id: `evt-price-${Date.now()}`,
          type: "price-change",
          date: nowIso,
          title: `${priceAction} (${diff < 0 ? "-" : "+"}$${absDiff})`,
          detail: `Updated from $${current.price.toLocaleString()} to $${updates.price.toLocaleString()}`,
          price: updates.price,
          previousPrice: current.price,
        });
        if (!updates.listingStatus && diff < 0) {
          updates = { ...updates, listingStatus: "price-reduced" };
        }
      }

      if (
        updates.listingStatus &&
        updates.listingStatus !== (current.listingStatus || "active")
      ) {
        const labels: Record<string, string> = {
          active: "Active on Market",
          "price-reduced": "Price Adjusted",
          "under-offer": "Under Offer",
          sold: "Sold",
          leased: "Leased",
        };
        nextHistory.unshift({
          id: `evt-status-${Date.now()}`,
          type: "status-change",
          date: nowIso,
          title: `Status changed to ${labels[updates.listingStatus] || updates.listingStatus}`,
          detail: `Updated from ${labels[current.listingStatus || "active"] || "Active"}`,
          status: updates.listingStatus,
        });
      }

      updates = {
        ...updates,
        activityHistory: nextHistory.slice(0, 50),
      };
    }
  } catch {
    // Best-effort history enrichment; proceed with update even if pre-fetch fails
  }

  const rowUpdates = buildServerPropertyRow(updates);

  try {
    let { data, error } = await supabase
      .from("properties")
      .update(rowUpdates)
      .eq("id", id)
      .select()
      .single();

    if (error && isMissingCoordinateColumnError(error.message)) {
      const fallbackUpdates = buildServerPropertyRow(updates, {
        embedCoordsInSpecs: true,
      });
      const retry = await supabase
        .from("properties")
        .update(fallbackUpdates)
        .eq("id", id)
        .select()
        .single();
      data = retry.data;
      error = retry.error;
    }

    // If the row didn't exist in Supabase yet (e.g. an unseeded catalog item edited in admin), upsert when full payload is present
    if (error?.code === "PGRST116") {
      const fullParsed = propertyWriteSchema.safeParse(rawBody);
      if (fullParsed.success) {
        const fullInput = fullParsed.data as Partial<Property>;
        const fullRow = { id, ...buildServerPropertyRow(fullInput) };
        let upsertRes = await supabase
          .from("properties")
          .upsert([fullRow])
          .select()
          .single();
        if (
          upsertRes.error &&
          isMissingCoordinateColumnError(upsertRes.error.message)
        ) {
          upsertRes = await supabase
            .from("properties")
            .upsert([
              {
                id,
                ...buildServerPropertyRow(fullInput, {
                  embedCoordsInSpecs: true,
                }),
              },
            ])
            .select()
            .single();
        }
        data = upsertRes.data;
        error = upsertRes.error;
      }
    }

    if (error || !data) {
      const needsServiceRole =
        !hasServiceRoleKey() &&
        (error?.code === "42501" ||
          error?.message?.toLowerCase().includes("row-level security") ||
          error?.message?.toLowerCase().includes("permission denied"));

      return NextResponse.json(
        {
          success: false,
          isLiveSupabase: false,
          failureReason: needsServiceRole ? "unconfigured" : "database_error",
          error: needsServiceRole
            ? "Database requires SUPABASE_SERVICE_ROLE_KEY in the server environment for updates."
            : error?.message || "Database update failed.",
        },
        { status: needsServiceRole ? 503 : 500 }
      );
    }

    return NextResponse.json({
      success: true,
      isLiveSupabase: true,
      data: mapRowToProperty(data),
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Database update failed.";
    return NextResponse.json(
      {
        success: false,
        isLiveSupabase: false,
        failureReason: "database_error",
        error: message,
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const session = await verifyAdminRequest(request);
  if (!session) {
    return NextResponse.json(
      { success: false, error: "Unauthorized" },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  if (!id || id.length > 120) {
    return NextResponse.json(
      { success: false, error: "Invalid property ID." },
      { status: 400 }
    );
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json(
      {
        success: false,
        isLiveSupabase: false,
        failureReason: "unconfigured",
        error: "Supabase is not configured on the server.",
      },
      { status: 503 }
    );
  }

  try {
    const { error } = await supabase.from("properties").delete().eq("id", id);

    if (error) {
      const needsServiceRole =
        !hasServiceRoleKey() &&
        (error.code === "42501" ||
          error.message.toLowerCase().includes("row-level security") ||
          error.message.toLowerCase().includes("permission denied"));

      return NextResponse.json(
        {
          success: false,
          isLiveSupabase: false,
          failureReason: needsServiceRole ? "unconfigured" : "database_error",
          error: needsServiceRole
            ? "Database requires SUPABASE_SERVICE_ROLE_KEY in the server environment for deletes."
            : error.message,
        },
        { status: needsServiceRole ? 503 : 500 }
      );
    }

    return NextResponse.json({
      success: true,
      isLiveSupabase: true,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Database delete failed.";
    return NextResponse.json(
      {
        success: false,
        isLiveSupabase: false,
        failureReason: "database_error",
        error: message,
      },
      { status: 500 }
    );
  }
}
