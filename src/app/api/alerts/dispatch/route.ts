import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/auth";
import { dispatchSavedSearchAlerts } from "@/lib/alerts-store";

async function isAuthorizedDispatchRequest(request: Request): Promise<boolean> {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = request.headers.get("authorization") || "";
  if (cronSecret && authHeader === `Bearer ${cronSecret}`) {
    return true;
  }

  const session = await verifyAdminRequest(request);
  return Boolean(session);
}

async function handleDispatch(request: Request) {
  if (!(await isAuthorizedDispatchRequest(request))) {
    return NextResponse.json(
      { success: false, error: "Unauthorized" },
      { status: 401 }
    );
  }

  const url = new URL(request.url);
  let forceAll = url.searchParams.get("force") === "true";

  if (request.method === "POST") {
    try {
      const body = (await request.json()) as { forceAll?: boolean };
      if (typeof body?.forceAll === "boolean") {
        forceAll = body.forceAll;
      }
    } catch {
      // Optional empty body
    }
  }

  const summary = await dispatchSavedSearchAlerts({ forceAll });
  return NextResponse.json({
    success: true,
    ...summary,
  });
}

export async function GET(request: Request) {
  return handleDispatch(request);
}

export async function POST(request: Request) {
  return handleDispatch(request);
}
