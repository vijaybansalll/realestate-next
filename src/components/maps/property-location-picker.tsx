"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Crosshair,
  Loader2,
  MapPin,
  Navigation,
  Search,
  Sparkles,
} from "lucide-react";
import type * as LeafletNamespace from "leaflet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/sonner";
import {
  DEFAULT_MAP_CENTER,
  formatCoordinates,
  hasValidCoordinates,
  reverseGeocodeNominatim,
  searchAddressNominatim,
  type GeocodeResult,
} from "@/lib/geo";
import { GOOGLE_PIN_SVG_DATA_URL } from "@/lib/google-maps";
import { GoogleMap } from "./google-map";
import {
  LeafletMap,
  createPinMarkerIcon,
  type LeafletMapInstance,
  type LeafletModule,
} from "./leaflet-map";

export interface PropertyLocationPickerProps {
  latitude?: number;
  longitude?: number;
  locationText?: string;
  onChange: (coords: { latitude: number; longitude: number }) => void;
  onLocationTextSuggest?: (suggestedLocation: string) => void;
}

export function PropertyLocationPicker({
  latitude,
  longitude,
  locationText,
  onChange,
  onLocationTextSuggest,
}: PropertyLocationPickerProps) {
  const initialLat = hasValidCoordinates(latitude, longitude)
    ? Number(latitude)
    : DEFAULT_MAP_CENTER.lat;
  const initialLng = hasValidCoordinates(latitude, longitude)
    ? Number(longitude)
    : DEFAULT_MAP_CENTER.lng;

  const useGoogle = false;

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<GeocodeResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isReverseGeocoding, setIsReverseGeocoding] = useState(false);
  const [isLocatingUser, setIsLocatingUser] = useState(false);

  // Google Maps refs
  const gMapRef = useRef<google.maps.Map | null>(null);
  const gMarkerRef = useRef<google.maps.Marker | null>(null);

  // Fallback Leaflet refs
  const lMapRef = useRef<LeafletMapInstance | null>(null);
  const lMarkerRef = useRef<LeafletNamespace.Marker | null>(null);

  const onChangeRef = useRef(onChange);
  const onLocationTextSuggestRef = useRef(onLocationTextSuggest);
  const reverseGeocodeRequestRef = useRef(0);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);
  useEffect(() => {
    onLocationTextSuggestRef.current = onLocationTextSuggest;
  }, [onLocationTextSuggest]);

  const commitCoords = useCallback((lat: number, lng: number) => {
    const roundedLat = Number(lat.toFixed(6));
    const roundedLng = Number(lng.toFixed(6));
    onChangeRef.current({ latitude: roundedLat, longitude: roundedLng });

    const requestId = ++reverseGeocodeRequestRef.current;
    if (onLocationTextSuggestRef.current) {
      void reverseGeocodeNominatim(roundedLat, roundedLng)
        .then((suggested) => {
          if (
            suggested &&
            requestId === reverseGeocodeRequestRef.current
          ) {
            onLocationTextSuggestRef.current?.(suggested);
          }
        })
        .catch(() => {
          // Keep the coordinates even if address lookup is unavailable.
        });
    }
  }, []);

  const moveMarkerAndView = useCallback(
    (lat: number, lng: number, zoomLevel?: number) => {
      if (gMapRef.current && gMarkerRef.current) {
        gMarkerRef.current.setPosition({ lat, lng });
        gMapRef.current.panTo({ lat, lng });
        if (zoomLevel !== undefined) {
          gMapRef.current.setZoom(zoomLevel);
        }
        return;
      }

      if (lMarkerRef.current) {
        lMarkerRef.current.setLatLng([lat, lng]);
      }
      if (lMapRef.current) {
        if (zoomLevel !== undefined) {
          lMapRef.current.flyTo([lat, lng], zoomLevel, { duration: 0.7 });
        } else {
          lMapRef.current.panTo([lat, lng], { animate: true });
        }
      }
    },
    []
  );

  // Sync external coordinate changes (e.g. edit mode load or manual lat/lng typing)
  useEffect(() => {
    if (!hasValidCoordinates(latitude, longitude)) return;
    const lat = Number(latitude);
    const lng = Number(longitude);

    if (gMarkerRef.current && gMapRef.current) {
      const pos = gMarkerRef.current.getPosition();
      if (
        !pos ||
        Math.abs(pos.lat() - lat) > 0.00001 ||
        Math.abs(pos.lng() - lng) > 0.00001
      ) {
        gMarkerRef.current.setPosition({ lat, lng });
        gMapRef.current.panTo({ lat, lng });
      }
    }

    if (lMarkerRef.current && lMapRef.current) {
      const current = lMarkerRef.current.getLatLng();
      if (
        Math.abs(current.lat - lat) > 0.00001 ||
        Math.abs(current.lng - lng) > 0.00001
      ) {
        lMarkerRef.current.setLatLng([lat, lng]);
        lMapRef.current.panTo([lat, lng], { animate: true });
      }
    }
  }, [latitude, longitude]);

  const handleGoogleMapReady = useCallback(
    ({ maps, map }: { maps: typeof google.maps; map: google.maps.Map }) => {
      gMapRef.current = map;

      const marker = new maps.Marker({
        position: { lat: initialLat, lng: initialLng },
        map,
        draggable: true,
        icon: {
          url: GOOGLE_PIN_SVG_DATA_URL,
          scaledSize: new maps.Size(34, 42),
          anchor: new maps.Point(17, 40),
        },
      });

      const dragListener = marker.addListener("dragend", () => {
        const pos = marker.getPosition();
        if (pos) {
          commitCoords(pos.lat(), pos.lng());
        }
      });

      const clickListener = map.addListener(
        "click",
        (e: google.maps.MapMouseEvent) => {
          if (!e.latLng) return;
          const lat = e.latLng.lat();
          const lng = e.latLng.lng();
          marker.setPosition({ lat, lng });
          commitCoords(lat, lng);
        }
      );

      gMarkerRef.current = marker;

      return () => {
        dragListener.remove();
        clickListener.remove();
        marker.setMap(null);
        gMarkerRef.current = null;
        gMapRef.current = null;
      };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const handleLeafletMapReady = useCallback(
    ({ L, map }: { L: LeafletModule; map: LeafletMapInstance }) => {
      lMapRef.current = map;

      const marker = L.marker([initialLat, initialLng], {
        draggable: true,
        icon: createPinMarkerIcon(L, { pulsing: true }),
      }).addTo(map);

      marker.on("dragend", () => {
        const pos = marker.getLatLng();
        commitCoords(pos.lat, pos.lng);
      });

      const handleMapClick = (e: LeafletNamespace.LeafletMouseEvent) => {
        const { lat, lng } = e.latlng;
        marker.setLatLng([lat, lng]);
        commitCoords(lat, lng);
      };

      map.on("click", handleMapClick);
      lMarkerRef.current = marker;

      return () => {
        map.off("click", handleMapClick);
        marker.remove();
        lMarkerRef.current = null;
        lMapRef.current = null;
      };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const runAddressSearch = async (queryToRun: string) => {
    const q = queryToRun.trim();
    if (!q) {
      toast.info("Enter an address or city", {
        description: "Type a neighborhood, street, or city to center the map.",
      });
      return;
    }

    setIsSearching(true);
    try {
      const results = await searchAddressNominatim(q);
      setSearchResults(results);
      if (results.length === 0) {
        toast.info("No matching locations found", {
          description:
            "Try a broader city or neighborhood name, then click the map to drop the exact pin.",
        });
      } else if (results.length === 1) {
        const first = results[0];
        commitCoords(first.lat, first.lng);
        onLocationTextSuggestRef.current?.(first.displayName);
        moveMarkerAndView(first.lat, first.lng, 15);
        setSearchResults([]);
      }
    } catch {
      toast.error("Location search unavailable", {
        description:
          "Could not reach address lookup. You can still click or drag the pin directly on the map.",
      });
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectResult = (result: GeocodeResult) => {
    commitCoords(result.lat, result.lng);
    onLocationTextSuggestRef.current?.(result.displayName);
    moveMarkerAndView(result.lat, result.lng, 15);
    setSearchResults([]);
    setSearchQuery(result.displayName);
  };

  const handleReverseGeocode = async () => {
    if (!onLocationTextSuggest) return;
    setIsReverseGeocoding(true);
    try {
      const suggested = await reverseGeocodeNominatim(initialLat, initialLng);
      if (suggested) {
        onLocationTextSuggest(suggested);
        toast.success("Location address updated from pin", {
          description: suggested,
        });
      } else {
        toast.info("Could not resolve street label for this pin");
      }
    } catch {
      toast.error("Reverse lookup unavailable");
    } finally {
      setIsReverseGeocoding(false);
    }
  };

  const handleUseCurrentLocation = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      toast.error("Geolocation is not supported in this browser");
      return;
    }
    setIsLocatingUser(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        commitCoords(lat, lng);
        moveMarkerAndView(lat, lng, 16);
        setIsLocatingUser(false);
        toast.success("Pinned to your current location");
      },
      () => {
        setIsLocatingUser(false);
        toast.error("Unable to access current location", {
          description: "Please grant location permission or pin manually.",
        });
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const mapOverlays = (
    <>
      {/* Top-left Instruction Pill */}
      <div className="pointer-events-none absolute top-3 left-3 z-[400] flex max-w-[calc(100%-6.5rem)] items-center gap-1.5 rounded-full border border-neutral-200/90 bg-white/90 px-3 py-1.5 text-[11px] font-medium text-neutral-700 shadow-md backdrop-blur-md dark:border-neutral-700/80 dark:bg-neutral-900/90 dark:text-neutral-200">
        <Crosshair className="size-3.5 shrink-0 text-amber-500" />
        <span className="truncate">
          Click anywhere or drag pin to pinpoint exact location
        </span>
      </div>

      {/* Bottom-left Live Coordinate Badge */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-[400] flex flex-wrap items-center gap-1.5">
        <Badge className="border border-amber-500/40 bg-neutral-950/85 px-2.5 py-1 font-mono text-[11px] font-medium text-amber-300 shadow-md backdrop-blur-md">
          {formatCoordinates(initialLat, initialLng)}
        </Badge>
        {!useGoogle && (
          <Badge className="border border-neutral-700/80 bg-neutral-950/80 px-2 py-1 text-[10px] font-normal text-neutral-300 backdrop-blur-md">
            OpenStreetMap
          </Badge>
        )}
      </div>
    </>
  );

  return (
    <div className="space-y-4">
      {/* Search & Quick Tools */}
      <div className="space-y-2">
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-neutral-400" />
            <Input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  runAddressSearch(searchQuery);
                }
              }}
              placeholder="Search address, street, or city to move pin..."
              className="h-9 border-neutral-200 bg-white pl-8 text-xs text-neutral-900 placeholder:text-neutral-400 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-100 dark:placeholder:text-neutral-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isSearching}
              onClick={() => runAddressSearch(searchQuery)}
              className="h-9 cursor-pointer border-neutral-200 text-xs dark:border-neutral-800"
            >
              {isSearching ? (
                <Loader2 className="mr-1.5 size-3.5 animate-spin" />
              ) : (
                <Search className="mr-1.5 size-3.5" />
              )}
              Find
            </Button>

            {locationText?.trim() && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isSearching}
                onClick={() => {
                  setSearchQuery(locationText.trim());
                  runAddressSearch(locationText.trim());
                }}
                className="h-9 cursor-pointer border-amber-500/30 bg-amber-500/10 text-xs text-amber-700 hover:bg-amber-500/20 dark:border-amber-400/30 dark:text-amber-300"
              >
                <MapPin className="mr-1.5 size-3.5" />
                Locate Entered City
              </Button>
            )}

            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isLocatingUser}
              onClick={handleUseCurrentLocation}
              title="Use my current location"
              className="h-9 cursor-pointer border-neutral-200 text-xs dark:border-neutral-800"
            >
              {isLocatingUser ? (
                <Loader2 className="mr-1.5 size-3.5 animate-spin" />
              ) : (
                <Navigation className="mr-1.5 size-3.5" />
              )}
              My Location
            </Button>
          </div>
        </div>

        {/* Geocode Dropdown Results */}
        {searchResults.length > 0 && (
          <div className="divide-y divide-neutral-200 overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-lg dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-950">
            {searchResults.map((res, idx) => (
              <button
                key={`${res.lat}-${res.lng}-${idx}`}
                type="button"
                onClick={() => handleSelectResult(res)}
                className="flex w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-left text-xs transition-colors hover:bg-neutral-100 dark:hover:bg-neutral-900"
              >
                <span className="flex items-center gap-2 text-neutral-800 dark:text-neutral-200">
                  <MapPin className="size-3.5 shrink-0 text-amber-500" />
                  <span className="line-clamp-1">{res.displayName}</span>
                </span>
                <span className="shrink-0 font-mono text-[10px] text-neutral-500">
                  {res.lat.toFixed(4)}, {res.lng.toFixed(4)}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Interactive OpenStreetMap pin-point map */}
      {useGoogle ? (
        <GoogleMap
          center={{ lat: initialLat, lng: initialLng }}
          zoom={14}
          scrollWheelZoom={true}
          onMapReady={handleGoogleMapReady}
          className="h-[340px] sm:h-[380px]"
        >
          {mapOverlays}
        </GoogleMap>
      ) : (
        <LeafletMap
          center={{ lat: initialLat, lng: initialLng }}
          zoom={14}
          scrollWheelZoom={true}
          onMapReady={handleLeafletMapReady}
          className="h-[340px] sm:h-[380px]"
        >
          {mapOverlays}
        </LeafletMap>
      )}

      {/* Manual Coordinate Fields + Reverse Geocode Helper */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-neutral-200/80 bg-neutral-50/70 p-3.5 sm:grid-cols-3 sm:items-end dark:border-neutral-800/80 dark:bg-neutral-950/50">
        <div className="space-y-1">
          <Label
            htmlFor="property-latitude"
            className="text-[11px] font-medium text-neutral-600 dark:text-neutral-400"
          >
            Latitude
          </Label>
          <Input
            id="property-latitude"
            type="number"
            step="any"
            min={-90}
            max={90}
            value={initialLat}
            onChange={(e) => {
              const val = Number(e.target.value);
              if (Number.isFinite(val) && val >= -90 && val <= 90) {
                commitCoords(val, initialLng);
                moveMarkerAndView(val, initialLng);
              }
            }}
            className="h-8 border-neutral-200 bg-white font-mono text-xs text-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100"
          />
        </div>

        <div className="space-y-1">
          <Label
            htmlFor="property-longitude"
            className="text-[11px] font-medium text-neutral-600 dark:text-neutral-400"
          >
            Longitude
          </Label>
          <Input
            id="property-longitude"
            type="number"
            step="any"
            min={-180}
            max={180}
            value={initialLng}
            onChange={(e) => {
              const val = Number(e.target.value);
              if (Number.isFinite(val) && val >= -180 && val <= 180) {
                commitCoords(initialLat, val);
                moveMarkerAndView(initialLat, val);
              }
            }}
            className="h-8 border-neutral-200 bg-white font-mono text-xs text-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100"
          />
        </div>

        {onLocationTextSuggest && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={isReverseGeocoding}
            onClick={handleReverseGeocode}
            className="h-8 cursor-pointer border-neutral-200 bg-white text-xs text-neutral-700 hover:bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
          >
            {isReverseGeocoding ? (
              <Loader2 className="mr-1.5 size-3.5 animate-spin" />
            ) : (
              <Sparkles className="mr-1.5 size-3.5 text-amber-500" />
            )}
            Fill Address from Pin
          </Button>
        )}
      </div>
    </div>
  );
}

export default PropertyLocationPicker;
