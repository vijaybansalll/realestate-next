"use client";

import { useEffect, useRef, useState } from "react";
import { Layers, Minus, Plus } from "lucide-react";
import type { Coordinates } from "@/lib/geo";
import {
  GOOGLE_MAPS_DARK_STYLE,
  GOOGLE_MAPS_LIGHT_STYLE,
  loadGoogleMapsApi,
} from "@/lib/google-maps";
import { useTheme } from "@/components/theme/theme-provider";
import { cn } from "@/lib/utils";
import { escapeHtml } from "./leaflet-map";

export interface GoogleMapProps {
  center: Coordinates;
  zoom?: number;
  scrollWheelZoom?: boolean;
  className?: string;
  onMapReady?: (ctx: {
    maps: typeof google.maps;
    map: google.maps.Map;
  }) => void | (() => void);
  onLoadError?: () => void;
  children?: React.ReactNode;
}

export interface PricePillOverlayHandle {
  setActive: (active: boolean) => void;
  remove: () => void;
  getPosition: () => google.maps.LatLng;
}

export interface GooglePinMarkerHandle {
  getPosition: () => google.maps.LatLng | null | undefined;
  setPosition: (pos: google.maps.LatLngLiteral) => void;
  setTitle: (title: string) => void;
  addListener: (
    eventName: string,
    handler: () => void
  ) => google.maps.MapsEventListener;
  setMap: (map: google.maps.Map | null) => void;
  asAnchor: () => google.maps.MVCObject;
}

/** Creates a draggable or static Google Maps pin marker backed by a custom SVG icon. */
export function createGooglePinMarker(
  maps: typeof google.maps,
  map: google.maps.Map,
  options: {
    position: google.maps.LatLngLiteral;
    draggable?: boolean;
    title?: string;
    iconUrl: string;
  }
): GooglePinMarkerHandle {
  const MarkerCtor = (
    maps as unknown as Record<
      string,
      new (
        opts: Record<string, unknown>
      ) => Omit<GooglePinMarkerHandle, "asAnchor"> & google.maps.MVCObject
    >
  )["Marker"];
  const instance = new MarkerCtor({
    position: options.position,
    map,
    draggable: options.draggable,
    title: options.title,
    icon: {
      url: options.iconUrl,
      scaledSize: new maps.Size(34, 42),
      anchor: new maps.Point(17, 40),
    },
  });

  return {
    getPosition: () => instance.getPosition(),
    setPosition: (pos) => instance.setPosition(pos),
    setTitle: (title) => instance.setTitle(title),
    addListener: (eventName, handler) =>
      instance.addListener(eventName, handler),
    setMap: (target) => instance.setMap(target),
    asAnchor: () => instance,
  };
}

/**
 * Lightweight Google Maps OverlayView rendering a clickable price pill marker.
 */
