import { hasValidCoordinates } from "@/lib/geo";

function getGoogleMapsApiKey(): string {
  const key = (process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "").trim();
  if (
    !key ||
    key.includes("your-google-maps") ||
    key.includes("YOUR_API_KEY")
  ) {
    return "";
  }
  return key;
}

export function isGoogleMapsConfigured(): boolean {
  return Boolean(getGoogleMapsApiKey());
}

export function buildGoogleMapsEmbedUrl(
  lat: number,
  lng: number,
  zoom = 15
): string {
  return `https://maps.google.com/maps?q=${lat},${lng}&z=${zoom}&output=embed`;
}

let googleMapsLoadPromise: Promise<typeof google.maps> | null = null;

export function loadGoogleMapsApi(): Promise<typeof google.maps> {
  if (typeof window === "undefined") {
    return Promise.reject(
      new Error("Google Maps can only load in the browser")
    );
  }

  if (window.google?.maps) {
    return Promise.resolve(window.google.maps);
  }

  const apiKey = getGoogleMapsApiKey();
  if (!apiKey) {
    return Promise.reject(new Error("Missing NEXT_PUBLIC_GOOGLE_MAPS_API_KEY"));
  }

  if (googleMapsLoadPromise) {
    return googleMapsLoadPromise;
  }

  googleMapsLoadPromise = new Promise((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[data-google-maps-loader="true"]'
    );

    if (existingScript) {
      existingScript.addEventListener("load", () => {
        if (window.google?.maps) {
          resolve(window.google.maps);
        } else {
          reject(new Error("Google Maps failed to initialize"));
        }
      });
      existingScript.addEventListener("error", () => {
        googleMapsLoadPromise = null;
        reject(new Error("Failed to load Google Maps script"));
      });
      return;
    }

    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      apiKey
    )}&libraries=places&v=weekly`;
    script.async = true;
    script.defer = true;
    script.dataset.googleMapsLoader = "true";

    script.onload = () => {
      if (window.google?.maps) {
        resolve(window.google.maps);
      } else {
        googleMapsLoadPromise = null;
        reject(new Error("Google Maps loaded without google.maps namespace"));
      }
    };

    script.onerror = () => {
      googleMapsLoadPromise = null;
      reject(new Error("Failed to load Google Maps JavaScript API"));
    };

    document.head.appendChild(script);
  });

  return googleMapsLoadPromise;
}

export const GOOGLE_PIN_SVG_DATA_URL =
  "data:image/svg+xml;charset=UTF-8," +
  encodeURIComponent(
    `<svg width="34" height="42" viewBox="0 0 34 42" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M17 1C8.71573 1 2 7.71573 2 16C2 26.5 17 40.5 17 40.5C17 40.5 32 26.5 32 16C32 7.71573 25.2843 1 17 1Z" fill="#F59E0B" stroke="#171717" stroke-width="2"/><circle cx="17" cy="16" r="5.5" fill="#171717"/><circle cx="17" cy="16" r="2.2" fill="#FBBF24"/></svg>`
  );

