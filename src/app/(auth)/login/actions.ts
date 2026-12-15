"use server";

import { cookies, headers } from "next/headers";
import {
  ADMIN_SESSION_COOKIE,
  DEFAULT_SESSION_TTL_SECONDS,
  createAdminSessionToken,
  verifyAdminCredentials,
  verifyAdminSessionToken,
} from "@/lib/auth";

export interface LoginResult {
  success: boolean;
  error?: string;
}

export async function loginAction(credentials: {
  userId: string;
  userPassword: string;
}): Promise<LoginResult> {
  const inputUserId = (credentials.userId || "").trim();
  const inputUserPassword = (credentials.userPassword || "").trim();

  const isValid = await verifyAdminCredentials(inputUserId, inputUserPassword);

  if (isValid) {
    const token = await createAdminSessionToken(
      inputUserId,
      DEFAULT_SESSION_TTL_SECONDS
    );
    const hdrs = await headers();
    const forwardedProto = hdrs.get("x-forwarded-proto") || "";
    const originOrReferer = hdrs.get("origin") || hdrs.get("referer") || "";
    const isHttps =
      forwardedProto.split(",")[0]?.trim() === "https" ||
      originOrReferer.startsWith("https://");

    const cookieStore = await cookies();
    cookieStore.set(ADMIN_SESSION_COOKIE, token, {
      httpOnly: true,
      secure: isHttps,
      sameSite: "lax",
      path: "/",
      maxAge: DEFAULT_SESSION_TTL_SECONDS,
    });

    return { success: true };
  }

  return {
    success: false,
    error: "Invalid User ID or Password. Please try again.",
  };
}

export async function logoutAction(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_SESSION_COOKIE);
}

export async function checkAuthStatus(): Promise<boolean> {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  const session = await verifyAdminSessionToken(sessionToken);
  return session !== null;
}
