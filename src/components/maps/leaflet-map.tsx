"use client";

import { useEffect, useRef, useState } from "react";
import { Plus, Minus } from "lucide-react";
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
            ? `<span style="position:absolute;bottom:2px;width:28px;height:28px;border-radius:9999px;background:rgba(245,158,11,0.35);animation:ping 1.8s cubic-bezier(0,0,0.2,1) infinite;"></span>`
            : ""
        }
        ${
          safeLabel
            ? `<span style="position:absolute;bottom:44px;white-space:nowrap;padding:2px 8px;border-radius:9999px;background:#171717;color:#fafafa;border:1px solid rgba(245,158,11,0.5);font-size:11px;font-weight:600;box-shadow:0 6px 16px rgba(0,0,0,0.35);">${safeLabel}</span>`
            : ""
        }
        <svg width="34" height="42" viewBox="0 0 34 42" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 6px 12px rgba(0,0,0,0.4));">
          <path d="M17 1C8.71573 1 2 7.71573 2 16C2 26.5 17 40.5 17 40.5C17 40.5 32 26.5 32 16C32 7.71573 25.2843 1 17 1Z" fill="#F59E0B" stroke="#171717" stroke-width="2"/>
          <circle cx="17" cy="16" r="5.5" fill="#171717"/>
          <circle cx="17" cy="16" r="2.2" fill="#FBBF24"/>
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
  options: { priceLabel: string; active?: boolean; isDark?: boolean }
) {
  const { priceLabel, active = false, isDark = true } = options;
  const safePrice = escapeHtml(priceLabel);
  const bg = active ? "#f59e0b" : isDark ? "#171717" : "#ffffff";
  const fg = active ? "#0a0a0a" : isDark ? "#fafafa" : "#171717";
  const border = active
    ? "#fbbf24"
    : isDark
      ? "rgba(245,158,11,0.5)"
      : "rgba(212,212,212,1)";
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
  zoom = 12,
  minZoom = 2,
  maxZoom = 19,
  scrollWheelZoom = false,
  className,
  onMapReady,
  children,
}: LeafletMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMapInstance | null>(null);
  const onMapReadyRef = useRef(onMapReady);

  useEffect(() => {
    onMapReadyRef.current = onMapReady;
  }, [onMapReady]);

  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let userCleanup: void | (() => void);
    let resizeObserver: ResizeObserver | null = null;

    async function init() {
      const leafletModule = await import("leaflet");
      const L = (leafletModule.default ?? leafletModule) as LeafletModule;
      if (cancelled || !containerRef.current) return;

      const map = L.map(containerRef.current, {
        center: [center.lat, center.lng],
        zoom,
        minZoom,
        maxZoom,
        zoomControl: false,
        scrollWheelZoom,
      });

      L.tileLayer(OSM_TILE_URL, {
        attribution: TILE_ATTRIBUTION,
        maxZoom,
        subdomains: "abcd",
      }).addTo(map);

      mapRef.current = map;
      setIsReady(true);

      resizeObserver = new ResizeObserver(() => {
        map.invalidateSize({ animate: false });
      });
      resizeObserver.observe(containerRef.current);

      if (onMapReadyRef.current) {
        userCleanup = onMapReadyRef.current({ L, map });
      }
    }

    init();

    return () => {
      cancelled = true;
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
        aria-label="Interactive property map"
      />

      {/* Custom Theme-Matched Zoom Controls */}
      {isReady && (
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
      )}

      {children}
    </div>
  );
}

export default LeafletMap;
