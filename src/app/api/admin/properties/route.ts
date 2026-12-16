import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/auth";
import {
  buildServerPropertyRow,
  getSupabaseAdminClient,
  hasServiceRoleKey,
  isMissingCoordinateColumnError,
  mapRowToProperty,
  propertyWriteSchema,
} from "@/lib/supabase-admin";
import type { Property } from "@/types";

export async function POST(request: Request) {
  const session = await verifyAdminRequest(request);
  if (!session) {
    return NextResponse.json(
      { success: false, error: "Unauthorized" },
      { status: 401 }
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

  const parsed = propertyWriteSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: parsed.error.issues[0]?.message || "Invalid property payload.",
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

  const newId = `prop-${Date.now()}`;
  const rawInput = parsed.data as Partial<Property>;
  const initialStatus = rawInput.listingStatus || "active";
  const initialHistory =
    rawInput.activityHistory && rawInput.activityHistory.length > 0
      ? rawInput.activityHistory
      : [
          {
            id: `evt-listed-${Date.now()}`,
            type: "listed" as const,
            date: new Date().toISOString(),
            title:
              rawInput.purpose === "rent"
                ? "Offered for Private Lease"
                : "Listed on Market",
            detail: `Introduced at ${
              rawInput.formattedPrice ||
              `$${Number(rawInput.price || 0).toLocaleString()}`
            }`,
            price: rawInput.price,
            status: initialStatus,
          },
        ];
  const input: Partial<Property> = {
    ...rawInput,
    listingStatus: initialStatus,
    activityHistory: initialHistory,
  };
  const row = { id: newId, ...buildServerPropertyRow(input) };

  try {
    let { data, error } = await supabase
      .from("properties")
      .insert([row])
      .select()
      .single();

    if (error && isMissingCoordinateColumnError(error.message)) {
      const fallbackRow = {
        id: newId,
        ...buildServerPropertyRow(input, { embedCoordsInSpecs: true }),
      };
      const retry = await supabase
        .from("properties")
        .insert([fallbackRow])
        .select()
        .single();
      data = retry.data;
      error = retry.error;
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
            ? "Database requires SUPABASE_SERVICE_ROLE_KEY in the server environment for writes."
            : error?.message || "Database insert failed.",
        },
        { status: needsServiceRole ? 503 : 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        isLiveSupabase: true,
        data: mapRowToProperty(data),
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Database request failed.";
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
