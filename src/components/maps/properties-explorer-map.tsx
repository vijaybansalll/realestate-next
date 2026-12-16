"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Bell,
  ChevronLeft,
  ChevronRight,
  Expand,
  Globe,
  MapPin,
  Pencil,
  Search,
  SlidersHorizontal,
  TrendingUp,
  X,
} from "lucide-react";
import type * as LeafletNamespace from "leaflet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SaveSearchDialog } from "@/components/properties/save-search-dialog";
import { useProperties } from "@/hooks";
import {
  clusterPropertiesForZoom,
  DEFAULT_MAP_CENTER,
  extractRegionLabel,
  formatShortPrice,
  pointInPolygon,
  resolvePropertyCoordinates,
  type Coordinates,
} from "@/lib/geo";
import { isGoogleMapsConfigured } from "@/lib/google-maps";
import { cn } from "@/lib/utils";
import type { Property, PropertyFilters } from "@/types";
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
  catalogFilters?: PropertyFilters;
  onResetFilters?: () => void;
  onWidenBudget?: () => void;
  onExpandArea?: () => void;
  onRelaxFilters?: () => void;
  canWidenBudget?: boolean;
  canExpandArea?: boolean;
  showSearchAndPurpose?: boolean;
  showPropertyList?: boolean;
  compact?: boolean;
  className?: string;
}

