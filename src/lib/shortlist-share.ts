export interface SharedShortlistPayload {
  title: string;
  ids: string[];
  createdAt?: string;
}

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function fromBase64Url(token: string): string | null {
  try {
    const padded =
      token.replace(/-/g, "+").replace(/_/g, "/") +
      "===".slice((token.length + 3) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

/**
 * Shared links contain strictly public property identifiers and group title.
 * Private visitor notes are intentionally excluded from URLs.
 */
export function encodeSharedShortlistToken(
  payload: SharedShortlistPayload
): string {
  const cleanPayload: SharedShortlistPayload = {
    title: payload.title.trim().slice(0, 80) || "Shared Shortlist",
    ids: Array.from(new Set(payload.ids.filter(Boolean))).slice(0, 24),
    createdAt: payload.createdAt || new Date().toISOString().slice(0, 10),
  };
  return toBase64Url(JSON.stringify(cleanPayload));
}

export function decodeSharedShortlistToken(
  token: string | null | undefined
): SharedShortlistPayload | null {
  if (!token || token.length > 4000) return null;
  const decoded = fromBase64Url(token);
  if (!decoded) return null;
  try {
    const parsed = JSON.parse(decoded) as Partial<SharedShortlistPayload>;
    if (!parsed || !Array.isArray(parsed.ids)) return null;
    const ids = parsed.ids.filter(
      (id): id is string => typeof id === "string" && id.trim().length > 0
    );
    if (ids.length === 0) return null;
    return {
      title:
        typeof parsed.title === "string" && parsed.title.trim()
          ? parsed.title.trim().slice(0, 80)
          : "Shared Property Shortlist",
      ids,
      createdAt:
        typeof parsed.createdAt === "string" ? parsed.createdAt : undefined,
    };
  } catch {
    return null;
  }
}
