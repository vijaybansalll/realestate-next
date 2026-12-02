"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import {
  ArrowUpRight,
  Bath,
  Bed,
  Compass,
  Globe,
  MapPin,
  Maximize2,
  Search,
  X,
} from "lucide-react";
import type * as LeafletNamespace from "leaflet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PropertyInquiryModal } from "@/components/properties/property-inquiry-modal";
import { ALL_PROPERTIES } from "@/data/properties";
import {
  DEFAULT_MAP_CENTER,
  extractRegionLabel,
  formatShortPrice,
  resolvePropertyCoordinates,
} from "@/lib/geo";
import {
  fetchProperties,
  getInitialProperties,
  subscribeToProperties,
} from "@/lib/supabase";
import { cn } from "@/lib/utils";
import type { Property } from "@/types";
import {
  GoogleMap,
  createGooglePricePillOverlay,
  type PricePillOverlayHandle,
} from "./google-map";
import {
  LeafletMap,
  createPricePillMarkerIcon,
  escapeHtml,
  type LeafletMapInstance,
  type LeafletModule,
} from "./leaflet-map";

export interface PropertiesExplorerMapProps {
  /**
   * When provided (e.g. from PropertiesCatalog), renders these exact properties.
   * When omitted (e.g. on Home page), loads & subscribes to live properties.
   */
  properties?: Property[];
  onInquire?: (property: Property) => void;
  onResetFilters?: () => void;
  showSearchAndPurpose?: boolean;
  className?: string;
}

