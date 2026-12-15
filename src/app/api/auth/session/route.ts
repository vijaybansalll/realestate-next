import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/auth";

export async function GET(request: Request) {
  let sessionToken: string | undefined;

  const cookieHeader = request.headers.get("cookie");
  if (cookieHeader) {
    for (const part of cookieHeader.split(";")) {
      const idx = part.indexOf("=");
      if (idx === -1) continue;
      const name = part.slice(0, idx).trim();
      if (name === ADMIN_SESSION_COOKIE) {
        sessionToken = decodeURIComponent(part.slice(idx + 1).trim());
        break;
      }
    }
  }

  if (!sessionToken) {
    try {
      const cookieStore = await cookies();
      sessionToken = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
    } catch {
      // Request-store cookies unavailable in isolated unit call without cookie header
    }
  }

  const session = await verifyAdminSessionToken(sessionToken);

  return NextResponse.json(
    { authenticated: session !== null },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    }
  );
}
