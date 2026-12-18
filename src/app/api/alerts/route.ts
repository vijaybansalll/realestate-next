import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/auth";
import { sendSavedSearchAlertEmail } from "@/lib/email";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { fetchProperties } from "@/lib/supabase";
import {
  createListingAlert,
  listListingAlerts,
  listingAlertCreateSchema,
  markListingAlertDispatched,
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
        error:
          "Too many alert subscription requests. Please wait a few minutes.",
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

  const [saved, propsRes] = await Promise.all([
    createListingAlert(parsed.data),
    fetchProperties(),
  ]);
  const matchingProperties = propsRes.data.filter((prop) =>
    matchesListingAlert(prop, saved.data)
  );

  let emailSent = false;
  try {
    const emailRes = await sendSavedSearchAlertEmail({
      recipientEmail: saved.data.email,
      searchName: saved.data.name,
      location: saved.data.location,
      frequency: saved.data.frequency,
      mode: "confirmation",
      matches: matchingProperties.map((prop) => ({
        id: prop.id,
        title: prop.title,
        location: prop.location,
        formattedPrice: prop.formattedPrice,
        purpose: prop.purpose,
      })),
    });
    emailSent = emailRes.sent;
    if (emailRes.sent) {
      await markListingAlertDispatched(saved.data.id);
    }
  } catch (err) {
    console.warn(
      "Alert confirmation email failed (subscription still saved):",
      err
    );
  }

  return NextResponse.json({
    success: true,
    alert: saved.data,
    matchingCount: matchingProperties.length,
    emailSent,
    isLiveSupabase: saved.isLiveSupabase,
  });
}
