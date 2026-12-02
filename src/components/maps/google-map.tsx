"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { Layers, Minus, Plus } from "lucide-react";
import type { Coordinates } from "@/lib/geo";
import {
  GOOGLE_MAPS_DARK_STYLE,
  GOOGLE_MAPS_LIGHT_STYLE,
  loadGoogleMapsApi,
} from "@/lib/google-maps";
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
  setActive: (active: boolean, isDark: boolean) => void;
  remove: () => void;
  getPosition: () => google.maps.LatLng;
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
    isDark?: boolean;
    onClick?: () => void;
    onHoverChange?: (hovered: boolean) => void;
  }
): PricePillOverlayHandle {
  const { position, priceLabel, tooltip, onClick, onHoverChange } = options;
  let currentActive = Boolean(options.active);
  let currentDark = options.isDark !== false;
  const safePrice = escapeHtml(priceLabel);
  const safeTooltip = tooltip ? escapeHtml(tooltip) : "";
  const latLng = new maps.LatLng(position.lat, position.lng);

  class PricePillOverlay extends maps.OverlayView {
    private div: HTMLDivElement | null = null;

    private applyStyles() {
      if (!this.div) return;
      const bg = currentActive ? "#f59e0b" : currentDark ? "#171717" : "#ffffff";
      const fg = currentActive ? "#0a0a0a" : currentDark ? "#fafafa" : "#171717";
      const border = currentActive
        ? "#fbbf24"
        : currentDark
          ? "rgba(245,158,11,0.55)"
          : "rgba(212,212,212,1)";
      const scale = currentActive ? "scale(1.12)" : "scale(1)";

      this.div.style.zIndex = currentActive ? "500" : "10";
      this.div.innerHTML = `
        <div style="position:relative;display:flex;flex-direction:column;align-items:center;transform:${scale};transform-origin:bottom center;transition:transform 0.18s ease;cursor:pointer;">
          ${
            currentActive && safeTooltip
              ? `<div style="position:absolute;bottom:100%;margin-bottom:6px;padding:4px 10px;border-radius:8px;background:rgba(10,10,10,0.92);color:#fafafa;border:1px solid rgba(245,158,11,0.45);font-size:11px;font-weight:600;white-space:nowrap;pointer-events:none;box-shadow:0 8px 20px rgba(0,0,0,0.4);">${safeTooltip}</div>`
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

    updateState(active: boolean, isDark: boolean) {
      currentActive = active;
      currentDark = isDark;
      this.applyStyles();
    }
  }

  const overlay = new PricePillOverlay();
  overlay.setMap(map);

  return {
    setActive: (active: boolean, isDark: boolean) => {
      overlay.updateState(active, isDark);
    },
    remove: () => {
      overlay.setMap(null);
    },
    getPosition: () => latLng,
  };
}

export function GoogleMap({
  center,
  zoom = 12,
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

  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme !== "light";
  const isDarkRef = useRef(isDark);

  const [isReady, setIsReady] = useState(false);
  const [mapType, setMapType] = useState<"roadmap" | "hybrid">("roadmap");

  useEffect(() => {
    onMapReadyRef.current = onMapReady;
  }, [onMapReady]);

  useEffect(() => {
    onLoadErrorRef.current = onLoadError;
  }, [onLoadError]);

  useEffect(() => {
    isDarkRef.current = isDark;
    if (mapRef.current && mapType === "roadmap") {
      mapRef.current.setOptions({
        styles: isDark ? GOOGLE_MAPS_DARK_STYLE : GOOGLE_MAPS_LIGHT_STYLE,
      });
    }
  }, [isDark, mapType]);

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
          styles: isDarkRef.current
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
            ? isDark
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
      data-lenis-prevent
      className={cn(
        "relative w-full overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-950",
        className
      )}
    >
      <div
        ref={containerRef}
        className="h-full w-full min-h-[260px]"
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
            className="pointer-events-auto absolute top-3 right-3 z-[400] flex cursor-pointer items-center gap-1.5 rounded-xl border border-neutral-200/90 bg-white/90 px-2.5 py-1.5 text-[11px] font-medium text-neutral-700 shadow-md backdrop-blur-md transition-colors hover:bg-neutral-100 hover:text-neutral-950 dark:border-neutral-700/80 dark:bg-neutral-900/90 dark:text-neutral-200 dark:hover:bg-neutral-800 dark:hover:text-amber-400"
          >
            <Layers className="size-3.5 text-amber-500" />
            <span>{mapType === "roadmap" ? "Satellite" : "Map"}</span>
          </button>

          {/* Custom Theme-Matched Zoom Controls */}
          <div className="pointer-events-auto absolute right-3 bottom-7 z-[400] flex flex-col overflow-hidden rounded-xl border border-neutral-200/90 bg-white/90 shadow-lg backdrop-blur-md dark:border-neutral-700/80 dark:bg-neutral-900/90">
            <button
              type="button"
              onClick={handleZoomIn}
              aria-label="Zoom in"
              title="Zoom in"
              className="flex size-8 cursor-pointer items-center justify-center border-b border-neutral-200/80 text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-neutral-950 dark:border-neutral-700/80 dark:text-neutral-200 dark:hover:bg-neutral-800 dark:hover:text-amber-400"
            >
              <Plus className="size-4" />
            </button>
            <button
              type="button"
              onClick={handleZoomOut}
              aria-label="Zoom out"
              title="Zoom out"
              className="flex size-8 cursor-pointer items-center justify-center text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-200 dark:hover:bg-neutral-800 dark:hover:text-amber-400"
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
