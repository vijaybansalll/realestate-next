import { describe, expect, it } from "bun:test";
import { NextRequest } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  createAdminSessionToken,
  verifyAdminCredentials,
  verifyAdminSessionToken,
} from "@/lib/auth";
import { proxy } from "@/proxy";

describe("Admin session security & login protection", () => {
  it("verifies valid credentials and rejects invalid ones", async () => {
    const valid = await verifyAdminCredentials("admin", "password123");
    const wrongPass = await verifyAdminCredentials("admin", "wrong");
    const wrongUser = await verifyAdminCredentials("hacker", "password123");

    expect(valid).toBe(true);
    expect(wrongPass).toBe(false);
    expect(wrongUser).toBe(false);
  });

  it("creates and verifies signed session tokens", async () => {
    const token = await createAdminSessionToken("admin");
    expect(token.includes(".")).toBe(true);
    expect(token).not.toBe("authenticated");

    const verified = await verifyAdminSessionToken(token);
    expect(verified).not.toBeNull();
    expect(verified?.sub).toBe("admin");
  });

  it("rejects the legacy fixed 'authenticated' cookie and tampered tokens", async () => {
    expect(await verifyAdminSessionToken("authenticated")).toBeNull();
    expect(await verifyAdminSessionToken("")).toBeNull();
    expect(await verifyAdminSessionToken("invalid.token")).toBeNull();

    const token = await createAdminSessionToken("admin");
    const [payload, sig] = token.split(".");
    const tamperedSig = `${payload}.${sig.slice(0, -2)}AA`;
    expect(await verifyAdminSessionToken(tamperedSig)).toBeNull();

    const fakePayload = Buffer.from(
      JSON.stringify({ sub: "other", exp: Date.now() + 60000 })
    ).toString("base64url");
    expect(await verifyAdminSessionToken(`${fakePayload}.${sig}`)).toBeNull();
  });

  it("rejects expired session tokens", async () => {
    const expired = await createAdminSessionToken("admin", -10);
    expect(await verifyAdminSessionToken(expired)).toBeNull();
  });

  it("redirects unauthenticated /admin requests to /login and blocks /api/admin", async () => {
    const reqUnauth = new NextRequest("http://localhost:3000/admin/properties");
    const resUnauth = await proxy(reqUnauth);
    expect(resUnauth.status).toBe(307);
    expect(resUnauth.headers.get("location")).toContain("/login");

    const reqForged = new NextRequest(
      "http://localhost:3000/admin/properties",
      {
        headers: { cookie: `${ADMIN_SESSION_COOKIE}=authenticated` },
      }
    );
    const resForged = await proxy(reqForged);
    expect(resForged.status).toBe(307);
    expect(resForged.headers.get("location")).toContain("/login");

    const reqApiUnauth = new NextRequest(
      "http://localhost:3000/api/admin/properties",
      { method: "POST" }
    );
    const resApiUnauth = await proxy(reqApiUnauth);
    expect(resApiUnauth.status).toBe(401);
  });

  it("allows /admin and /api/admin with a valid signed cookie and redirects /login", async () => {
    const token = await createAdminSessionToken("admin");

    const reqAdmin = new NextRequest("http://localhost:3000/admin/properties", {
      headers: { cookie: `${ADMIN_SESSION_COOKIE}=${token}` },
    });
    const resAdmin = await proxy(reqAdmin);
    expect(resAdmin.status).toBe(200);
    expect(resAdmin.headers.get("location")).toBeNull();

    const reqApi = new NextRequest(
      "http://localhost:3000/api/admin/properties",
      {
        method: "POST",
        headers: { cookie: `${ADMIN_SESSION_COOKIE}=${token}` },
      }
    );
    const resApi = await proxy(reqApi);
    expect(resApi.status).toBe(200);

    const reqLogin = new NextRequest("http://localhost:3000/login", {
      headers: { cookie: `${ADMIN_SESSION_COOKIE}=${token}` },
    });
    const resLogin = await proxy(reqLogin);
    expect(resLogin.status).toBe(307);
    expect(resLogin.headers.get("location")).toContain("/admin");
  });
});
