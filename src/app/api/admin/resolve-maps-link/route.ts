import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/auth";
import {
  isShortGoogleMapsUrl,
  parseGoogleMapsCoordinates,
} from "@/lib/google-maps";

export async function POST(request: Request) {
  const session = await verifyAdminRequest(request);
  if (!session) {
    return NextResponse.json(
      { success: false, error: "Unauthorized" },
      { status: 401 }
    );
  }

  let body: { url?: string };
  try {
    body = (await request.json()) as { url?: string };
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const input = (body?.url || "").trim();
  if (!input) {
    return NextResponse.json(
      {
        success: false,
        error: "Please paste a Google Maps link or coordinates.",
      },
      { status: 400 }
    );
  }

  const direct = parseGoogleMapsCoordinates(input);
  if (direct) {
    return NextResponse.json({
      success: true,
      ...direct,
      resolvedUrl: input,
    });
  }

  if (!isShortGoogleMapsUrl(input)) {
    return NextResponse.json(
      {
        success: false,
        error:
          "Could not read coordinates from this text. Paste a Google Maps share link (maps.app.goo.gl), full Google Maps URL, or coordinates like 34.0901, -118.4065.",
      },
      { status: 422 }
    );
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(input, {
      method: "GET",
      redirect: "follow",
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; RealEstateNextPortfolio/1.0)",
        Accept: "text/html,application/xhtml+xml",
      },
      signal: controller.signal,
    });

    const fromFinalUrl = parseGoogleMapsCoordinates(res.url);
    if (fromFinalUrl) {
      return NextResponse.json({
        success: true,
        ...fromFinalUrl,
        resolvedUrl: res.url,
      });
    }

    const html = (await res.text()).slice(0, 65536);
    const fromHtml = parseGoogleMapsCoordinates(html);
    if (fromHtml) {
      return NextResponse.json({
        success: true,
        ...fromHtml,
        resolvedUrl: res.url,
      });
    }

    return NextResponse.json(
      {
        success: false,
        error:
          "The Google Maps link opened without an exact pin location. Right-click the pin in Google Maps and copy the coordinates or full page link.",
      },
      { status: 422 }
    );
  } catch {
    return NextResponse.json(
      {
        success: false,
        error:
          "Could not expand that short Google Maps link right now. Try copying the full URL from your browser address bar or right-clicking the pin to copy coordinates.",
      },
      { status: 502 }
    );
  } finally {
    clearTimeout(timeoutId);
  }
}
