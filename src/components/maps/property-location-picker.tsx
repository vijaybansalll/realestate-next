"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MotionSpin } from "@/components/motion/primitives";
import {
  Compass,
  Crosshair,
  ExternalLink,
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
  findKnownLocationCoordinates,
  formatCoordinates,
  hasValidCoordinates,
  reverseGeocodeNominatim,
  searchAddressNominatim,
  type GeocodeResult,
} from "@/lib/geo";
import {
  GOOGLE_PIN_SVG_DATA_URL,
  buildGoogleMapsLaunchUrl,
  isGoogleMapsConfigured,
} from "@/lib/google-maps";
import {
  GoogleMap,
  createGooglePinMarker,
  type GooglePinMarkerHandle,
} from "./google-map";
import { GoogleMapsPinDialog } from "./google-maps-pin-dialog";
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
  const isExplicitPin = hasValidCoordinates(latitude, longitude);
  const initialLat = isExplicitPin ? Number(latitude) : DEFAULT_MAP_CENTER.lat;
  const initialLng = isExplicitPin ? Number(longitude) : DEFAULT_MAP_CENTER.lng;
  const initialZoom = isExplicitPin ? 14 : 4;

  const [googleFailed, setGoogleFailed] = useState(false);
  const useGoogle = isGoogleMapsConfigured() && !googleFailed;

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<GeocodeResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isReverseGeocoding, setIsReverseGeocoding] = useState(false);
  const [isLocatingUser, setIsLocatingUser] = useState(false);
  const [suggestedAddress, setSuggestedAddress] = useState<string | null>(null);
  const [latEditingDraft, setLatEditingDraft] = useState<string | null>(null);
  const [lngEditingDraft, setLngEditingDraft] = useState<string | null>(null);
  const [isGooglePickerOpen, setIsGooglePickerOpen] = useState(false);

  // Google Maps refs
  const gMapRef = useRef<google.maps.Map | null>(null);
  const gMarkerRef = useRef<GooglePinMarkerHandle | null>(null);

  // Fallback Leaflet refs
  const lMapRef = useRef<LeafletMapInstance | null>(null);
  const lMarkerRef = useRef<LeafletNamespace.Marker | null>(null);

  const onChangeRef = useRef(onChange);
  const onLocationTextSuggestRef = useRef(onLocationTextSuggest);
  const locationTextRef = useRef(locationText);
  const latestCoordsRef = useRef({ lat: initialLat, lng: initialLng });
  const reverseGeocodeRequestRef = useRef(0);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);
  useEffect(() => {
    onLocationTextSuggestRef.current = onLocationTextSuggest;
  }, [onLocationTextSuggest]);
  useEffect(() => {
    locationTextRef.current = locationText;
  }, [locationText]);
  useEffect(() => {
    latestCoordsRef.current = { lat: initialLat, lng: initialLng };
  }, [initialLat, initialLng]);

  const commitCoords = useCallback((lat: number, lng: number) => {
    const roundedLat = Number(lat.toFixed(6));
    const roundedLng = Number(lng.toFixed(6));
    setLatEditingDraft(null);
    setLngEditingDraft(null);
    onChangeRef.current({ latitude: roundedLat, longitude: roundedLng });

    const requestId = ++reverseGeocodeRequestRef.current;
    if (onLocationTextSuggestRef.current) {
      void reverseGeocodeNominatim(roundedLat, roundedLng)
        .then((suggested) => {
          if (!suggested || requestId !== reverseGeocodeRequestRef.current) {
            return;
          }
          setSuggestedAddress(suggested);
          if (!locationTextRef.current?.trim()) {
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
      const start = latestCoordsRef.current;
      map.setCenter({ lat: start.lat, lng: start.lng });

      const marker = createGooglePinMarker(maps, map, {
        position: { lat: start.lat, lng: start.lng },
        draggable: true,
        iconUrl: GOOGLE_PIN_SVG_DATA_URL,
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
      const start = latestCoordsRef.current;
      map.setView([start.lat, start.lng], map.getZoom(), { animate: false });

      const marker = L.marker([start.lat, start.lng], {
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
      if (results.length === 0) {
        const known = findKnownLocationCoordinates(q);
        if (known) {
          commitCoords(known.lat, known.lng);
          moveMarkerAndView(known.lat, known.lng, 13);
          setSearchResults([]);
          toast.info("Centered on region", {
            description:
              "Click anywhere on the map or drag the pin to refine the exact property spot.",
          });
          return;
        }
        setSearchResults([]);
        toast.info("No matching locations found", {
          description:
            "Try a broader city or neighborhood name, then click the map to drop the exact pin.",
        });
      } else if (results.length === 1) {
        const first = results[0];
        commitCoords(first.lat, first.lng);
        if (!locationTextRef.current?.trim()) {
          onLocationTextSuggestRef.current?.(first.displayName);
        } else {
          setSuggestedAddress(first.displayName);
        }
        moveMarkerAndView(first.lat, first.lng, 15);
        setSearchResults([]);
      } else {
        setSearchResults(results);
      }
    } catch {
      const known = findKnownLocationCoordinates(q);
      if (known) {
        commitCoords(known.lat, known.lng);
        moveMarkerAndView(known.lat, known.lng, 13);
        setSearchResults([]);
        toast.info("Centered on region", {
          description:
            "Live street search is offline. Drag the pin or click the map to fine-tune.",
        });
      } else {
        toast.error("Location search unavailable", {
          description:
            "Could not reach address lookup. You can still click or drag the pin directly on the map.",
        });
      }
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectResult = (result: GeocodeResult) => {
    commitCoords(result.lat, result.lng);
    if (!locationTextRef.current?.trim()) {
      onLocationTextSuggestRef.current?.(result.displayName);
    } else {
      setSuggestedAddress(result.displayName);
    }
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
      <div className="pointer-events-none absolute top-3 left-3 z-400 flex max-w-[calc(100%-6.5rem)] items-center gap-1.5 rounded-full border border-border bg-popover/95 px-3 py-1.5 text-[11px] font-medium text-popover-foreground shadow-md backdrop-blur-md">
        <Crosshair className="size-3.5 shrink-0 text-accent" />
        <span className="truncate">
          Click anywhere or drag pin to pinpoint exact location
        </span>
      </div>

      {/* Bottom-left Live Coordinate Badge */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-400 flex flex-wrap items-center gap-1.5">
        <Badge className="border border-border bg-popover/95 px-2.5 py-1 font-mono text-[11px] font-medium text-popover-foreground shadow-md backdrop-blur-md">
          {isExplicitPin
            ? formatCoordinates(initialLat, initialLng)
            : "Default preview - click map to pinpoint"}
        </Badge>
        {!useGoogle && (
          <Badge className="border border-border bg-popover/95 px-2 py-1 text-[10px] font-normal text-muted-foreground backdrop-blur-md">
            OpenStreetMap
          </Badge>
        )}
      </div>
    </>
  );

  return (
    <div className="relative isolate z-0 space-y-4">
      {/* Search & Quick Tools */}
      <div className="space-y-2">
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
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
              className="h-9 pl-8 text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isSearching}
              onClick={() => runAddressSearch(searchQuery)}
              className="h-9 cursor-pointer text-xs"
            >
              {isSearching ? (
                <MotionSpin className="mr-1.5">
                  <Loader2 className="size-3.5" />
                </MotionSpin>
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
                className="h-9 cursor-pointer border-accent/40 text-xs text-accent hover:bg-accent/10"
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
              className="h-9 cursor-pointer text-xs"
            >
              {isLocatingUser ? (
                <MotionSpin className="mr-1.5">
                  <Loader2 className="size-3.5" />
                </MotionSpin>
              ) : (
                <Navigation className="mr-1.5 size-3.5" />
              )}
              My Location
            </Button>

            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => moveMarkerAndView(initialLat, initialLng, 15)}
              title="Center map on current pin"
              className="h-9 cursor-pointer text-xs"
            >
              <Compass className="mr-1.5 size-3.5 text-accent" />
              Focus Pin
            </Button>

            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                if (!useGoogle) {
                  const launchUrl = buildGoogleMapsLaunchUrl(
                    isExplicitPin
                      ? { lat: initialLat, lng: initialLng }
                      : undefined,
                    locationText
                  );
                  window.open(launchUrl, "_blank", "noopener,noreferrer");
                }
                setIsGooglePickerOpen(true);
              }}
              title="Open Google Maps to pick and sync pin location"
              className="h-9 cursor-pointer border-accent/50 text-xs font-medium text-foreground hover:bg-accent/10"
            >
              <ExternalLink className="mr-1.5 size-3.5 text-accent" />
              Google Maps
            </Button>
          </div>
        </div>

        {/* Geocode Dropdown Results */}
        {searchResults.length > 0 && (
          <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-popover shadow-lg">
            {searchResults.map((res, idx) => (
              <button
                key={`${res.lat}-${res.lng}-${idx}`}
                type="button"
                onClick={() => handleSelectResult(res)}
                className="flex w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-left text-xs transition-colors hover:bg-secondary"
              >
                <span className="flex items-center gap-2 text-popover-foreground">
                  <MapPin className="size-3.5 shrink-0 text-accent" />
                  <span className="line-clamp-1">{res.displayName}</span>
                </span>
                <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                  {res.lat.toFixed(4)}, {res.lng.toFixed(4)}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Interactive pin-point map */}
      {useGoogle ? (
        <GoogleMap
          center={{ lat: initialLat, lng: initialLng }}
          zoom={initialZoom}
          scrollWheelZoom={true}
          onMapReady={handleGoogleMapReady}
          onLoadError={() => setGoogleFailed(true)}
          className="h-85 sm:h-95"
        >
          {mapOverlays}
        </GoogleMap>
      ) : (
        <LeafletMap
          center={{ lat: initialLat, lng: initialLng }}
          zoom={initialZoom}
          scrollWheelZoom={true}
          allowLayerToggle={true}
          onMapReady={handleLeafletMapReady}
          className="h-85 sm:h-95"
        >
          {mapOverlays}
        </LeafletMap>
      )}

      {/* Manual Coordinate Fields + Reverse Geocode Helper */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-secondary/40 p-3.5 sm:grid-cols-3 sm:items-end">
        <div className="space-y-1">
          <Label
            htmlFor="property-latitude"
            className="text-[11px] font-medium text-muted-foreground"
          >
            Latitude
          </Label>
          <Input
            id="property-latitude"
            type="text"
            inputMode="decimal"
            value={latEditingDraft ?? String(initialLat)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                e.currentTarget.blur();
              }
            }}
            onChange={(e) => {
              const raw = e.target.value;
              setLatEditingDraft(raw);
              if (raw.trim() === "" || raw === "-" || raw.endsWith(".")) {
                return;
              }
              const val = Number(raw);
              if (Number.isFinite(val) && val >= -90 && val <= 90) {
                onChangeRef.current({
                  latitude: Number(val.toFixed(6)),
                  longitude: initialLng,
                });
                moveMarkerAndView(val, initialLng);
              }
            }}
            onBlur={() => {
              if (latEditingDraft !== null) {
                const val = Number(latEditingDraft);
                if (
                  Number.isFinite(val) &&
                  val >= -90 &&
                  val <= 90 &&
                  !(val === 0 && initialLng === 0)
                ) {
                  commitCoords(val, initialLng);
                } else {
                  setLatEditingDraft(null);
                }
              }
            }}
            className="h-8 font-mono text-xs"
          />
        </div>

        <div className="space-y-1">
          <Label
            htmlFor="property-longitude"
            className="text-[11px] font-medium text-muted-foreground"
          >
            Longitude
          </Label>
          <Input
            id="property-longitude"
            type="text"
            inputMode="decimal"
            value={lngEditingDraft ?? String(initialLng)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                e.currentTarget.blur();
              }
            }}
            onChange={(e) => {
              const raw = e.target.value;
              setLngEditingDraft(raw);
              if (raw.trim() === "" || raw === "-" || raw.endsWith(".")) {
                return;
              }
              const val = Number(raw);
              if (Number.isFinite(val) && val >= -180 && val <= 180) {
                onChangeRef.current({
                  latitude: initialLat,
                  longitude: Number(val.toFixed(6)),
                });
                moveMarkerAndView(initialLat, val);
              }
            }}
            onBlur={() => {
              if (lngEditingDraft !== null) {
                const val = Number(lngEditingDraft);
                if (
                  Number.isFinite(val) &&
                  val >= -180 &&
                  val <= 180 &&
                  !(initialLat === 0 && val === 0)
                ) {
                  commitCoords(initialLat, val);
                } else {
                  setLngEditingDraft(null);
                }
              }
            }}
            className="h-8 font-mono text-xs"
          />
        </div>

        {onLocationTextSuggest && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={isReverseGeocoding}
            onClick={handleReverseGeocode}
            className="h-8 cursor-pointer text-xs"
          >
            {isReverseGeocoding ? (
              <MotionSpin className="mr-1.5"><Loader2 className="size-3.5" /></MotionSpin>
            ) : (
              <Sparkles className="mr-1.5 size-3.5 text-accent" />
            )}
            Fill Address from Pin
          </Button>
        )}
      </div>

      {suggestedAddress &&
        onLocationTextSuggest &&
        locationText?.trim() &&
        suggestedAddress.toLowerCase() !==
          locationText.trim().toLowerCase() && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2 text-xs">
            <span className="text-muted-foreground">
              Pin area detected:{" "}
              <strong className="font-medium text-foreground">
                {suggestedAddress}
              </strong>
            </span>
            <button
              type="button"
              onClick={() => {
                onLocationTextSuggest(suggestedAddress);
                setSuggestedAddress(null);
              }}
              className="cursor-pointer font-medium text-accent underline underline-offset-4 hover:text-foreground"
            >
              Use this location label
            </button>
          </div>
        )}

      {isGooglePickerOpen && (
        <GoogleMapsPinDialog
          key={`gmaps-${initialLat}-${initialLng}`}
          open={isGooglePickerOpen}
          onClose={() => setIsGooglePickerOpen(false)}
          initialCoords={{ lat: initialLat, lng: initialLng }}
          locationText={locationText}
          hasInteractiveApiKey={useGoogle}
          onApplyPin={(pin) => {
            commitCoords(pin.lat, pin.lng);
            moveMarkerAndView(pin.lat, pin.lng, 16);
            if (pin.label && !locationTextRef.current?.trim()) {
              onLocationTextSuggestRef.current?.(pin.label);
            }
            toast.success("Pinned from Google Maps", {
              description: `${formatCoordinates(pin.lat, pin.lng)} applied to property.`,
            });
          }}
        />
      )}
    </div>
  );
}

export default PropertyLocationPicker;