export function createGooglePricePillOverlay(
  maps: typeof google.maps,
  map: google.maps.Map,
  options: {
    position: Coordinates;
    priceLabel: string;
    tooltip?: string;
    active?: boolean;
    onClick?: () => void;
    onHoverChange?: (hovered: boolean) => void;
  }
): PricePillOverlayHandle {
  const { position, priceLabel, tooltip, onClick, onHoverChange } = options;
  let currentActive = Boolean(options.active);
  const safePrice = escapeHtml(priceLabel);
  const safeTooltip = tooltip ? escapeHtml(tooltip) : "";
  const latLng = new maps.LatLng(position.lat, position.lng);

  class PricePillOverlay extends maps.OverlayView {
    private div: HTMLDivElement | null = null;

    private applyStyles() {
      if (!this.div) return;
      const bg = currentActive ? "var(--primary)" : "var(--card)";
      const fg = currentActive
        ? "var(--primary-foreground)"
        : "var(--card-foreground)";
      const border = currentActive ? "var(--accent)" : "var(--border)";
      const scale = currentActive ? "scale(1.12)" : "scale(1)";

      this.div.style.zIndex = currentActive ? "500" : "10";
      this.div.innerHTML = `
        <div style="position:relative;display:flex;flex-direction:column;align-items:center;transform:${scale};transform-origin:bottom center;transition:transform 0.18s ease;cursor:pointer;">
          ${
            currentActive && safeTooltip
              ? `<div style="position:absolute;bottom:100%;margin-bottom:6px;padding:4px 10px;border-radius:4px;background:var(--popover);color:var(--popover-foreground);border:1px solid var(--border);font-size:11px;font-weight:600;white-space:nowrap;pointer-events:none;box-shadow:0 8px 20px rgba(0,0,0,0.28);">${safeTooltip}</div>`
              : ""
          }
          <div style="padding:4px 9px;border-radius:9999px;background:${bg};color:${fg};border:1.5px solid ${border};font-size:11px;font-weight:700;letter-spacing:-0.01em;white-space:nowrap;box-shadow:0 6px 16px rgba(0,0,0,0.32);">
            ${safePrice}
          </div>
          <div style="width:8px;height:8px;margin-top:-4px;transform:rotate(45deg);background:${bg};border-right:1.5px solid ${border};border-bottom:1.5px solid ${border};"></div>
        </div>
      `;
    }

    onAdd() {
      const div = document.createElement("div");
      div.style.position = "absolute";
      div.style.transform = "translate(-50%, -100%)";
      div.style.userSelect = "none";
      if (tooltip) {
        div.title = tooltip;
      }
      if (onHoverChange) {
        div.addEventListener("mouseenter", () => onHoverChange(true));
        div.addEventListener("mouseleave", () => onHoverChange(false));
      }
      if (onClick) {
        div.addEventListener("click", (e) => {
          e.stopPropagation();
          onClick();
        });
      }
      this.div = div;
      this.applyStyles();
      const panes = this.getPanes();
      panes?.overlayMouseTarget.appendChild(div);
    }

    draw() {
      if (!this.div) return;
      const projection = this.getProjection();
      if (!projection) return;
      const point = projection.fromLatLngToDivPixel(latLng);
      if (point) {
        this.div.style.left = `${point.x}px`;
        this.div.style.top = `${point.y}px`;
      }
    }

    onRemove() {
      if (this.div?.parentNode) {
        this.div.parentNode.removeChild(this.div);
      }
      this.div = null;
    }

    updateState(active: boolean) {
      currentActive = active;
      this.applyStyles();
    }
  }

  const overlay = new PricePillOverlay();
  overlay.setMap(map);

  return {
    setActive: (active: boolean) => {
      overlay.updateState(active);
    },
    remove: () => {
      overlay.setMap(null);
    },
    getPosition: () => latLng,
  };
}