export function PropertiesExplorerMap({
  properties: externalProperties,
  onInquire,
  onResetFilters,
  showSearchAndPurpose = true,
  className,
}: PropertiesExplorerMapProps) {
  const [internalProperties, setInternalProperties] =
    useState<Property[]>(ALL_PROPERTIES);
  const useGoogle = false;

  useEffect(() => {
    if (externalProperties) {
      return;
    }

    let isMounted = true;
    const cached = getInitialProperties();

    fetchProperties().then((res) => {
      if (isMounted && res.data) {
        setInternalProperties(res.data);
      } else if (isMounted && cached.length > 0) {
        setInternalProperties(cached);
      }
    });

    const unsubscribe = subscribeToProperties((updated) => {
      if (isMounted) {
        setInternalProperties(updated);
      }
    });

    const handleFocus = () => {
      fetchProperties().then((res) => {
        if (isMounted && res.data) {
          setInternalProperties(res.data);
        }
      });
    };
    window.addEventListener("focus", handleFocus);

    return () => {
      isMounted = false;
      unsubscribe();
      window.removeEventListener("focus", handleFocus);
    };
  }, [externalProperties]);

  const sourceProperties = externalProperties ?? internalProperties;

  const [selectedRegion, setSelectedRegion] = useState<string>("all");
  const [purposeFilter, setPurposeFilter] = useState<"all" | "buy" | "rent">(
    "all"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [modalProperty, setModalProperty] = useState<Property | null>(null);
  const [mapReady, setMapReady] = useState(false);

  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme !== "light";

  // Google Maps refs
  const gMapRef = useRef<google.maps.Map | null>(null);
  const gMapsNsRef = useRef<typeof google.maps | null>(null);
  const gOverlaysRef = useRef<Map<string, PricePillOverlayHandle>>(new Map());
  const gInfoWindowRef = useRef<google.maps.InfoWindow | null>(null);

  // Fallback Leaflet refs
  const lMapRef = useRef<LeafletMapInstance | null>(null);
  const lLeafletRef = useRef<LeafletModule | null>(null);
  const lMarkersLayerRef = useRef<LeafletNamespace.LayerGroup | null>(null);
  const lMarkerMapRef = useRef<Map<string, LeafletNamespace.Marker>>(new Map());

  const listItemRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  // Extract unique location regions for quick-jump pills
  const regionOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const prop of sourceProperties) {
      const region = extractRegionLabel(prop.location);
      counts.set(region, (counts.get(region) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [sourceProperties]);

  const activeRegion =
    selectedRegion !== "all" &&
    regionOptions.some(([region]) => region === selectedRegion)
      ? selectedRegion
      : "all";

  // Properties currently shown on the map & directory
  const visibleProperties = useMemo(() => {
    return sourceProperties.filter((prop) => {
      if (activeRegion !== "all") {
        if (extractRegionLabel(prop.location) !== activeRegion) {
          return false;
        }
      }
      if (showSearchAndPurpose && purposeFilter !== "all") {
        if (prop.purpose !== purposeFilter) return false;
      }
      if (showSearchAndPurpose && searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const matches =
          prop.title.toLowerCase().includes(q) ||
          prop.location.toLowerCase().includes(q) ||
          prop.type.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [
    sourceProperties,
    activeRegion,
    purposeFilter,
    searchQuery,
    showSearchAndPurpose,
  ]);

  const activeProperty = useMemo(
    () => visibleProperties.find((p) => p.id === selectedId) ?? null,
    [visibleProperties, selectedId]
  );

  const fitAllProperties = useCallback((list: Property[]) => {
    if (gMapRef.current && gMapsNsRef.current) {
      const map = gMapRef.current;
      const maps = gMapsNsRef.current;

      if (list.length === 0) {
        map.setCenter({
          lat: DEFAULT_MAP_CENTER.lat,
          lng: DEFAULT_MAP_CENTER.lng,
        });
        map.setZoom(4);
        return;
      }

      if (list.length === 1) {
        const c = resolvePropertyCoordinates(list[0]);
        map.panTo({ lat: c.lat, lng: c.lng });
        map.setZoom(14);
        return;
      }

      const bounds = new maps.LatLngBounds();
      for (const prop of list) {
        const c = resolvePropertyCoordinates(prop);
        bounds.extend({ lat: c.lat, lng: c.lng });
      }
      map.fitBounds(bounds, 48);
      return;
    }

    const map = lMapRef.current;
    const L = lLeafletRef.current;
    if (!map || !L) return;

    if (list.length === 0) {
      map.setView([DEFAULT_MAP_CENTER.lat, DEFAULT_MAP_CENTER.lng], 4);
      return;
    }

    if (list.length === 1) {
      const c = resolvePropertyCoordinates(list[0]);
      map.flyTo([c.lat, c.lng], 14, { duration: 0.7 });
      return;
    }

    const bounds = L.latLngBounds(
      list.map((prop) => {
        const c = resolvePropertyCoordinates(prop);
        return [c.lat, c.lng] as [number, number];
      })
    );
    map.fitBounds(bounds, {
      padding: [48, 48],
      maxZoom: 13,
      animate: true,
    });
  }, []);

  const buildPopupHtml = useCallback((prop: Property) => {
    const safeTitle = escapeHtml(prop.title);
    const safeLocation = escapeHtml(prop.location);
    const safePrice = escapeHtml(prop.formattedPrice);
    const safeImg = escapeHtml(prop.image || "");
    const safeId = escapeHtml(prop.id);

    return `
      <div style="width:248px;overflow:hidden;color:#171717;">
        ${
          safeImg
            ? `<div style="position:relative;height:118px;width:100%;overflow:hidden;border-radius:8px 8px 0 0;">
                <img src="${safeImg}" alt="${safeTitle}" style="width:100%;height:100%;object-fit:cover;display:block;" />
                <span style="position:absolute;bottom:8px;left:8px;padding:2px 8px;border-radius:9999px;background:rgba(10,10,10,0.86);color:#fbbf24;font-size:11px;font-weight:700;">
                  ${safePrice}
                </span>
                <span style="position:absolute;top:8px;left:8px;padding:2px 7px;border-radius:9999px;background:rgba(10,10,10,0.75);color:#f5f5f5;font-size:10px;font-weight:600;text-transform:uppercase;">
                  ${prop.purpose === "buy" ? "For Sale" : "For Lease"}
                </span>
              </div>`
            : ""
        }
        <div style="padding:11px 10px 6px;">
          <p style="margin:0;font-size:13px;font-weight:600;line-height:1.3;">${safeTitle}</p>
          <p style="margin:3px 0 0;font-size:11px;color:#525252;">${safeLocation}</p>
          <div style="margin:8px 0 10px;display:flex;gap:8px;font-size:11px;color:#525252;">
            <span>${prop.bedrooms} Beds</span>
            <span>•</span>
            <span>${prop.bathrooms} Baths</span>
            <span>•</span>
            <span>${prop.homeAreaSqM} m²</span>
          </div>
          <a href="/properties/${safeId}" style="display:flex;align-items:center;justify-content:center;width:100%;padding:6px 10px;border-radius:8px;background:#f59e0b;color:#0a0a0a;font-size:11px;font-weight:700;text-decoration:none;">
            View Estate Details →
          </a>
        </div>
      </div>
    `;
  }, []);

  const handleGoogleMapReady = useCallback(
    ({ maps, map }: { maps: typeof google.maps; map: google.maps.Map }) => {
      gMapsNsRef.current = maps;
      gMapRef.current = map;
      gInfoWindowRef.current = new maps.InfoWindow();
      setMapReady(true);

      return () => {
        gOverlaysRef.current.forEach((o) => o.remove());
        gOverlaysRef.current.clear();
        gInfoWindowRef.current?.close();
        gInfoWindowRef.current = null;
        gMapRef.current = null;
        gMapsNsRef.current = null;
        setMapReady(false);
      };
    },
    []
  );

  const handleLeafletMapReady = useCallback(
    ({ L, map }: { L: LeafletModule; map: LeafletMapInstance }) => {
      lLeafletRef.current = L;
      lMapRef.current = map;
      const layerGroup = L.layerGroup().addTo(map);
      lMarkersLayerRef.current = layerGroup;
      setMapReady(true);

      return () => {
        layerGroup.clearLayers();
        layerGroup.remove();
        lMarkersLayerRef.current = null;
        lMarkerMapRef.current.clear();
        lMapRef.current = null;
        lLeafletRef.current = null;
        setMapReady(false);
      };
    },
    []
  );

  // Rebuild markers when visibleProperties change and fit map bounds
  useEffect(() => {
    if (!mapReady) return;

    if (useGoogle && gMapRef.current && gMapsNsRef.current) {
      const map = gMapRef.current;
      const maps = gMapsNsRef.current;

      gOverlaysRef.current.forEach((o) => o.remove());
      gOverlaysRef.current.clear();
      gInfoWindowRef.current?.close();

      for (const prop of visibleProperties) {
        const coords = resolvePropertyCoordinates(prop);
        const isHighlighted = prop.id === selectedId || prop.id === hoveredId;

        const overlay = createGooglePricePillOverlay(maps, map, {
          position: coords,
          priceLabel: formatShortPrice(prop.price, prop.purpose),
          active: isHighlighted,
          isDark,
          onClick: () => {
            setSelectedId(prop.id);
            const listNode = listItemRefs.current.get(prop.id);
            listNode?.scrollIntoView({ behavior: "smooth", block: "nearest" });
            if (gInfoWindowRef.current) {
              gInfoWindowRef.current.setContent(buildPopupHtml(prop));
              gInfoWindowRef.current.setPosition({
                lat: coords.lat,
                lng: coords.lng,
              });
              gInfoWindowRef.current.open(map);
            }
          },
        });

        gOverlaysRef.current.set(prop.id, overlay);
      }

      fitAllProperties(visibleProperties);
      return;
    }

    const L = lLeafletRef.current;
    const map = lMapRef.current;
    const layer = lMarkersLayerRef.current;
    if (!L || !map || !layer) return;

    layer.clearLayers();
    lMarkerMapRef.current.clear();

    for (const prop of visibleProperties) {
      const coords = resolvePropertyCoordinates(prop);
      const isHighlighted = prop.id === selectedId || prop.id === hoveredId;

      const marker = L.marker([coords.lat, coords.lng], {
        icon: createPricePillMarkerIcon(L, {
          priceLabel: formatShortPrice(prop.price, prop.purpose),
          active: isHighlighted,
          isDark,
        }),
        zIndexOffset: isHighlighted ? 500 : 0,
      }).addTo(layer);

      marker.bindPopup(buildPopupHtml(prop), {
        maxWidth: 268,
        closeButton: true,
      });

      marker.on("click", () => {
        setSelectedId(prop.id);
        const listNode = listItemRefs.current.get(prop.id);
        listNode?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });

      lMarkerMapRef.current.set(prop.id, marker);
    }

    fitAllProperties(visibleProperties);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, visibleProperties, useGoogle]);

  // Update marker active/hover styles without re-fitting map bounds
  useEffect(() => {
    if (!mapReady) return;

    if (useGoogle) {
      for (const prop of visibleProperties) {
        const overlay = gOverlaysRef.current.get(prop.id);
        if (!overlay) continue;
        const isHighlighted = prop.id === selectedId || prop.id === hoveredId;
        overlay.setActive(isHighlighted, isDark);
      }
      return;
    }

    const L = lLeafletRef.current;
    if (!L) return;

    for (const prop of visibleProperties) {
      const marker = lMarkerMapRef.current.get(prop.id);
      if (!marker) continue;
      const isHighlighted = prop.id === selectedId || prop.id === hoveredId;
      marker.setIcon(
        createPricePillMarkerIcon(L, {
          priceLabel: formatShortPrice(prop.price, prop.purpose),
          active: isHighlighted,
          isDark,
        })
      );
      marker.setZIndexOffset(isHighlighted ? 500 : 0);
    }
  }, [mapReady, visibleProperties, selectedId, hoveredId, isDark, useGoogle]);

  const handleSelectPropertyFromList = (prop: Property) => {
    setSelectedId(prop.id);
    const coords = resolvePropertyCoordinates(prop);

    if (useGoogle && gMapRef.current) {
      const map = gMapRef.current;
      map.panTo({ lat: coords.lat, lng: coords.lng });
      const currentZoom = map.getZoom() ?? 4;
      if (currentZoom < 14) {
        map.setZoom(14);
      }
      if (gInfoWindowRef.current) {
        gInfoWindowRef.current.setContent(buildPopupHtml(prop));
        gInfoWindowRef.current.setPosition({
          lat: coords.lat,
          lng: coords.lng,
        });
        gInfoWindowRef.current.open(map);
      }
      return;
    }

    const map = lMapRef.current;
    if (map) {
      const targetZoom = Math.max(map.getZoom(), 14);
      map.flyTo([coords.lat, coords.lng], targetZoom, { duration: 0.7 });
      const marker = lMarkerMapRef.current.get(prop.id);
      if (marker) {
        marker.openPopup();
      }
    }
  };

  const handleInquireClick = (prop: Property) => {
    if (onInquire) {
      onInquire(prop);
    } else {
      setModalProperty(prop);
    }
  };

  const handleResetLocal = () => {
    setSelectedRegion("all");
    setPurposeFilter("all");
    setSearchQuery("");
    setSelectedId(null);
    if (visibleProperties.length === 0 && onResetFilters) {
      onResetFilters();
    }
  };

  const mapOverlays = (
    <>
      {visibleProperties.length === 0 && (
        <div className="absolute inset-0 z-[450] flex flex-col items-center justify-center bg-neutral-950/60 p-6 text-center backdrop-blur-xs">
          <MapPin className="mb-2 size-7 text-amber-400" />
          <p className="text-sm font-semibold text-white">
            No estates match this location filter
          </p>
          <p className="mt-1 max-w-xs text-xs text-neutral-300">
            Reset the region or search criteria to display all pinned properties
            on the map.
          </p>
          <Button
            type="button"
            size="sm"
            onClick={handleResetLocal}
            className="mt-4 cursor-pointer bg-amber-500 text-xs font-semibold text-neutral-950 hover:bg-amber-400"
          >
            Show All Locations
          </Button>
        </div>
      )}

      {activeProperty && (
        <div className="pointer-events-auto absolute bottom-3 left-3 z-[400] hidden max-w-xs rounded-xl border border-neutral-200/90 bg-white/95 p-2.5 shadow-xl backdrop-blur-md sm:flex sm:items-center sm:gap-3 dark:border-neutral-700/80 dark:bg-neutral-900/95">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={activeProperty.image}
            alt={activeProperty.title}
            className="size-12 shrink-0 rounded-lg object-cover"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-neutral-900 dark:text-neutral-100">
              {activeProperty.title}
            </p>
            <p className="truncate text-[11px] text-neutral-500 dark:text-neutral-400">
              {activeProperty.location}
            </p>
            <div className="mt-1 flex items-center gap-2">
              <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
                {activeProperty.formattedPrice}
              </span>
              <Link
                href={`/properties/${activeProperty.id}`}
                className="text-[11px] font-medium text-neutral-700 underline underline-offset-2 hover:text-amber-600 dark:text-neutral-300 dark:hover:text-amber-300"
              >
                Details →
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );

  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl border border-neutral-200/90 bg-white/85 shadow-lg backdrop-blur-md dark:border-neutral-800 dark:bg-neutral-900/60 dark:shadow-2xl",
        className
      )}
    >
      {/* Top Location Explorer Toolbar */}
      <div className="space-y-3 border-b border-neutral-200/80 p-4 sm:p-5 dark:border-neutral-800/80">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {showSearchAndPurpose ? (
            <div className="flex flex-1 flex-wrap items-center gap-2.5">
              <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-neutral-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Jump to city, state, or estate..."
                  className="h-9 w-full rounded-xl border border-neutral-200 bg-white pr-8 pl-8 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-amber-500/80 focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-100 dark:placeholder:text-neutral-500"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear location search"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>

              <div className="inline-flex rounded-xl border border-neutral-200 bg-neutral-100 p-1 dark:border-neutral-800 dark:bg-neutral-950">
                {(["all", "buy", "rent"] as const).map((purpose) => (
                  <button
                    key={purpose}
                    type="button"
                    onClick={() => setPurposeFilter(purpose)}
                    className={cn(
                      "cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium transition-colors",
                      purposeFilter === purpose
                        ? "bg-white text-neutral-900 shadow-xs dark:bg-neutral-800 dark:text-amber-300"
                        : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-200"
                    )}
                  >
                    {purpose === "all"
                      ? "All"
                      : purpose === "buy"
                        ? "For Sale"
                        : "For Lease"}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs text-neutral-600 dark:text-neutral-300">
              <Compass className="size-4 text-amber-500" />
              <span>Select a region or estate marker to explore locations</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2.5 lg:justify-end">
            <Badge
              variant="outline"
              className="border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-700 dark:border-amber-400/30 dark:text-amber-300"
            >
              {visibleProperties.length}{" "}
              {visibleProperties.length === 1 ? "Property" : "Properties"} Pinned
            </Badge>

            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setSelectedId(null);
                gInfoWindowRef.current?.close();
                fitAllProperties(visibleProperties);
              }}
              className="h-8 cursor-pointer border-neutral-200 text-xs dark:border-neutral-800"
            >
              <Globe className="mr-1.5 size-3.5 text-amber-500" />
              Fit All Pins
            </Button>
          </div>
        </div>

        {regionOptions.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => {
                setSelectedRegion("all");
                setSelectedId(null);
              }}
              className={cn(
                "cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                activeRegion === "all"
                  ? "border-amber-500 bg-amber-500 text-neutral-950 shadow-sm dark:border-amber-400 dark:bg-amber-400"
                  : "border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-neutral-300 hover:bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-300 dark:hover:border-neutral-700"
              )}
            >
              All Locations ({sourceProperties.length})
            </button>

            {regionOptions.map(([region, count]) => (
              <button
                key={region}
                type="button"
                onClick={() => {
                  setSelectedRegion(region);
                  setSelectedId(null);
                }}
                className={cn(
                  "cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  activeRegion === region
                    ? "border-amber-500 bg-amber-500 text-neutral-950 shadow-sm dark:border-amber-400 dark:bg-amber-400"
                    : "border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-neutral-300 hover:bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-300 dark:hover:border-neutral-700"
                )}
              >
                {region} ({count})
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main Split View: Map Canvas + Interactive Property Location List */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        <div className="relative lg:col-span-8">
          {useGoogle ? (
            <GoogleMap
              center={DEFAULT_MAP_CENTER}
              zoom={4}
              scrollWheelZoom={false}
              onMapReady={handleGoogleMapReady}
              className="h-[380px] rounded-none border-0 sm:h-[480px] lg:h-[540px]"
            >
              {mapOverlays}
            </GoogleMap>
          ) : (
            <LeafletMap
              center={DEFAULT_MAP_CENTER}
              zoom={4}
              scrollWheelZoom={false}
              onMapReady={handleLeafletMapReady}
              className="h-[380px] rounded-none border-0 sm:h-[480px] lg:h-[540px]"
            >
              {mapOverlays}
            </LeafletMap>
          )}
        </div>

        {/* Side Property Locations Directory */}
        <div
          data-lenis-prevent
          className="custom-scrollbar flex max-h-[340px] flex-col divide-y divide-neutral-200/80 overflow-y-auto border-t border-neutral-200/80 bg-neutral-50/50 lg:col-span-4 lg:max-h-[540px] lg:border-t-0 lg:border-l dark:divide-neutral-800/80 dark:border-neutral-800/80 dark:bg-neutral-950/40"
        >
          {visibleProperties.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center text-xs text-neutral-500 dark:text-neutral-400">
              No properties found in this area.
            </div>
          ) : (
            visibleProperties.map((prop) => {
              const isSelected = prop.id === selectedId;
              return (
                <div
                  key={prop.id}
                  ref={(el) => {
                    if (el) {
                      listItemRefs.current.set(prop.id, el);
                    } else {
                      listItemRefs.current.delete(prop.id);
                    }
                  }}
                  onMouseEnter={() => setHoveredId(prop.id)}
                  onMouseLeave={() =>
                    setHoveredId((prev) => (prev === prop.id ? null : prev))
                  }
                  onClick={() => handleSelectPropertyFromList(prop)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleSelectPropertyFromList(prop);
                    }
                  }}
                  className={cn(
                    "group cursor-pointer p-3.5 transition-colors",
                    isSelected
                      ? "bg-amber-500/10 dark:bg-amber-500/10"
                      : "hover:bg-white dark:hover:bg-neutral-900/70"
                  )}
                >
                  <div className="flex gap-3">
                    <div className="relative size-20 shrink-0 overflow-hidden rounded-xl border border-neutral-200 dark:border-neutral-800">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={prop.image}
                        alt={prop.title}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <span
                        className={cn(
                          "absolute top-1.5 left-1.5 rounded-full px-1.5 py-0.5 text-[9px] font-semibold uppercase backdrop-blur-md",
                          prop.purpose === "buy"
                            ? "bg-amber-500/90 text-neutral-950"
                            : "bg-sky-500/90 text-white"
                        )}
                      >
                        {prop.purpose === "buy" ? "Sale" : "Lease"}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="truncate text-sm font-semibold text-neutral-900 transition-colors group-hover:text-amber-600 dark:text-neutral-100 dark:group-hover:text-amber-400">
                          {prop.title}
                        </h3>
                      </div>

                      <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-neutral-500 dark:text-neutral-400">
                        <MapPin className="size-3 shrink-0 text-amber-500" />
                        <span className="truncate">{prop.location}</span>
                      </p>

                      <div className="mt-1.5 flex items-center gap-2.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                        <span className="inline-flex items-center gap-1">
                          <Bed className="size-3 text-amber-500" />
                          {prop.bedrooms}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Bath className="size-3 text-amber-500" />
                          {prop.bathrooms}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Maximize2 className="size-3 text-amber-500" />
                          {prop.homeAreaSqM}m²
                        </span>
                      </div>

                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
                          {prop.formattedPrice}
                        </span>

                        <div
                          className="flex items-center gap-1.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Link
                            href={`/properties/${prop.id}`}
                            className="rounded-lg border border-neutral-200 bg-white px-2 py-1 text-[11px] font-medium text-neutral-700 transition-colors hover:border-neutral-300 hover:text-neutral-950 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:text-white"
                          >
                            View
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleInquireClick(prop)}
                            className="inline-flex cursor-pointer items-center gap-0.5 rounded-lg bg-amber-500 px-2 py-1 text-[11px] font-semibold text-neutral-950 transition-colors hover:bg-amber-400"
                          >
                            <span>Inquire</span>
                            <ArrowUpRight className="size-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {!onInquire && (
        <PropertyInquiryModal
          property={modalProperty}
          onClose={() => setModalProperty(null)}
        />
      )}
    </div>
  );
}

export default PropertiesExplorerMap;
