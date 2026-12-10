"use client";

import { useEffect, useRef, useState } from "react";
import { Hand, Lock, Minus, Plus } from "lucide-react";
import type * as LeafletNamespace from "leaflet";
import "leaflet/dist/leaflet.css";
import { cn } from "@/lib/utils";
import type { Coordinates } from "@/lib/geo";

export type LeafletModule = typeof LeafletNamespace;
export type LeafletMapInstance = LeafletNamespace.Map;

export interface LeafletMapProps {
  center: Coordinates;
  zoom?: number;
  minZoom?: number;
  maxZoom?: number;
  scrollWheelZoom?: boolean;
  allowLayerToggle?: boolean;
  className?: string;
  onMapReady?: (ctx: {
    L: LeafletModule;
    map: LeafletMapInstance;
  }) => void | (() => void);
  children?: React.ReactNode;
}

const OSM_TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>';
const SATELLITE_TILE_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
const SATELLITE_ATTRIBUTION =
  "Imagery &copy; Esri, Maxar, Earthstar Geographics";

export function escapeHtml(str: string): string {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

/**
 * Creates a crisp architectural pin icon for single-property & admin picker maps.
 */
export function createPinMarkerIcon(
  L: LeafletModule,
  options: { pulsing?: boolean; label?: string } = {}
) {
  const { pulsing = false, label } = options;
  const safeLabel = label ? escapeHtml(label) : "";

  return L.divIcon({
    className: "property-marker-wrapper",
    iconSize: [36, 44],
    iconAnchor: [18, 40],
    popupAnchor: [0, -38],
    html: `
      <div style="position:relative;width:36px;height:44px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;">
        ${
          pulsing
            ? `<span style="position:absolute;bottom:2px;width:28px;height:28px;border-radius:9999px;background:rgba(181,154,112,0.35);animation:ping 1.8s cubic-bezier(0,0,0.2,1) infinite;"></span>`
            : ""
        }
        ${
          safeLabel
            ? `<span style="position:absolute;bottom:44px;white-space:nowrap;padding:2px 8px;border-radius:4px;background:var(--card);color:var(--card-foreground);border:1px solid var(--border);font-size:11px;font-weight:600;box-shadow:0 6px 16px rgba(0,0,0,0.28);">${safeLabel}</span>`
            : ""
        }
        <svg width="34" height="42" viewBox="0 0 34 42" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 6px 12px rgba(0,0,0,0.4));">
          <path d="M17 1C8.71573 1 2 7.71573 2 16C2 26.5 17 40.5 17 40.5C17 40.5 32 26.5 32 16C32 7.71573 25.2843 1 17 1Z" fill="#8A704B" stroke="#242321" stroke-width="2"/>
          <circle cx="17" cy="16" r="5.5" fill="#242321"/>
          <circle cx="17" cy="16" r="2.2" fill="#FBFAF7"/>
        </svg>
      </div>
    `,
  });
}

/**
 * Creates a compact price-pill marker for multi-property map exploration.
 */
export function createPricePillMarkerIcon(
  L: LeafletModule,
  options: { priceLabel: string; active?: boolean }
) {
  const { priceLabel, active = false } = options;
  const safePrice = escapeHtml(priceLabel);
  const bg = active ? "var(--primary)" : "var(--card)";
  const fg = active ? "var(--primary-foreground)" : "var(--card-foreground)";
  const border = active ? "var(--accent)" : "var(--border)";
  const scale = active ? "scale(1.12)" : "scale(1)";

  return L.divIcon({
    className: "property-marker-wrapper",
    iconSize: [86, 36],
    iconAnchor: [43, 34],
    popupAnchor: [0, -34],
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;transform:${scale};transform-origin:bottom center;transition:transform 0.18s ease;">
        <div style="padding:4px 9px;border-radius:9999px;background:${bg};color:${fg};border:1.5px solid ${border};font-size:11px;font-weight:700;letter-spacing:-0.01em;white-space:nowrap;box-shadow:0 6px 16px rgba(0,0,0,0.32);">
          ${safePrice}
        </div>
        <div style="width:8px;height:8px;margin-top:-4px;transform:rotate(45deg);background:${bg};border-right:1.5px solid ${border};border-bottom:1.5px solid ${border};"></div>
      </div>
    `,
  });
}

export function LeafletMap({
  center,
  zoom = 4,
  minZoom = 2,
  maxZoom = 19,
  scrollWheelZoom = false,
  allowLayerToggle = false,
  className,
  onMapReady,
  children,
}: LeafletMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMapInstance | null>(null);
  const tileLayerRef = useRef<LeafletNamespace.TileLayer | null>(null);
  const onMapReadyRef = useRef(onMapReady);

  useEffect(() => {
    onMapReadyRef.current = onMapReady;
  }, [onMapReady]);

  const [isReady, setIsReady] = useState(false);
  const [mapStyle, setMapStyle] = useState<"street" | "satellite">("street");
  const [touchPanUnlocked, setTouchPanUnlocked] = useState(false);
  const touchPanUnlockedRef = useRef(false);

  useEffect(() => {
    touchPanUnlockedRef.current = touchPanUnlocked;
    const container = containerRef.current;
    const map = mapRef.current;
    if (!container || !map || scrollWheelZoom) return;
    if (touchPanUnlocked) {
      container.classList.remove("leaflet-touch-cooperative");
      map.dragging.enable();
    } else {
      container.classList.add("leaflet-touch-cooperative");
    }
  }, [touchPanUnlocked, scrollWheelZoom]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let userCleanup: void | (() => void);
    let resizeObserver: ResizeObserver | null = null;
    let removeTouchHandlers: (() => void) | null = null;

    async function init() {
      const leafletModule = await import("leaflet");
      const L = (leafletModule.default ?? leafletModule) as LeafletModule;
      if (cancelled || !containerRef.current) return;

      const el = containerRef.current;
      const map = L.map(el, {
        center: [center.lat, center.lng],
        zoom,
        minZoom,
        maxZoom,
        zoomControl: false,
        scrollWheelZoom,
      });

      const baseLayer = L.tileLayer(OSM_TILE_URL, {
        attribution: TILE_ATTRIBUTION,
        maxZoom,
        subdomains: "abcd",
      }).addTo(map);
      tileLayerRef.current = baseLayer;

      if (!scrollWheelZoom) {
        if (!touchPanUnlockedRef.current) {
          el.classList.add("leaflet-touch-cooperative");
        }

        const handlePointerDown = (e: PointerEvent) => {
          if (e.pointerType === "mouse") {
            el.classList.remove("leaflet-touch-cooperative");
            map.dragging.enable();
          } else if (
            e.pointerType === "touch" &&
            !touchPanUnlockedRef.current
          ) {
            map.dragging.disable();
            el.classList.add("leaflet-touch-cooperative");
          }
        };

        const handleTouchStart = (e: TouchEvent) => {
          if (touchPanUnlockedRef.current) {
            el.classList.remove("leaflet-touch-cooperative");
            map.dragging.enable();
            return;
          }
          if (e.touches.length >= 2) {
            el.classList.remove("leaflet-touch-cooperative");
            map.dragging.enable();
          } else {
            map.dragging.disable();
            el.classList.add("leaflet-touch-cooperative");
          }
        };

        const handleTouchEnd = (e: TouchEvent) => {
          if (!touchPanUnlockedRef.current && e.touches.length === 0) {
            map.dragging.disable();
            el.classList.add("leaflet-touch-cooperative");
          }
        };

        el.addEventListener("pointerdown", handlePointerDown, {
          capture: true,
          passive: true,
        });
        el.addEventListener("touchstart", handleTouchStart, {
          capture: true,
          passive: true,
        });
        el.addEventListener("touchend", handleTouchEnd, {
          capture: true,
          passive: true,
        });
        el.addEventListener("touchcancel", handleTouchEnd, {
          capture: true,
          passive: true,
        });

        removeTouchHandlers = () => {
          el.removeEventListener("pointerdown", handlePointerDown, {
            capture: true,
          });
          el.removeEventListener("touchstart", handleTouchStart, {
            capture: true,
          });
          el.removeEventListener("touchend", handleTouchEnd, {
            capture: true,
          });
          el.removeEventListener("touchcancel", handleTouchEnd, {
            capture: true,
          });
        };
      }

      mapRef.current = map;
      setIsReady(true);

      resizeObserver = new ResizeObserver(() => {
        map.invalidateSize({ animate: false });
      });
      resizeObserver.observe(el);

      if (onMapReadyRef.current) {
        userCleanup = onMapReadyRef.current({ L, map });
      }
    }

    init();

    return () => {
      cancelled = true;
      removeTouchHandlers?.();
      if (typeof userCleanup === "function") {
        userCleanup();
      }
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      tileLayerRef.current = null;
      setIsReady(false);
    };
    // Initialize map once; external callbacks update layers/markers cleanly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleZoomIn = () => {
    mapRef.current?.zoomIn();
  };

  const handleZoomOut = () => {
    mapRef.current?.zoomOut();
  };

  const handleSwitchLayer = (nextStyle: "street" | "satellite") => {
    setMapStyle(nextStyle);
    const layer = tileLayerRef.current;
    if (!layer) return;
    if (nextStyle === "satellite") {
      layer.setUrl(SATELLITE_TILE_URL);
      layer.options.attribution = SATELLITE_ATTRIBUTION;
    } else {
      layer.setUrl(OSM_TILE_URL);
      layer.options.attribution = TILE_ATTRIBUTION;
    }
  };

  return (
    <div
      data-lenis-prevent={scrollWheelZoom || touchPanUnlocked ? "" : undefined}
      className={cn(
        "relative isolate z-0 w-full overflow-hidden rounded-[2px] border border-border bg-secondary",
        className
      )}
    >
      <div
        ref={containerRef}
        data-map-style={mapStyle}
        className="h-full min-h-[260px] w-full"
        aria-label="Interactive property map"
      />

      {/* Street / Satellite Switcher */}
      {isReady && allowLayerToggle && (
        <div className="pointer-events-auto absolute top-3 right-3 z-[400] flex overflow-hidden rounded-[4px] border border-border bg-popover/95 shadow-md backdrop-blur-md">
          <button
            type="button"
            onClick={() => handleSwitchLayer("street")}
            className={cn(
              "cursor-pointer px-2.5 py-1 text-[11px] font-medium transition-colors",
              mapStyle === "street"
                ? "bg-primary text-primary-foreground"
                : "text-popover-foreground hover:bg-secondary"
            )}
          >
            Street
          </button>
          <button
            type="button"
            onClick={() => handleSwitchLayer("satellite")}
            className={cn(
              "cursor-pointer border-l border-border px-2.5 py-1 text-[11px] font-medium transition-colors",
              mapStyle === "satellite"
                ? "bg-primary text-primary-foreground"
                : "text-popover-foreground hover:bg-secondary"
            )}
          >
            Satellite
          </button>
        </div>
      )}

      {/* Mobile Touch Pan Toggle (lets 1-finger swipe scroll the page cleanly by default) */}
      {isReady && !scrollWheelZoom && (
        <button
          type="button"
          onClick={() => setTouchPanUnlocked((prev) => !prev)}
          aria-pressed={touchPanUnlocked}
          className={cn(
            "pointer-events-auto absolute right-3 z-[400] flex cursor-pointer items-center gap-1.5 rounded-[4px] border px-2.5 py-1.5 text-[11px] font-medium shadow-md backdrop-blur-md transition-colors md:hidden",
            allowLayerToggle ? "top-12" : "top-3",
            touchPanUnlocked
              ? "border-accent bg-primary text-primary-foreground"
              : "border-border bg-popover/95 text-popover-foreground hover:bg-secondary"
          )}
        >
          {touchPanUnlocked ? (
            <>
              <Lock className="size-3.5 text-accent" />
              <span>Scroll Page</span>
            </>
          ) : (
            <>
              <Hand className="size-3.5 text-accent" />
              <span>Pan Map</span>
            </>
          )}
        </button>
      )}

      {/* Custom Theme-Matched Zoom Controls */}
      {isReady && (
        <div
          className={cn(
            "pointer-events-auto absolute right-3 z-[400] flex flex-col overflow-hidden rounded-[4px] border border-border bg-popover/95 shadow-md backdrop-blur-md sm:top-auto sm:bottom-7",
            allowLayerToggle && !scrollWheelZoom ? "top-22" : "top-14"
          )}
        >
          <button
            type="button"
            onClick={handleZoomIn}
            aria-label="Zoom in"
            title="Zoom in"
            className="flex size-8 cursor-pointer items-center justify-center border-b border-border text-foreground transition-colors hover:bg-secondary"
          >
            <Plus className="size-4" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            aria-label="Zoom out"
            title="Zoom out"
            className="flex size-8 cursor-pointer items-center justify-center text-foreground transition-colors hover:bg-secondary"
          >
            <Minus className="size-4" />
          </button>
        </div>
      )}

      {children}
    </div>
  );
}

export default LeafletMap;
