import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/auth";
import {
  buildServerPropertyRow,
  getSupabaseAdminClient,
  hasServiceRoleKey,
  isMissingCoordinateColumnError,
  mapRowToProperty,
  propertyUpdateSchema,
} from "@/lib/supabase-admin";
import type { Property } from "@/types";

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

  const updates = parsed.data as Partial<Property>;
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
            ? "Database rejected update because SUPABASE_SERVICE_ROLE_KEY is missing in server environment."
            : error?.message || "Database update failed.",
        },
        { status: needsServiceRole ? 403 : 500 }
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
          failureReason: "database_error",
          error: needsServiceRole
            ? "Database rejected delete because SUPABASE_SERVICE_ROLE_KEY is missing in server environment."
            : error.message,
        },
        { status: needsServiceRole ? 403 : 500 }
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
