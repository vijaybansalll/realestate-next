import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/auth";
import {
  deleteInquiryRecord,
  inquiryUpdateSchema,
  updateInquiryRecord,
} from "@/lib/inquiries-store";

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
      { success: false, error: "Invalid inquiry ID." },
      { status: 400 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = inquiryUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: parsed.error.issues[0]?.message || "Invalid inquiry update.",
      },
      { status: 400 }
    );
  }

  const res = await updateInquiryRecord(id, parsed.data);
  if (!res.data) {
    return NextResponse.json(
      { success: false, error: res.error || "Inquiry not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    success: true,
    data: res.data,
    isLiveSupabase: res.isLiveSupabase,
  });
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
      { success: false, error: "Invalid inquiry ID." },
      { status: 400 }
    );
  }

  const res = await deleteInquiryRecord(id);
  if (!res.success) {
    return NextResponse.json(
      { success: false, error: "Inquiry not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    success: true,
    isLiveSupabase: res.isLiveSupabase,
  });
}
