"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Compass, ExternalLink, MapPin } from "lucide-react";
import type * as LeafletNamespace from "leaflet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  buildGoogleMapsUrl,
  formatCoordinates,
  resolvePropertyCoordinates,
} from "@/lib/geo";
import {
  GOOGLE_PIN_SVG_DATA_URL,
  isGoogleMapsConfigured,
} from "@/lib/google-maps";
import { fetchPropertyById, subscribeToProperties } from "@/lib/supabase";
import type { Property } from "@/types";
import { GoogleMap } from "./google-map";
import {
  LeafletMap,
  createPinMarkerIcon,
  escapeHtml,
  type LeafletMapInstance,
  type LeafletModule,
} from "./leaflet-map";

export interface PropertyDetailMapProps {
  property: Property;
}

export function PropertyDetailMap({ property }: PropertyDetailMapProps) {
  const [syncedProperty, setSyncedProperty] = useState<Property | null>(null);
  const [googleFailed, setGoogleFailed] = useState(false);
  const [shouldMountMap, setShouldMountMap] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const liveProperty =
    syncedProperty && syncedProperty.id === property.id
      ? syncedProperty
      : property;
  const coords = resolvePropertyCoordinates(liveProperty);
  const useGoogleJs = isGoogleMapsConfigured() && !googleFailed;

  const gMapRef = useRef<google.maps.Map | null>(null);
  const gMarkerRef = useRef<google.maps.Marker | null>(null);
  const gInfoWindowRef = useRef<google.maps.InfoWindow | null>(null);

  const lMapRef = useRef<LeafletMapInstance | null>(null);
  const lMarkerRef = useRef<LeafletNamespace.Marker | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      const t = setTimeout(() => setShouldMountMap(true), 0);
      return () => clearTimeout(t);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShouldMountMap(true);
          observer.disconnect();
        }
      },
      { rootMargin: "500px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let isMounted = true;
    fetchPropertyById(property.id).then((res) => {
      if (isMounted && res.data) {
        setSyncedProperty(res.data);
      }
    });

    const unsubscribe = subscribeToProperties((list) => {
      const updated = list.find((item) => item.id === property.id);
      if (isMounted && updated) {
        setSyncedProperty(updated);
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [property.id]);

  // Keep map marker in sync if live property coordinates update
  useEffect(() => {
    if (gMarkerRef.current && gMapRef.current) {
      gMarkerRef.current.setPosition({ lat: coords.lat, lng: coords.lng });
      gMapRef.current.setCenter({ lat: coords.lat, lng: coords.lng });
    }
    if (lMarkerRef.current && lMapRef.current) {
      lMarkerRef.current.setLatLng([coords.lat, coords.lng]);
      lMapRef.current.panTo([coords.lat, coords.lng], { animate: true });
    }
  }, [coords.lat, coords.lng]);

  const buildPopupHtml = useCallback(
    (prop: Property, lat: number, lng: number) => {
      const safeTitle = escapeHtml(prop.title);
      const safeLocation = escapeHtml(prop.location);
      const safePrice = escapeHtml(prop.formattedPrice);
      const safeImg = escapeHtml(prop.image || "");

      return `
      <div style="width:240px;overflow:hidden;background:#FBFAF7;color:#242321;">
        ${
          safeImg
            ? `<div style="position:relative;height:112px;width:100%;overflow:hidden;">
                <img src="${safeImg}" alt="${safeTitle}" style="width:100%;height:100%;object-fit:cover;display:block;" />
                <span style="position:absolute;bottom:8px;left:8px;padding:2px 8px;border-radius:3px;background:#242321;color:#FBFAF7;font-size:11px;font-weight:600;border:1px solid rgba(138,112,75,0.5);">
                  ${safePrice}
                </span>
              </div>`
            : ""
        }
        <div style="padding:10px 12px 12px;">
          <p style="margin:0;font-size:13px;font-weight:600;line-height:1.3;color:#242321;">${safeTitle}</p>
          <p style="margin:4px 0 0;font-size:11px;color:#716D66;">${safeLocation}</p>
          <p style="margin:6px 0 0;font-family:monospace;font-size:10px;color:#8A704B;">${formatCoordinates(lat, lng)}</p>
        </div>
      </div>
    `;
    },
    []
  );

  const handleGoogleMapReady = useCallback(
    ({ maps, map }: { maps: typeof google.maps; map: google.maps.Map }) => {
      gMapRef.current = map;

      const marker = new maps.Marker({
        position: { lat: coords.lat, lng: coords.lng },
        map,
        icon: {
          url: GOOGLE_PIN_SVG_DATA_URL,
          scaledSize: new maps.Size(34, 42),
          anchor: new maps.Point(17, 40),
        },
        title: liveProperty.title,
      });

      const infoWindow = new maps.InfoWindow({
        content: buildPopupHtml(liveProperty, coords.lat, coords.lng),
      });

      const clickListener = marker.addListener("click", () => {
        infoWindow.open({ anchor: marker, map });
      });

      gMarkerRef.current = marker;
      gInfoWindowRef.current = infoWindow;

      return () => {
        clickListener.remove();
        infoWindow.close();
        marker.setMap(null);
        gMarkerRef.current = null;
        gInfoWindowRef.current = null;
        gMapRef.current = null;
      };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const handleLeafletMapReady = useCallback(
    ({ L, map }: { L: LeafletModule; map: LeafletMapInstance }) => {
      lMapRef.current = map;

      const marker = L.marker([coords.lat, coords.lng], {
        icon: createPinMarkerIcon(L, {
          pulsing: true,
          label: liveProperty.formattedPrice,
        }),
      }).addTo(map);

      marker.bindPopup(buildPopupHtml(liveProperty, coords.lat, coords.lng), {
        maxWidth: 260,
      });

      lMarkerRef.current = marker;

      return () => {
        marker.remove();
        lMarkerRef.current = null;
        lMapRef.current = null;
      };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const handleRecenter = () => {
    if (gMapRef.current && gMarkerRef.current) {
      gMapRef.current.panTo({ lat: coords.lat, lng: coords.lng });
      gMapRef.current.setZoom(15);
      gInfoWindowRef.current?.open({
        anchor: gMarkerRef.current,
        map: gMapRef.current,
      });
      return;
    }

    if (lMapRef.current && lMarkerRef.current) {
      lMapRef.current.flyTo([coords.lat, coords.lng], 15, { duration: 0.65 });
      lMarkerRef.current.openPopup();
    }
  };

  return (
    <div ref={containerRef} className="relative isolate z-0 space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-border/70 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="flex items-center gap-2 font-heading text-2xl font-normal tracking-tight text-foreground sm:text-3xl">
              <MapPin className="size-4 text-accent" />
              Exact Property Location
            </h2>
            <Badge
              variant="outline"
              className="border-border font-mono text-[11px] text-muted-foreground"
            >
              {formatCoordinates(coords.lat, coords.lng)}
            </Badge>
          </div>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            {liveProperty.location}
            {coords.isApproximate
              ? " • Regional site center"
              : " • Pin-pointed coordinates"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleRecenter}
            className="h-8 cursor-pointer text-xs"
          >
            <Compass className="mr-1.5 size-3.5 text-accent" />
            Recenter Pin
          </Button>
          <a
            href={buildGoogleMapsUrl(coords.lat, coords.lng)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-[4px] border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-secondary"
          >
            <span>Open in Google Maps</span>
            <ExternalLink className="size-3 text-muted-foreground" />
          </a>
        </div>
      </div>

      {/* Interactive Pin-Pointed Residence Map */}
      {!shouldMountMap ? (
        <div className="flex h-[340px] w-full animate-pulse items-center justify-center rounded-[2px] border border-border bg-secondary sm:h-[400px]">
          <span className="text-xs text-muted-foreground">
            Loading property map...
          </span>
        </div>
      ) : useGoogleJs ? (
        <GoogleMap
          center={{ lat: coords.lat, lng: coords.lng }}
          zoom={15}
          scrollWheelZoom={false}
          onMapReady={handleGoogleMapReady}
          onLoadError={() => setGoogleFailed(true)}
          className="h-[340px] sm:h-[400px]"
        >
          <div className="pointer-events-none absolute top-3 left-3 z-[400] flex items-center gap-1.5 rounded-full border border-border bg-popover/95 px-3 py-1.5 text-[11px] font-medium text-popover-foreground shadow-sm backdrop-blur-md">
            <span className="size-2 rounded-full bg-accent" />
            <span className="max-w-[240px] truncate">{liveProperty.title}</span>
          </div>
        </GoogleMap>
      ) : (
        <LeafletMap
          center={{ lat: coords.lat, lng: coords.lng }}
          zoom={15}
          scrollWheelZoom={false}
          onMapReady={handleLeafletMapReady}
          className="h-[340px] sm:h-[400px]"
        >
          <div className="pointer-events-none absolute top-3 left-3 z-[400] flex items-center gap-1.5 rounded-full border border-border bg-popover/95 px-3 py-1.5 text-[11px] font-medium text-popover-foreground shadow-sm backdrop-blur-md">
            <span className="size-2 rounded-full bg-accent" />
            <span className="max-w-[240px] truncate">{liveProperty.title}</span>
          </div>
        </LeafletMap>
      )}
    </div>
  );
}

export default PropertyDetailMap;