export const GOOGLE_MAPS_LIGHT_STYLE: google.maps.MapTypeStyle[] = [
  { elementType: "geometry", stylers: [{ color: "#f5f5f4" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#525252" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#ffffff" }] },
  {
    featureType: "poi.park",
    elementType: "geometry",
    stylers: [{ color: "#e7efe8" }],
  },
  {
    featureType: "road",
    elementType: "geometry",
    stylers: [{ color: "#ffffff" }],
  },
  {
    featureType: "road.arterial",
    elementType: "labels.text.fill",
    stylers: [{ color: "#737373" }],
  },
  {
    featureType: "road.highway",
    elementType: "geometry",
    stylers: [{ color: "#e5e5e5" }],
  },
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#dbeafe" }],
  },
];

export const GOOGLE_MAPS_DARK_STYLE: google.maps.MapTypeStyle[] = [
  { elementType: "geometry", stylers: [{ color: "#1c1a17" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#a59f96" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#131210" }] },
  {
    featureType: "poi.park",
    elementType: "geometry",
    stylers: [{ color: "#1f2b22" }],
  },
  {
    featureType: "road",
    elementType: "geometry",
    stylers: [{ color: "#2b2823" }],
  },
  {
    featureType: "road.highway",
    elementType: "geometry",
    stylers: [{ color: "#3a352e" }],
  },
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#16212e" }],
  },
];

const SHORT_GOOGLE_MAPS_HOSTS = new Set(["maps.app.goo.gl", "goo.gl", "g.co"]);

export function isShortGoogleMapsUrl(input: string): boolean {
  try {
    const parsed = new URL(input.trim());
    return (
      (parsed.protocol === "https:" || parsed.protocol === "http:") &&
      SHORT_GOOGLE_MAPS_HOSTS.has(parsed.hostname.toLowerCase())
    );
  } catch {
    return false;
  }
}

export function buildGoogleMapsLaunchUrl(
  coords?: { lat?: number; lng?: number },
  locationText?: string
): string {
  if (coords && hasValidCoordinates(coords.lat, coords.lng)) {
    return `https://www.google.com/maps/search/?api=1&query=${coords.lat},${coords.lng}`;
  }
  const trimmed = (locationText || "").trim();
  if (trimmed) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(trimmed)}`;
  }
  return "https://www.google.com/maps";
}

function extractPlaceLabelFromGoogleUrl(raw: string): string | undefined {
  const placeMatch = raw.match(/\/maps\/place\/([^/@?#]+)/i);
  if (!placeMatch?.[1]) return undefined;
  try {
    const decoded = decodeURIComponent(
      placeMatch[1].replace(/\+/g, " ")
    ).trim();
    if (
      !decoded ||
      /^-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?$/.test(decoded) ||
      /^\d+°\d+'/.test(decoded)
    ) {
      return undefined;
    }
    return decoded;
  } catch {
    return undefined;
  }
}

export interface ParsedGoogleMapsPin {
  lat: number;
  lng: number;
  label?: string;
}

/**
 * Extracts exact pinned coordinates (and optional place name) from Google Maps
 * URLs, copied pins, query parameters, formatted degrees, or plain lat/lng text.
 */
export function parseGoogleMapsCoordinates(
  input: string
): ParsedGoogleMapsPin | null {
  const raw = input.trim();
  if (!raw) return null;

  const label = extractPlaceLabelFromGoogleUrl(raw);
  const toValid = (
    latVal: number,
    lngVal: number
  ): ParsedGoogleMapsPin | null =>
    hasValidCoordinates(latVal, lngVal)
      ? {
          lat: Number(latVal.toFixed(6)),
          lng: Number(lngVal.toFixed(6)),
          label,
        }
      : null;

  // 1. Exact dropped/place pin coordinates (!3dLAT!4dLNG)
  const dataPinMatches = Array.from(
    raw.matchAll(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/g)
  );
  if (dataPinMatches.length > 0) {
    const last = dataPinMatches[dataPinMatches.length - 1];
    const parsed = toValid(Number(last[1]), Number(last[2]));
    if (parsed) return parsed;
  }

  // 2. Viewport center in URL (/@LAT,LNG)
  const atMatch = raw.match(/@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/);
  if (atMatch) {
    const parsed = toValid(Number(atMatch[1]), Number(atMatch[2]));
    if (parsed) return parsed;
  }

  // 3. Query / staticmap center parameters (?q=LAT,LNG / ll= / center=)
  const paramMatch = raw.match(
    /[?&](?:q|query|ll|center|sll)=(-?\d+(?:\.\d+)?)(?:,|%2C)\s*(-?\d+(?:\.\d+)?)/i
  );
  if (paramMatch) {
    const parsed = toValid(Number(paramMatch[1]), Number(paramMatch[2]));
    if (parsed) return parsed;
  }

  // 4. Compass format (e.g. 34.0901° N, 118.4065° W)
  const compassMatch = raw.match(
    /(\d+(?:\.\d+)?)°\s*([NS])\s*,\s*(\d+(?:\.\d+)?)°\s*([EW])/i
  );
  if (compassMatch) {
    const latSign = compassMatch[2].toUpperCase() === "S" ? -1 : 1;
    const lngSign = compassMatch[4].toUpperCase() === "W" ? -1 : 1;
    const parsed = toValid(
      latSign * Number(compassMatch[1]),
      lngSign * Number(compassMatch[3])
    );
    if (parsed) return parsed;
  }

  // 5. Plain "lat, lng" coordinates copied from Google Maps right-click
  const plainMatch = raw.match(
    /^\(?\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)?$/
  );
  if (plainMatch) {
    const parsed = toValid(Number(plainMatch[1]), Number(plainMatch[2]));
    if (parsed) return parsed;
  }

  return null;
}