export function PropertiesExplorerMap({
  properties: externalProperties,
  catalogFilters,
  onResetFilters,
  onWidenBudget,
  onExpandArea,
  onRelaxFilters,
  canWidenBudget = false,
  canExpandArea = false,
  showSearchAndPurpose = true,
  showPropertyList = true,
  compact = false,
  className,
}: PropertiesExplorerMapProps) {
  const { properties: sourceProperties } = useProperties({
    externalProperties,
    refreshOnFocus: true,
  });
  const [googleFailed, setGoogleFailed] = useState(false);

  const useGoogle = isGoogleMapsConfigured() && !googleFailed;

  const [selectedRegion, setSelectedRegion] = useState<string>("all");
  const [purposeFilter, setPurposeFilter] = useState<"all" | "buy" | "rent">(
    "all"
  );
  const [maxMapPrice, setMaxMapPrice] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [mapZoom, setMapZoom] = useState(4);
  const [saveSearchOpen, setSaveSearchOpen] = useState(false);
  const [drawMode, setDrawMode] = useState(false);
  const [drawingScreenPoints, setDrawingScreenPoints] = useState<
    Array<{ x: number; y: number }>
  >([]);
  const [drawnPolygon, setDrawnPolygon] = useState<Coordinates[] | null>(null);
  const isDrawingRef = useRef(false);
  const drawCanvasRef = useRef<HTMLDivElement | null>(null);

  // Google Maps refs
  const gMapRef = useRef<google.maps.Map | null>(null);
  const gMapsNsRef = useRef<typeof google.maps | null>(null);
  const gOverlaysRef = useRef<Map<string, PricePillOverlayHandle>>(new Map());

  // Fallback Leaflet refs
  const lMapRef = useRef<LeafletMapInstance | null>(null);
  const lLeafletRef = useRef<LeafletModule | null>(null);
  const lMarkersLayerRef = useRef<LeafletNamespace.LayerGroup | null>(null);
  const lMarkerMapRef = useRef<Map<string, LeafletNamespace.Marker>>(new Map());
  const itemRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const prevHighlightedIdsRef = useRef<Set<string>>(new Set());
  const prevFilterSignatureRef = useRef<string | null>(null);
  const prevIdsSignatureRef = useRef<string | null>(null);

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

  const mapPriceOptions = useMemo(
    () =>
      purposeFilter === "rent"
        ? [
            { label: "Any Price", value: null },
            { label: "Up to $15k/mo", value: 15000 },
            { label: "Up to $30k/mo", value: 30000 },
            { label: "Up to $50k/mo", value: 50000 },
          ]
        : [
            { label: "Any Price", value: null },
            { label: "Up to $3M", value: 3000000 },
            { label: "Up to $8M", value: 8000000 },
            { label: "Up to $15M", value: 15000000 },
            { label: "Up to $25M", value: 25000000 },
          ],
    [purposeFilter]
  );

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
      if (showSearchAndPurpose && maxMapPrice !== null) {
        if (prop.price > maxMapPrice) return false;
      }
      if (drawnPolygon && drawnPolygon.length >= 3) {
        const coords = resolvePropertyCoordinates(prop);
        if (!pointInPolygon(coords, drawnPolygon)) return false;
      }
      if (showSearchAndPurpose && searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const matches =
          prop.id.toLowerCase().includes(q) ||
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
    maxMapPrice,
    drawnPolygon,
    searchQuery,
    showSearchAndPurpose,
  ]);

  const propertyByIdMap = useMemo(() => {
    const map = new Map<string, Property>();
    for (const prop of visibleProperties) {
      map.set(prop.id, prop);
    }
    return map;
  }, [visibleProperties]);

  const selectedProperty = useMemo(() => {
    if (!selectedId) return null;
    return visibleProperties.find((prop) => prop.id === selectedId) ?? null;
  }, [selectedId, visibleProperties]);

  const selectedIndex = useMemo(() => {
    if (!selectedProperty) return -1;
    return visibleProperties.findIndex((p) => p.id === selectedProperty.id);
  }, [selectedProperty, visibleProperties]);

  // Keep selected list item scrolled into view inside the rail
  useEffect(() => {
    if (!selectedProperty) return;
    const el = itemRefs.current.get(selectedProperty.id);
    el?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [selectedProperty]);

  const focusPropertyOnMap = useCallback((prop: Property) => {
    setSelectedId(prop.id);
    const coords = resolvePropertyCoordinates(prop);

    if (gMapRef.current) {
      gMapRef.current.panTo({ lat: coords.lat, lng: coords.lng });
      const currentZoom = gMapRef.current.getZoom() ?? 4;
      if (currentZoom < 12) {
        gMapRef.current.setZoom(13);
      }
      return;
    }

    if (lMapRef.current) {
      const targetZoom = Math.max(lMapRef.current.getZoom(), 13);
      lMapRef.current.flyTo([coords.lat, coords.lng], targetZoom, {
        duration: 0.65,
      });
    }
  }, []);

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
      setMapZoom(map.getZoom() ?? 4);
      const zoomListener = map.addListener("zoom_changed", () => {
        setMapZoom(map.getZoom() ?? 4);
      });
      setMapReady(true);

      return () => {
        zoomListener?.remove?.();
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
      setMapZoom(map.getZoom() ?? 4);
      const onZoomEnd = () => {
        setMapZoom(map.getZoom() ?? 4);
      };
      map.on("zoomend", onZoomEnd);
      setMapReady(true);

      return () => {
        map.off("zoomend", onZoomEnd);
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

  // Cluster markers when zoomed far out unless a single property is selected
  const mapClusters = useMemo(
    () =>
      selectedId
        ? visibleProperties.map((prop) => ({
            id: prop.id,
            center: resolvePropertyCoordinates(prop),
            properties: [prop],
            minPriceLabel: formatShortPrice(
              prop.price,
              prop.purpose,
              prop.formattedPrice,
              prop.currency
            ),
          }))
        : clusterPropertiesForZoom(visibleProperties, mapZoom),
    [mapZoom, selectedId, visibleProperties]
  );

  // Rebuild pins & drawn boundary when visibleProperties / zoom / polygon change
  useEffect(() => {
    if (!mapReady) {
      prevFilterSignatureRef.current = null;
      prevIdsSignatureRef.current = null;
      return;
    }

    let rendered = false;

    if (useGoogle && gMapRef.current && gMapsNsRef.current) {
      const map = gMapRef.current;
      const maps = gMapsNsRef.current;

      gOverlaysRef.current.forEach((o) => o.remove());
      gOverlaysRef.current.clear();

      for (const cluster of mapClusters) {
        if (cluster.properties.length === 1) {
          const prop = cluster.properties[0];
          const coords = resolvePropertyCoordinates(prop);
          const isHighlighted =
            prop.id === hoveredId || prop.id === selectedId;

          const overlay = createGooglePricePillOverlay(maps, map, {
            position: coords,
            priceLabel: formatShortPrice(
              prop.price,
              prop.purpose,
              prop.formattedPrice,
              prop.currency
            ),
            tooltip: `${prop.title} • ${prop.location}`,
            active: isHighlighted,
            onHoverChange: (hovered) => {
              setHoveredId(hovered ? prop.id : null);
            },
            onClick: () => focusPropertyOnMap(prop),
          });

          gOverlaysRef.current.set(prop.id, overlay);
        } else {
          const overlay = createGooglePricePillOverlay(maps, map, {
            position: cluster.center,
            priceLabel: `${cluster.properties.length} Homes · ${cluster.minPriceLabel}+`,
            tooltip: `${cluster.properties.length} properties — click to zoom in`,
            active: true,
            onClick: () => fitAllProperties(cluster.properties),
          });
          gOverlaysRef.current.set(cluster.id, overlay);
        }
      }
      rendered = true;
    } else {
      const L = lLeafletRef.current;
      const map = lMapRef.current;
      const layer = lMarkersLayerRef.current;
      if (!L || !map || !layer) return;

      layer.clearLayers();
      lMarkerMapRef.current.clear();

      if (drawnPolygon && drawnPolygon.length >= 3) {
        L.polygon(
          drawnPolygon.map((pt) => [pt.lat, pt.lng] as [number, number]),
          {
            color: "#8a704b",
            weight: 2,
            fillColor: "#8a704b",
            fillOpacity: 0.14,
          }
        ).addTo(layer);
      }

      for (const cluster of mapClusters) {
        if (cluster.properties.length === 1) {
          const prop = cluster.properties[0];
          const coords = resolvePropertyCoordinates(prop);
          const isSelected = prop.id === selectedId;
          const isHighlighted = prop.id === hoveredId || isSelected;

          const marker = L.marker([coords.lat, coords.lng], {
            icon: createPricePillMarkerIcon(L, {
              priceLabel: formatShortPrice(
                prop.price,
                prop.purpose,
                prop.formattedPrice,
                prop.currency
              ),
              active: isHighlighted,
            }),
            zIndexOffset: isSelected ? 600 : isHighlighted ? 500 : 0,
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
          marker.on("click", () => focusPropertyOnMap(prop));

          lMarkerMapRef.current.set(prop.id, marker);
        } else {
          const marker = L.marker([cluster.center.lat, cluster.center.lng], {
            icon: createPricePillMarkerIcon(L, {
              priceLabel: `${cluster.properties.length} Homes · ${cluster.minPriceLabel}+`,
              active: true,
            }),
            zIndexOffset: 550,
          }).addTo(layer);

          marker.bindTooltip(
            `<div style="font-size:11px;font-weight:600;">${cluster.properties.length} Estates Clustered</div><div style="font-size:10px;opacity:0.75;">Click to zoom into this market</div>`,
            {
              direction: "top",
              offset: [0, -34],
              opacity: 0.95,
            }
          );
          marker.on("click", () => fitAllProperties(cluster.properties));
        }
      }
      rendered = true;
    }

    if (!rendered) return;

    const filterSignature = `${activeRegion}|${drawnPolygon ? drawnPolygon.length : 0}|${showSearchAndPurpose ? `${purposeFilter}|${maxMapPrice ?? ""}|${searchQuery.trim()}` : ""}`;
    const idsSignature = visibleProperties.map((p) => p.id).join(",");
    const isInitialFit = prevFilterSignatureRef.current === null;
    const filterChanged = prevFilterSignatureRef.current !== filterSignature;
    const idsChanged = prevIdsSignatureRef.current !== idsSignature;
    const hasSelectedInView =
      Boolean(selectedId) &&
      visibleProperties.some((prop) => prop.id === selectedId);

    if (
      !drawnPolygon &&
      (isInitialFit || filterChanged || (idsChanged && !hasSelectedInView))
    ) {
      fitAllProperties(visibleProperties);
    }

    prevFilterSignatureRef.current = filterSignature;
    prevIdsSignatureRef.current = idsSignature;
    prevHighlightedIdsRef.current = new Set(
      [hoveredId, selectedId].filter((id): id is string => Boolean(id))
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, mapClusters, drawnPolygon, useGoogle]);

  // Update only markers whose highlight state changed (O(1) per hover/select)
  useEffect(() => {
    if (!mapReady) return;

    const nextActive = new Set<string>();
    if (hoveredId) nextActive.add(hoveredId);
    if (selectedId) nextActive.add(selectedId);

    const changedIds = new Set<string>();
    for (const id of prevHighlightedIdsRef.current) {
      if (!nextActive.has(id)) changedIds.add(id);
    }
    for (const id of nextActive) {
      if (!prevHighlightedIdsRef.current.has(id)) changedIds.add(id);
    }
    prevHighlightedIdsRef.current = nextActive;

    if (changedIds.size === 0) return;

    if (useGoogle) {
      for (const id of changedIds) {
        const overlay = gOverlaysRef.current.get(id);
        if (!overlay) continue;
        overlay.setActive(nextActive.has(id));
      }
      return;
    }

    const L = lLeafletRef.current;
    if (!L) return;

    for (const id of changedIds) {
      const marker = lMarkerMapRef.current.get(id);
      const prop = propertyByIdMap.get(id);
      if (!marker || !prop) continue;
      const isSelected = id === selectedId;
      const isHighlighted = nextActive.has(id);
      marker.setIcon(
        createPricePillMarkerIcon(L, {
          priceLabel: formatShortPrice(
            prop.price,
            prop.purpose,
            prop.formattedPrice,
            prop.currency
          ),
          active: isHighlighted,
        })
      );
      marker.setZIndexOffset(isSelected ? 600 : isHighlighted ? 500 : 0);
    }
  }, [mapReady, propertyByIdMap, hoveredId, selectedId, useGoogle]);

  const finishDrawnArea = useCallback((points: Array<{ x: number; y: number }>) => {
    setDrawMode(false);
    isDrawingRef.current = false;
    setDrawingScreenPoints([]);
    if (points.length < 3) return;

    const lMap = lMapRef.current;
    if (lMap) {
      const coords = points.map((pt) => {
        const ll = lMap.containerPointToLatLng([pt.x, pt.y]);
        return { lat: ll.lat, lng: ll.lng };
      });
      setDrawnPolygon(coords);
      return;
    }

    const gMap = gMapRef.current;
    const bounds = gMap?.getBounds();
    const canvas = drawCanvasRef.current;
    if (gMap && bounds && canvas) {
      const rect = canvas.getBoundingClientRect();
      const ne = bounds.getNorthEast();
      const sw = bounds.getSouthWest();
      const coords = points.map((pt) => ({
        lat: ne.lat() - (pt.y / Math.max(rect.height, 1)) * (ne.lat() - sw.lat()),
        lng: sw.lng() + (pt.x / Math.max(rect.width, 1)) * (ne.lng() - sw.lng()),
      }));
      setDrawnPolygon(coords);
    }
  }, []);

  const handleResetLocal = () => {
    setSelectedRegion("all");
    setPurposeFilter("all");
    setMaxMapPrice(null);
    setDrawnPolygon(null);
    setSearchQuery("");
    setSelectedId(null);
    if (visibleProperties.length === 0 && onResetFilters) {
      onResetFilters();
    }
  };

  const handleWidenPrice = () => {
    if (maxMapPrice !== null) {
      const doubled = maxMapPrice * 2;
      const highestPreset =
        purposeFilter === "rent" ? 50000 : 25000000;
      setMaxMapPrice(doubled > highestPreset ? null : doubled);
      return;
    }
    onWidenBudget?.();
  };

  const handleExpandMapArea = () => {
    setSelectedRegion("all");
    setDrawnPolygon(null);
    setSearchQuery("");
    setSelectedId(null);
    onExpandArea?.();
    if (sourceProperties.length > 0) {
      fitAllProperties(sourceProperties);
    }
  };

  const handleRelaxCriteria = () => {
    setPurposeFilter("all");
    setSearchQuery("");
    onRelaxFilters?.();
  };

  const hasLocalBudget = maxMapPrice !== null;
  const hasLocalArea =
    activeRegion !== "all" ||
    Boolean(searchQuery.trim()) ||
    Boolean(drawnPolygon);
  const hasLocalFilters =
    purposeFilter !== "all" || Boolean(searchQuery.trim());

  const showWidenAction = hasLocalBudget || canWidenBudget;
  const showExpandAreaAction =
    hasLocalArea || canExpandArea || sourceProperties.length > 0;
  const showRelaxAction = hasLocalFilters || Boolean(onRelaxFilters);

  const effectiveSaveCriteria = useMemo(
    () => ({
      purpose:
        purposeFilter !== "all"
          ? purposeFilter
          : catalogFilters?.purpose ?? "all",
      propertyType: catalogFilters?.propertyType ?? "all",
      location:
        activeRegion !== "all"
          ? activeRegion
          : catalogFilters?.location && catalogFilters.location !== "all"
            ? catalogFilters.location
            : "",
      searchQuery:
        searchQuery.trim() || catalogFilters?.search?.trim() || undefined,
      maxPrice:
        maxMapPrice ??
        (catalogFilters &&
        catalogFilters.maxBudget <
          (catalogFilters.purpose === "rent" ? 50000 : 50000000)
          ? catalogFilters.maxBudget
          : undefined),
    }),
    [activeRegion, catalogFilters, maxMapPrice, purposeFilter, searchQuery]
  );

  const handleStepProperty = (delta: -1 | 1) => {
    if (visibleProperties.length === 0) return;
    const nextIdx =
      selectedIndex < 0
        ? 0
        : (selectedIndex + delta + visibleProperties.length) %
          visibleProperties.length;
    focusPropertyOnMap(visibleProperties[nextIdx]);
  };

  const emptyOverlay = visibleProperties.length === 0 && (
    <div className="absolute inset-0 z-[450] flex flex-col items-center justify-center bg-background/90 p-6 text-center text-foreground backdrop-blur-sm">
      <div className="max-w-md rounded-[6px] border border-border bg-card p-6 shadow-xl">
        <MapPin className="mx-auto mb-2.5 size-6 text-accent" />
        <p className="font-heading text-xl font-normal text-foreground">
          No estates match this map view
        </p>
        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
          Try widening your price range, expanding the map area, or relaxing
          selected filters to surface matching homes.
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {showWidenAction && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleWidenPrice}
              className="h-8 cursor-pointer gap-1.5 text-xs"
            >
              <TrendingUp className="size-3.5 text-accent" />
              Widen Price Range
            </Button>
          )}
          {showExpandAreaAction && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleExpandMapArea}
              className="h-8 cursor-pointer gap-1.5 text-xs"
            >
              <Expand className="size-3.5 text-accent" />
              Expand Map Area
            </Button>
          )}
          {showRelaxAction && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleRelaxCriteria}
              className="h-8 cursor-pointer gap-1.5 text-xs"
            >
              <SlidersHorizontal className="size-3.5 text-accent" />
              Relax Filters
            </Button>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2 border-t border-border/70 pt-3">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setSaveSearchOpen(true)}
            className="h-8 cursor-pointer gap-1.5 text-xs"
          >
            <Bell className="size-3.5 text-accent" />
            Save Search
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleResetLocal}
            className="h-8 cursor-pointer bg-primary text-xs font-medium text-primary-foreground hover:opacity-90"
          >
            Show All Locations
          </Button>
        </div>
      </div>
    </div>
  );

  const selectedCoords = selectedProperty
    ? resolvePropertyCoordinates(selectedProperty)
    : null;

  return (
    <div
      className={cn(
        "relative isolate z-0 w-full overflow-hidden bg-card",
        compact
          ? "rounded-[4px] border border-border/80"
          : "border-y border-border",
        className
      )}
    >
      {/* Top Location Explorer Toolbar (skipped in compact homepage mode) */}
      {!compact && (
        <div className="border-b border-border">
          <div className="w-full space-y-3 px-5 py-4 sm:px-8 lg:px-14">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              {showSearchAndPurpose ? (
                <div className="flex flex-1 flex-wrap items-center gap-2.5">
                  <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
                    <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Jump to city, state, or estate..."
                      className="h-9 w-full rounded-[4px] border border-border bg-background pr-8 pl-8 text-xs text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        aria-label="Clear location search"
                        className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-muted-foreground hover:text-foreground"
                      >
                        <X className="size-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="inline-flex rounded-[4px] border border-border bg-background p-1">
                    {(["all", "buy", "rent"] as const).map((purpose) => (
                      <button
                        key={purpose}
                        type="button"
                        onClick={() => {
                          setPurposeFilter(purpose);
                          setMaxMapPrice(null);
                        }}
                        className={cn(
                          "cursor-pointer rounded-[3px] px-2.5 py-1 text-xs font-medium transition-colors",
                          purposeFilter === purpose
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground hover:text-foreground"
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

                  <select
                    aria-label="Map maximum price filter"
                    value={maxMapPrice === null ? "" : String(maxMapPrice)}
                    onChange={(e) =>
                      setMaxMapPrice(
                        e.target.value ? Number(e.target.value) : null
                      )
                    }
                    className="h-9 cursor-pointer rounded-[4px] border border-border bg-background px-2.5 text-xs text-foreground focus:border-accent focus:outline-none"
                  >
                    {mapPriceOptions.map((opt) => (
                      <option
                        key={opt.label}
                        value={opt.value === null ? "" : String(opt.value)}
                      >
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="text-xs text-muted-foreground">
                  Select a pinned property to preview details or save this map
                  view.
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2.5 lg:justify-end">
                {drawnPolygon ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setDrawnPolygon(null)}
                    className="h-8 cursor-pointer gap-1.5 border-accent/60 text-xs text-accent"
                  >
                    <X className="size-3.5" />
                    <span>Clear Drawn Area</span>
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant={drawMode ? "primary" : "outline"}
                    onClick={() => setDrawMode((prev) => !prev)}
                    className="h-8 cursor-pointer gap-1.5 text-xs"
                  >
                    <Pencil className="size-3.5" />
                    <span>{drawMode ? "Sketch Boundary..." : "Draw Area"}</span>
                  </Button>
                )}

                <Button
                  type="button"
                  size="sm"
                  onClick={() => setSaveSearchOpen(true)}
                  className="h-8 cursor-pointer gap-1.5 bg-primary text-xs font-medium text-primary-foreground hover:opacity-90"
                >
                  <Bell className="size-3.5" />
                  <span>Save Search</span>
                </Button>

                <Badge
                  variant="outline"
                  className="border-border bg-secondary/60 px-2.5 py-1 text-xs font-medium text-foreground"
                >
                  {visibleProperties.length}{" "}
                  {visibleProperties.length === 1 ? "Property" : "Properties"}{" "}
                  Pinned
                </Badge>

                {visibleProperties.length > 0 && (
                  <div className="inline-flex h-8 items-center overflow-hidden rounded-[4px] border border-border bg-background">
                    <button
                      type="button"
                      onClick={() => handleStepProperty(-1)}
                      aria-label="Previous property location"
                      title="Previous property location"
                      className="flex h-full cursor-pointer items-center justify-center px-2 text-foreground transition-colors hover:bg-secondary"
                    >
                      <ChevronLeft className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedIndex >= 0) {
                          handleStepProperty(1);
                        } else {
                          focusPropertyOnMap(visibleProperties[0]);
                        }
                      }}
                      className="h-full cursor-pointer border-x border-border px-2.5 text-[11px] font-medium text-foreground transition-colors hover:bg-secondary"
                    >
                      {selectedIndex >= 0
                        ? `${selectedIndex + 1} / ${visibleProperties.length}`
                        : "Browse Pins"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStepProperty(1)}
                      aria-label="Next property location"
                      title="Next property location"
                      className="flex h-full cursor-pointer items-center justify-center px-2 text-foreground transition-colors hover:bg-secondary"
                    >
                      <ChevronRight className="size-3.5" />
                    </button>
                  </div>
                )}

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setSelectedId(null);
                    fitAllProperties(visibleProperties);
                  }}
                  className="h-8 cursor-pointer text-xs"
                >
                  <Globe className="mr-1.5 size-3.5 text-muted-foreground" />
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
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-muted-foreground hover:bg-secondary hover:text-foreground"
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
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-muted-foreground hover:bg-secondary hover:text-foreground"
                    )}
                  >
                    {region} ({count})
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Location Rail + Interactive Map Canvas */}
      <div
        className={cn(
          "grid grid-cols-1",
          showPropertyList && "lg:grid-cols-[340px_1fr]"
        )}
      >
        {/* Interactive Locations Browser Rail */}
        {showPropertyList && (
          <aside
            data-lenis-prevent
            aria-label="Pinned property locations"
            className="custom-scrollbar order-2 max-h-[260px] divide-y divide-border overflow-y-auto border-t border-border bg-background/60 lg:order-1 lg:h-[clamp(26rem,58vh,38rem)] lg:max-h-none lg:border-t-0 lg:border-r"
          >
            {visibleProperties.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center p-6 text-center">
                <p className="text-xs font-medium text-foreground">
                  No residences in this view
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Adjust region or search filters to browse pinned sites.
                </p>
              </div>
            ) : (
              visibleProperties.map((prop) => {
                const isSelected = prop.id === selectedProperty?.id;
                const isHovered = prop.id === hoveredId;
                return (
                  <button
                    key={prop.id}
                    ref={(el) => {
                      if (el) {
                        itemRefs.current.set(prop.id, el);
                      } else {
                        itemRefs.current.delete(prop.id);
                      }
                    }}
                    type="button"
                    onClick={() => focusPropertyOnMap(prop)}
                    onMouseEnter={() => setHoveredId(prop.id)}
                    onMouseLeave={() =>
                      setHoveredId((prev) => (prev === prop.id ? null : prev))
                    }
                    className={cn(
                      "flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left transition-colors",
                      isSelected
                        ? "bg-secondary/80"
                        : isHovered
                          ? "bg-secondary/45"
                          : "hover:bg-secondary/30"
                    )}
                  >
                    <div className="relative size-14 shrink-0 overflow-hidden rounded-[2px] border border-border bg-secondary">
                      {prop.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={prop.image}
                          alt={prop.title}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                          <MapPin className="size-4" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-semibold text-foreground">
                          {prop.title}
                        </span>
                        <span className="shrink-0 font-mono text-[11px] font-semibold text-accent">
                          {formatShortPrice(prop.price, prop.purpose)}
                        </span>
                      </div>
                      <p className="flex items-center gap-1 truncate text-[11px] text-muted-foreground">
                        <MapPin className="size-3 shrink-0 text-accent" />
                        <span className="truncate">{prop.location}</span>
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {prop.bhk} BHK · {prop.homeAreaSqM} m²
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </aside>
        )}

        {/* Full Map Canvas + Floating Selected Residence Preview */}
        <div
          className={cn(
            "relative isolate z-0 w-full",
            showPropertyList && "order-1 lg:order-2"
          )}
        >
          {useGoogle ? (
            <GoogleMap
              center={DEFAULT_MAP_CENTER}
              zoom={4}
              scrollWheelZoom={false}
              onMapReady={handleGoogleMapReady}
              onLoadError={() => setGoogleFailed(true)}
              className="h-[clamp(26rem,58vh,38rem)] w-full rounded-none border-0"
            >
              {emptyOverlay}
            </GoogleMap>
          ) : (
            <LeafletMap
              center={DEFAULT_MAP_CENTER}
              zoom={4}
              scrollWheelZoom={false}
              allowLayerToggle={true}
              onMapReady={handleLeafletMapReady}
              className="h-[clamp(26rem,58vh,38rem)] w-full rounded-none border-0"
            >
              {emptyOverlay}
            </LeafletMap>
          )}

          {/* Freehand Boundary Draw Canvas (#6 Draw-on-Map Search) */}
          {drawMode && (
            <div
              ref={drawCanvasRef}
              onPointerDown={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                isDrawingRef.current = true;
                setDrawingScreenPoints([
                  { x: e.clientX - rect.left, y: e.clientY - rect.top },
                ]);
                e.currentTarget.setPointerCapture?.(e.pointerId);
              }}
              onPointerMove={(e) => {
                if (!isDrawingRef.current) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const pt = {
                  x: e.clientX - rect.left,
                  y: e.clientY - rect.top,
                };
                setDrawingScreenPoints((prev) => [...prev, pt]);
              }}
              onPointerUp={() => finishDrawnArea(drawingScreenPoints)}
              className="absolute inset-0 z-[480] cursor-crosshair bg-black/20 select-none"
            >
              <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-white/30 bg-black/75 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md">
                Click and drag on the map to outline your search boundary
              </div>
              {drawingScreenPoints.length > 1 && (
                <svg className="pointer-events-none h-full w-full">
                  <polygon
                    points={drawingScreenPoints
                      .map((p) => `${p.x},${p.y}`)
                      .join(" ")}
                    fill="rgba(138, 112, 75, 0.25)"
                    stroke="#c8a26a"
                    strokeWidth="2.5"
                    strokeDasharray="6 4"
                  />
                </svg>
              )}
            </div>
          )}

          {/* Clean Floating Pin Navigator in Compact Mode */}
          {compact && visibleProperties.length > 0 && (
            <div className="pointer-events-auto absolute top-3 left-3 z-[460] flex items-center gap-1.5">
              <div className="inline-flex h-8 items-center overflow-hidden rounded-[4px] border border-border bg-popover/90 text-popover-foreground shadow-sm backdrop-blur-md">
                <button
                  type="button"
                  onClick={() => handleStepProperty(-1)}
                  aria-label="Previous property location"
                  className="flex h-full cursor-pointer items-center justify-center px-2 transition-colors hover:bg-secondary"
                >
                  <ChevronLeft className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (selectedIndex >= 0) {
                      handleStepProperty(1);
                    } else {
                      focusPropertyOnMap(visibleProperties[0]);
                    }
                  }}
                  className="h-full cursor-pointer border-x border-border px-2.5 text-[11px] font-medium transition-colors hover:bg-secondary"
                >
                  {selectedIndex >= 0
                    ? `${selectedIndex + 1} / ${visibleProperties.length}`
                    : `${visibleProperties.length} Locations`}
                </button>
                <button
                  type="button"
                  onClick={() => handleStepProperty(1)}
                  aria-label="Next property location"
                  className="flex h-full cursor-pointer items-center justify-center px-2 transition-colors hover:bg-secondary"
                >
                  <ChevronRight className="size-3.5" />
                </button>
              </div>

              {selectedProperty && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedId(null);
                    fitAllProperties(visibleProperties);
                  }}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-[4px] border border-border bg-popover/90 px-2.5 text-[11px] font-medium text-popover-foreground shadow-sm backdrop-blur-md transition-colors hover:bg-secondary"
                >
                  <Globe className="size-3.5 text-muted-foreground" />
                  <span>Reset</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setSaveSearchOpen(true)}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[4px] border border-primary bg-primary px-2.5 text-[11px] font-medium text-primary-foreground shadow-sm transition-opacity hover:opacity-90"
              >
                <Bell className="size-3" />
                <span>Save Search</span>
              </button>
            </div>
          )}

          {/* Selected Residence Floating Card */}
          {selectedProperty && selectedCoords && (
            <div className="pointer-events-auto absolute right-3 bottom-3 left-3 z-[460] mx-auto max-w-md overflow-hidden rounded-[4px] border border-border bg-popover/95 text-popover-foreground shadow-xl backdrop-blur-md sm:right-auto sm:bottom-4 sm:left-4">
              <div className="flex items-stretch gap-3 p-3">
                <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-[2px] border border-border bg-secondary">
                  {selectedProperty.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={selectedProperty.image}
                      alt={selectedProperty.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <MapPin className="size-5 text-accent" />
                    </div>
                  )}
                </div>

                <div className="flex min-w-0 flex-1 flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[10px] font-medium tracking-[0.14em] text-accent uppercase">
                        {selectedProperty.purpose === "buy"
                          ? "For Sale"
                          : "For Lease"}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedId(null)}
                        aria-label="Close property preview"
                        className="cursor-pointer rounded-[2px] p-0.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                      >
                        <X className="size-3.5" />
                      </button>
                    </div>

                    <h3 className="truncate font-heading text-lg leading-tight font-medium text-foreground">
                      {selectedProperty.title}
                    </h3>
                    <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-muted-foreground">
                      <MapPin className="size-3 shrink-0 text-accent" />
                      <span className="truncate">
                        {selectedProperty.location}
                      </span>
                    </p>
                  </div>

                  <div className="mt-2 flex items-center justify-between gap-2 border-t border-border/70 pt-2">
                    <span className="text-xs font-semibold text-foreground">
                      {selectedProperty.formattedPrice}
                    </span>

                    <Link
                      href={`/properties/${selectedProperty.id}`}
                      className="inline-flex h-7 items-center gap-1 rounded-[4px] bg-primary px-2.5 text-[11px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
                    >
                      <span>View</span>
                      <ArrowUpRight className="size-3" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <SaveSearchDialog
        open={saveSearchOpen}
        onOpenChange={setSaveSearchOpen}
        defaultCriteria={effectiveSaveCriteria}
        properties={sourceProperties}
      />
    </div>
  );
}

export default PropertiesExplorerMap;
