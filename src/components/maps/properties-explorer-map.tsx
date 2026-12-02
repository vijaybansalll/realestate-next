"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { Compass, Globe, MapPin, Search, X } from "lucide-react";
import type * as LeafletNamespace from "leaflet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ALL_PROPERTIES } from "@/data/properties";
import {
  DEFAULT_MAP_CENTER,
  extractRegionLabel,
  formatShortPrice,
  resolvePropertyCoordinates,
} from "@/lib/geo";
import { isGoogleMapsConfigured } from "@/lib/google-maps";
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
  onResetFilters?: () => void;
  showSearchAndPurpose?: boolean;
  className?: string;
}

export function PropertiesExplorerMap({
  properties: externalProperties,
  onResetFilters,
  showSearchAndPurpose = true,
  className,
}: PropertiesExplorerMapProps) {
  const router = useRouter();
  const [internalProperties, setInternalProperties] =
    useState<Property[]>(ALL_PROPERTIES);
  const [googleFailed, setGoogleFailed] = useState(false);

  const useGoogle = isGoogleMapsConfigured() && !googleFailed;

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
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [mapReady, setMapReady] = useState(false);

  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme !== "light";

  // Google Maps refs
  const gMapRef = useRef<google.maps.Map | null>(null);
  const gMapsNsRef = useRef<typeof google.maps | null>(null);
  const gOverlaysRef = useRef<Map<string, PricePillOverlayHandle>>(new Map());

  // Fallback Leaflet refs
  const lMapRef = useRef<LeafletMapInstance | null>(null);
  const lLeafletRef = useRef<LeafletModule | null>(null);
  const lMarkersLayerRef = useRef<LeafletNamespace.LayerGroup | null>(null);
  const lMarkerMapRef = useRef<Map<string, LeafletNamespace.Marker>>(new Map());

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

  const navigateToProperty = useCallback(
    (propertyId: string) => {
      router.push(`/properties/${propertyId}`);
    },
    [router]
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

  const handleGoogleMapReady = useCallback(
    ({ maps, map }: { maps: typeof google.maps; map: google.maps.Map }) => {
      gMapsNsRef.current = maps;
      gMapRef.current = map;
      setMapReady(true);

      return () => {
        gOverlaysRef.current.forEach((o) => o.remove());
        gOverlaysRef.current.clear();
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

  // Rebuild pins when visibleProperties change and fit map bounds
  useEffect(() => {
    if (!mapReady) return;

    if (useGoogle && gMapRef.current && gMapsNsRef.current) {
      const map = gMapRef.current;
      const maps = gMapsNsRef.current;

      gOverlaysRef.current.forEach((o) => o.remove());
      gOverlaysRef.current.clear();

      for (const prop of visibleProperties) {
        const coords = resolvePropertyCoordinates(prop);
        const isHighlighted = prop.id === hoveredId;

        const overlay = createGooglePricePillOverlay(maps, map, {
          position: coords,
          priceLabel: formatShortPrice(prop.price, prop.purpose),
          tooltip: `${prop.title} • ${prop.location}`,
          active: isHighlighted,
          isDark,
          onHoverChange: (hovered) => {
            setHoveredId(hovered ? prop.id : null);
          },
          onClick: () => navigateToProperty(prop.id),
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
      const isHighlighted = prop.id === hoveredId;

      const marker = L.marker([coords.lat, coords.lng], {
        icon: createPricePillMarkerIcon(L, {
          priceLabel: formatShortPrice(prop.price, prop.purpose),
          active: isHighlighted,
          isDark,
        }),
        zIndexOffset: isHighlighted ? 500 : 0,
      }).addTo(layer);

      marker.bindTooltip(
        `<div style="font-size:11px;font-weight:600;">${escapeHtml(prop.title)}</div><div style="font-size:10px;opacity:0.75;">${escapeHtml(prop.location)}</div>`,
        {
          direction: "top",
          offset: [0, -34],
          opacity: 0.95,
        }
      );

      marker.on("mouseover", () => setHoveredId(prop.id));
      marker.on("mouseout", () =>
        setHoveredId((prev) => (prev === prop.id ? null : prev))
      );
      marker.on("click", () => navigateToProperty(prop.id));

      lMarkerMapRef.current.set(prop.id, marker);
    }

    fitAllProperties(visibleProperties);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, visibleProperties, useGoogle]);

  // Update pin highlight state without re-fitting bounds
  useEffect(() => {
    if (!mapReady) return;

    if (useGoogle) {
      for (const prop of visibleProperties) {
        const overlay = gOverlaysRef.current.get(prop.id);
        if (!overlay) continue;
        overlay.setActive(prop.id === hoveredId, isDark);
      }
      return;
    }

    const L = lLeafletRef.current;
    if (!L) return;

    for (const prop of visibleProperties) {
      const marker = lMarkerMapRef.current.get(prop.id);
      if (!marker) continue;
      const isHighlighted = prop.id === hoveredId;
      marker.setIcon(
        createPricePillMarkerIcon(L, {
          priceLabel: formatShortPrice(prop.price, prop.purpose),
          active: isHighlighted,
          isDark,
        })
      );
      marker.setZIndexOffset(isHighlighted ? 500 : 0);
    }
  }, [mapReady, visibleProperties, hoveredId, isDark, useGoogle]);

  const handleResetLocal = () => {
    setSelectedRegion("all");
    setPurposeFilter("all");
    setSearchQuery("");
    if (visibleProperties.length === 0 && onResetFilters) {
      onResetFilters();
    }
  };

  const emptyOverlay = visibleProperties.length === 0 && (
    <div className="absolute inset-0 z-[450] flex flex-col items-center justify-center bg-neutral-950/60 p-6 text-center backdrop-blur-xs">
      <MapPin className="mb-2 size-7 text-amber-400" />
      <p className="text-sm font-semibold text-white">
        No estates match this location filter
      </p>
      <p className="mt-1 max-w-xs text-xs text-neutral-300">
        Reset the region or search criteria to display all pinned properties on
        the map.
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
  );

  return (
    <div
      className={cn(
        "w-full overflow-hidden border-y border-neutral-200/90 bg-white/85 shadow-lg backdrop-blur-md dark:border-neutral-800 dark:bg-neutral-900/60 dark:shadow-2xl",
        className
      )}
    >
      {/* Top Location Explorer Toolbar (aligned with site container) */}
      <div className="border-b border-neutral-200/80 dark:border-neutral-800/80">
        <div className="mx-auto max-w-7xl space-y-3 px-4 py-4 sm:px-6 lg:px-8">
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
                <span>
                  Select a location filter or click any pinned property to view
                  its details
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2.5 lg:justify-end">
              <Badge
                variant="outline"
                className="border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-700 dark:border-amber-400/30 dark:text-amber-300"
              >
                {visibleProperties.length}{" "}
                {visibleProperties.length === 1 ? "Property" : "Properties"}{" "}
                Pinned
              </Badge>

              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => fitAllProperties(visibleProperties)}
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
                onClick={() => setSelectedRegion("all")}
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
                  onClick={() => setSelectedRegion(region)}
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
      </div>

      {/* Full-Width Map Canvas */}
      <div className="relative w-full">
        {useGoogle ? (
          <GoogleMap
            center={DEFAULT_MAP_CENTER}
            zoom={4}
            scrollWheelZoom={false}
            onMapReady={handleGoogleMapReady}
            onLoadError={() => setGoogleFailed(true)}
            className="h-[460px] w-full rounded-none border-0 sm:h-[540px] lg:h-[600px]"
          >
            {emptyOverlay}
          </GoogleMap>
        ) : (
          <LeafletMap
            center={DEFAULT_MAP_CENTER}
            zoom={4}
            scrollWheelZoom={false}
            onMapReady={handleLeafletMapReady}
            className="h-[460px] w-full rounded-none border-0 sm:h-[540px] lg:h-[600px]"
          >
            {emptyOverlay}
          </LeafletMap>
        )}
      </div>
    </div>
  );
}

export default PropertiesExplorerMap;
