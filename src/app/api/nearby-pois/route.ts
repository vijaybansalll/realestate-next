import { NextResponse } from "next/server";
import { hasValidCoordinates } from "@/lib/geo";
import { fetchLiveNearbyPoisServer } from "@/lib/poi-server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function GET(request: Request) {
  const ip = getClientIp(request);
  const rateCheck = checkRateLimit(`nearby-pois:ip:${ip}`, {
    maxRequests: 60,
    windowMs: 5 * 60 * 1000,
  });

  if (!rateCheck.allowed) {
    return NextResponse.json(
      {
        success: false,
        error: "Too many location lookups. Please pause briefly.",
      },
      { status: 429 }
    );
  }

  const url = new URL(request.url);
  const lat = Number(url.searchParams.get("lat"));
  const lng = Number(url.searchParams.get("lng"));
  const limitParam = Number(url.searchParams.get("limit") || "6");
  const limit = Number.isFinite(limitParam)
    ? Math.max(1, Math.min(12, Math.floor(limitParam)))
    : 6;

  if (!hasValidCoordinates(lat, lng)) {
    return NextResponse.json(
      {
        success: false,
        error: "Valid lat and lng query parameters are required.",
      },
      { status: 400 }
    );
  }

  const pois = await fetchLiveNearbyPoisServer(lat, lng, {
    signal: request.signal,
    limit,
  });

  return NextResponse.json({
    success: true,
    pois,
  });
}
