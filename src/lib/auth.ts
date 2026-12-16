export const ADMIN_SESSION_COOKIE = "admin_session";
export const DEFAULT_SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

interface SessionPayload {
  sub: string;
  iat: number;
  exp: number;
  jti: string;
}

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function fromBase64Url(str: string): Uint8Array | null {
  try {
    const padded =
      str.replace(/-/g, "+").replace(/_/g, "/") +
      "=".repeat((4 - (str.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function getHmacKey(usage: KeyUsage[]): Promise<CryptoKey> {
  const configuredSecret = (
    process.env.AUTH_SECRET ||
    process.env.SESSION_SECRET ||
    ""
  ).trim();

  let rawKeyBytes: Uint8Array;
  if (configuredSecret.length >= 16) {
    rawKeyBytes = textEncoder.encode(configuredSecret);
  } else {
    const uid = (process.env.USERID || "admin").trim();
    const pwd = (process.env.USERPASSWORD || "password123").trim();
    const derived = await globalThis.crypto.subtle.digest(
      "SHA-256",
      textEncoder.encode(`${uid}:${pwd}:villa-lumina-session-v1`)
    );
    rawKeyBytes = new Uint8Array(derived);
  }

  return globalThis.crypto.subtle.importKey(
    "raw",
    rawKeyBytes.buffer as ArrayBuffer,
    { name: "HMAC", hash: "SHA-256" },
    false,
    usage
  );
}

export async function constantTimeEqual(
  a: string,
  b: string
): Promise<boolean> {
  const [hashA, hashB] = await Promise.all([
    globalThis.crypto.subtle.digest("SHA-256", textEncoder.encode(a)),
    globalThis.crypto.subtle.digest("SHA-256", textEncoder.encode(b)),
  ]);
  const viewA = new Uint8Array(hashA);
  const viewB = new Uint8Array(hashB);
  let diff = a.length ^ b.length;
  for (let i = 0; i < viewA.length; i++) {
    diff |= viewA[i] ^ viewB[i];
  }
  return diff === 0;
}

export async function verifyAdminCredentials(
  userId: string,
  userPassword: string
): Promise<boolean> {
  const envUserId = (process.env.USERID || "admin").trim();
  const envUserPassword = (process.env.USERPASSWORD || "password123").trim();
  const inputUserId = (userId || "").trim();
  const inputUserPassword = (userPassword || "").trim();

  const [idOk, pwdOk] = await Promise.all([
    constantTimeEqual(inputUserId, envUserId),
    constantTimeEqual(inputUserPassword, envUserPassword),
  ]);

  return idOk && pwdOk;
}

export async function createAdminSessionToken(
  userId: string,
  ttlSeconds: number = DEFAULT_SESSION_TTL_SECONDS
): Promise<string> {
  const now = Date.now();
  const payload: SessionPayload = {
    sub: userId,
    iat: now,
    exp: now + ttlSeconds * 1000,
    jti: globalThis.crypto.randomUUID(),
  };

  const payloadEncoded = toBase64Url(
    textEncoder.encode(JSON.stringify(payload))
  );
  const key = await getHmacKey(["sign"]);
  const signature = await globalThis.crypto.subtle.sign(
    "HMAC",
    key,
    textEncoder.encode(payloadEncoded)
  );
  const sigEncoded = toBase64Url(new Uint8Array(signature));

  return `${payloadEncoded}.${sigEncoded}`;
}

export async function verifyAdminSessionToken(
  token?: string | null
): Promise<SessionPayload | null> {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [payloadEncoded, sigEncoded] = parts;
  if (!payloadEncoded || !sigEncoded) return null;

  const sigBytes = fromBase64Url(sigEncoded);
  if (!sigBytes) return null;

  try {
    const key = await getHmacKey(["verify"]);
    const isValid = await globalThis.crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes.buffer as ArrayBuffer,
      textEncoder.encode(payloadEncoded)
    );
    if (!isValid) return null;

    const payloadBytes = fromBase64Url(payloadEncoded);
    if (!payloadBytes) return null;

    const parsed = JSON.parse(
      textDecoder.decode(payloadBytes)
    ) as Partial<SessionPayload>;

    if (
      typeof parsed.sub !== "string" ||
      !parsed.sub ||
      typeof parsed.exp !== "number" ||
      parsed.exp <= Date.now()
    ) {
      return null;
    }

    return parsed as SessionPayload;
  } catch {
    return null;
  }
}

export function extractCookieValue(
  cookieHeader: string | null,
  name: string
): string | null {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const idx = pair.indexOf("=");
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(pair.slice(idx + 1).trim());
    }
  }
  return null;
}

export async function verifyAdminRequest(
  request: Request
): Promise<SessionPayload | null> {
  const token = extractCookieValue(
    request.headers.get("cookie"),
    ADMIN_SESSION_COOKIE
  );
  return verifyAdminSessionToken(token);
}

export async function createVisitorInquiryCancelToken(
  inquiryId: string,
  email: string
): Promise<string> {
  const normalized = `${inquiryId.trim()}:${email.trim().toLowerCase()}:cancel-v1`;
  const key = await getHmacKey(["sign"]);
  const signature = await globalThis.crypto.subtle.sign(
    "HMAC",
    key,
    textEncoder.encode(normalized)
  );
  return toBase64Url(new Uint8Array(signature));
}

export async function verifyVisitorInquiryCancelToken(
  token: string | null | undefined,
  inquiryId: string,
  email: string
): Promise<boolean> {
  if (!token || typeof token !== "string") return false;
  const sigBytes = fromBase64Url(token);
  if (!sigBytes) return false;
  try {
    const normalized = `${inquiryId.trim()}:${email.trim().toLowerCase()}:cancel-v1`;
    const key = await getHmacKey(["verify"]);
    return await globalThis.crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes.buffer as ArrayBuffer,
      textEncoder.encode(normalized)
    );
  } catch {
    return false;
  }
}