export function GoogleMap({
  center,
  zoom = 4,
  scrollWheelZoom = false,
  className,
  onMapReady,
  onLoadError,
  children,
}: GoogleMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const onMapReadyRef = useRef(onMapReady);
  const onLoadErrorRef = useRef(onLoadError);

  const [isReady, setIsReady] = useState(false);
  const [mapType, setMapType] = useState<"roadmap" | "hybrid">("roadmap");
  const { resolvedTheme } = useTheme();
  const resolvedThemeRef = useRef(resolvedTheme);
  useEffect(() => {
    resolvedThemeRef.current = resolvedTheme;
    if (mapRef.current && mapType === "roadmap") {
      mapRef.current.setOptions({
        styles:
          resolvedTheme === "dark"
            ? GOOGLE_MAPS_DARK_STYLE
            : GOOGLE_MAPS_LIGHT_STYLE,
      });
    }
  }, [resolvedTheme, mapType]);

  useEffect(() => {
    onMapReadyRef.current = onMapReady;
  }, [onMapReady]);

  useEffect(() => {
    onLoadErrorRef.current = onLoadError;
  }, [onLoadError]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let userCleanup: void | (() => void);

    const win = window as Window & { gm_authFailure?: () => void };
    const prevAuthFailure = win.gm_authFailure;
    win.gm_authFailure = () => {
      if (!cancelled && onLoadErrorRef.current) {
        onLoadErrorRef.current();
      }
      if (typeof prevAuthFailure === "function") {
        prevAuthFailure();
      }
    };

    loadGoogleMapsApi()
      .then((maps) => {
        if (cancelled || !containerRef.current) return;

        const map = new maps.Map(containerRef.current, {
          center: { lat: center.lat, lng: center.lng },
          zoom,
          disableDefaultUI: true,
          gestureHandling: scrollWheelZoom ? "greedy" : "cooperative",
          clickableIcons: true,
          mapTypeId: "roadmap",
          styles:
            resolvedThemeRef.current === "dark"
              ? GOOGLE_MAPS_DARK_STYLE
              : GOOGLE_MAPS_LIGHT_STYLE,
        });

        mapRef.current = map;
        setIsReady(true);

        if (onMapReadyRef.current) {
          userCleanup = onMapReadyRef.current({ maps, map });
        }
      })
      .catch(() => {
        if (!cancelled && onLoadErrorRef.current) {
          onLoadErrorRef.current();
        }
      });

    return () => {
      cancelled = true;
      win.gm_authFailure = prevAuthFailure;
      if (typeof userCleanup === "function") {
        userCleanup();
      }
      mapRef.current = null;
      setIsReady(false);
    };
    // Initialize map once; parent updates markers/camera via map instance.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleToggleMapType = () => {
    const nextType = mapType === "roadmap" ? "hybrid" : "roadmap";
    setMapType(nextType);
    if (mapRef.current) {
      mapRef.current.setMapTypeId(nextType);
      mapRef.current.setOptions({
        styles:
          nextType === "roadmap"
            ? resolvedTheme === "dark"
              ? GOOGLE_MAPS_DARK_STYLE
              : GOOGLE_MAPS_LIGHT_STYLE
            : null,
      });
    }
  };

  const handleZoomIn = () => {
    const map = mapRef.current;
    if (!map) return;
    const z = map.getZoom() ?? 12;
    map.setZoom(z + 1);
  };

  const handleZoomOut = () => {
    const map = mapRef.current;
    if (!map) return;
    const z = map.getZoom() ?? 12;
    map.setZoom(Math.max(1, z - 1));
  };

  return (
    <div
      data-lenis-prevent={scrollWheelZoom ? "" : undefined}
      className={cn(
        "relative isolate z-0 w-full overflow-hidden rounded-xl border border-border bg-secondary",
        className
      )}
    >
      <div
        ref={containerRef}
        className="h-full min-h-65 w-full"
        aria-label="Interactive Google Map"
      />

      {isReady && (
        <>
          {/* Map / Satellite Toggle */}
          <button
            type="button"
            onClick={handleToggleMapType}
            title={
              mapType === "roadmap"
                ? "Switch to Satellite View"
                : "Switch to Map View"
            }
            className="pointer-events-auto absolute top-3 right-3 z-400 flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-popover/95 px-2.5 py-1.5 text-[11px] font-medium text-popover-foreground shadow-md backdrop-blur-md transition-colors hover:bg-secondary"
          >
            <Layers className="size-3.5 text-accent" />
            <span>{mapType === "roadmap" ? "Satellite" : "Map"}</span>
          </button>

          {/* Custom Theme-Matched Zoom Controls */}
          <div className="pointer-events-auto absolute top-14 right-3 z-400 flex flex-col overflow-hidden rounded-lg border border-border bg-popover/95 shadow-md backdrop-blur-md sm:top-auto sm:bottom-7">
            <button
              type="button"
              onClick={handleZoomIn}
              aria-label="Zoom in"
              title="Zoom in"
              className="flex size-8 cursor-pointer items-center justify-center border-b border-border text-popover-foreground transition-colors hover:bg-secondary"
            >
              <Plus className="size-4" />
            </button>
            <button
              type="button"
              onClick={handleZoomOut}
              aria-label="Zoom out"
              title="Zoom out"
              className="flex size-8 cursor-pointer items-center justify-center text-popover-foreground transition-colors hover:bg-secondary"
            >
              <Minus className="size-4" />
            </button>
          </div>
        </>
      )}

      {children}
    </div>
  );
}

export default GoogleMap;
