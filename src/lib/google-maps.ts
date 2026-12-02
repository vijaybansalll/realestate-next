import {
  hasValidCoordinates,
  reverseGeocodeNominatim,
  searchAddressNominatim,
  type GeocodeResult,
} from "@/lib/geo";

export function getGoogleMapsApiKey(): string {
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
    return Promise.reject(new Error("Google Maps can only load in the browser"));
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

export async function searchAddressWithGoogle(
  query: string
): Promise<GeocodeResult[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  if (typeof window !== "undefined" && window.google?.maps?.Geocoder) {
    try {
      const geocoder = new window.google.maps.Geocoder();
      const response = await geocoder.geocode({ address: trimmed });
      const mapped = (response.results || [])
        .map((item) => ({
          displayName: item.formatted_address || trimmed,
          lat: item.geometry.location.lat(),
          lng: item.geometry.location.lng(),
        }))
        .filter((item) => hasValidCoordinates(item.lat, item.lng));

      if (mapped.length > 0) {
        return mapped.slice(0, 5);
      }
    } catch {
      // Fall back to OpenStreetMap Nominatim if Google Geocoder API isn't enabled on the key
    }
  }

  return searchAddressNominatim(trimmed);
}

export async function reverseGeocodeWithGoogle(
  lat: number,
  lng: number
): Promise<string | null> {
  if (!hasValidCoordinates(lat, lng)) return null;

  if (typeof window !== "undefined" && window.google?.maps?.Geocoder) {
    try {
      const geocoder = new window.google.maps.Geocoder();
      const response = await geocoder.geocode({ location: { lat, lng } });
      const first = response.results?.[0];
      if (first?.formatted_address) {
        return first.formatted_address;
      }
    } catch {
      // Fall back cleanly
    }
  }

  return reverseGeocodeNominatim(lat, lng);
}

export const GOOGLE_PIN_SVG_DATA_URL =
  "data:image/svg+xml;charset=UTF-8," +
  encodeURIComponent(
    `<svg width="34" height="42" viewBox="0 0 34 42" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M17 1C8.71573 1 2 7.71573 2 16C2 26.5 17 40.5 17 40.5C17 40.5 32 26.5 32 16C32 7.71573 25.2843 1 17 1Z" fill="#F59E0B" stroke="#171717" stroke-width="2"/><circle cx="17" cy="16" r="5.5" fill="#171717"/><circle cx="17" cy="16" r="2.2" fill="#FBBF24"/></svg>`
  );

export const GOOGLE_MAPS_DARK_STYLE: google.maps.MapTypeStyle[] = [
  { elementType: "geometry", stylers: [{ color: "#141414" }] },
  { elementType: "labels.icon", stylers: [{ visibility: "off" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#8c8c8c" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#141414" }] },
  {
    featureType: "administrative",
    elementType: "geometry",
    stylers: [{ color: "#2e2e2e" }],
  },
  {
    featureType: "administrative.country",
    elementType: "labels.text.fill",
    stylers: [{ color: "#b5b5b5" }],
  },
  {
    featureType: "administrative.locality",
    elementType: "labels.text.fill",
    stylers: [{ color: "#d4d4d4" }],
  },
  {
    featureType: "poi",
    elementType: "labels.text.fill",
    stylers: [{ color: "#737373" }],
  },
  {
    featureType: "poi.park",
    elementType: "geometry",
    stylers: [{ color: "#1a201b" }],
  },
  {
    featureType: "road",
    elementType: "geometry.fill",
    stylers: [{ color: "#242424" }],
  },
  {
    featureType: "road",
    elementType: "labels.text.fill",
    stylers: [{ color: "#8a8a8a" }],
  },
  {
    featureType: "road.highway",
    elementType: "geometry",
    stylers: [{ color: "#333333" }],
  },
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#0b1116" }],
  },
  {
    featureType: "water",
    elementType: "labels.text.fill",
    stylers: [{ color: "#4b5563" }],
  },
];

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
