import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/auth";
import { ALL_PROPERTIES } from "@/data/properties";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  createListingAlert,
  listListingAlerts,
  listingAlertCreateSchema,
  matchesListingAlert,
} from "@/lib/alerts-store";

export async function GET(request: Request) {
  const session = await verifyAdminRequest(request);
  if (!session) {
    return NextResponse.json(
      { success: false, error: "Unauthorized" },
      { status: 401 }
    );
  }

  const res = await listListingAlerts();
  return NextResponse.json({
    success: true,
    data: res.data,
    isLiveSupabase: res.isLiveSupabase,
  });
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rateCheck = checkRateLimit(`alerts:ip:${ip}`, {
    maxRequests: 8,
    windowMs: 10 * 60 * 1000,
  });
  if (!rateCheck.allowed) {
    return NextResponse.json(
      {
        success: false,
        error: "Too many alert subscription requests. Please wait a few minutes.",
      },
      { status: 429 }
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

  const parsed = listingAlertCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: parsed.error.issues[0]?.message || "Invalid alert criteria.",
      },
      { status: 400 }
    );
  }

  const saved = await createListingAlert(parsed.data);
  const matchingCount = ALL_PROPERTIES.filter((prop) =>
    matchesListingAlert(prop, saved.data)
  ).length;

  return NextResponse.json({
    success: true,
    alert: saved.data,
    matchingCount,
    isLiveSupabase: saved.isLiveSupabase,
  });
}
