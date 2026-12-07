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
  if (!supabase || !hasServiceRoleKey()) {
    return NextResponse.json(
      {
        success: false,
        isLiveSupabase: false,
        failureReason: "unconfigured",
        error: !supabase
          ? "Supabase is not configured on the server."
          : "SUPABASE_SERVICE_ROLE_KEY is missing in the server environment.",
      },
      { status: 503 }
    );
  }

  const newId = `prop-${Date.now()}`;
  const input = parsed.data as Partial<Property>;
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
          failureReason: "database_error",
          error: needsServiceRole
            ? "Database rejected write because SUPABASE_SERVICE_ROLE_KEY is missing in server environment."
            : error?.message || "Database insert failed.",
        },
        { status: needsServiceRole ? 403 : 500 }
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
