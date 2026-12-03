"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Compass, ExternalLink, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  buildGoogleMapsUrl,
  formatCoordinates,
  resolvePropertyCoordinates,
} from "@/lib/geo";
import {
  GOOGLE_PIN_SVG_DATA_URL,
  buildGoogleMapsEmbedUrl,
  isGoogleMapsConfigured,
} from "@/lib/google-maps";
import { fetchPropertyById, subscribeToProperties } from "@/lib/supabase";
import type { Property } from "@/types";
import { GoogleMap } from "./google-map";
import { escapeHtml } from "./leaflet-map";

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
      { rootMargin: "300px 0px" }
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

  // Keep Google Map marker in sync if live property coordinates update
  useEffect(() => {
    if (gMarkerRef.current && gMapRef.current) {
      gMarkerRef.current.setPosition({ lat: coords.lat, lng: coords.lng });
      gMapRef.current.setCenter({ lat: coords.lat, lng: coords.lng });
    }
  }, [coords.lat, coords.lng]);

  const buildPopupHtml = useCallback((prop: Property, lat: number, lng: number) => {
    const safeTitle = escapeHtml(prop.title);
    const safeLocation = escapeHtml(prop.location);
    const safePrice = escapeHtml(prop.formattedPrice);
    const safeImg = escapeHtml(prop.image || "");

    return `
      <div style="width:240px;overflow:hidden;color:#171717;">
        ${
          safeImg
            ? `<div style="position:relative;height:110px;width:100%;overflow:hidden;border-radius:8px 8px 0 0;">
                <img src="${safeImg}" alt="${safeTitle}" style="width:100%;height:100%;object-fit:cover;display:block;" />
                <span style="position:absolute;bottom:8px;left:8px;padding:2px 8px;border-radius:9999px;background:rgba(10,10,10,0.85);color:#fbbf24;font-size:11px;font-weight:700;">
                  ${safePrice}
                </span>
              </div>`
            : ""
        }
        <div style="padding:10px 8px 4px;">
          <p style="margin:0;font-size:13px;font-weight:600;line-height:1.3;">${safeTitle}</p>
          <p style="margin:4px 0 0;font-size:11px;color:#525252;">${safeLocation}</p>
          <p style="margin:6px 0 0;font-family:monospace;font-size:10px;color:#737373;">${formatCoordinates(lat, lng)}</p>
        </div>
      </div>
    `;
  }, []);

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

  const handleRecenter = () => {
    if (gMapRef.current && gMarkerRef.current) {
      gMapRef.current.panTo({ lat: coords.lat, lng: coords.lng });
      gMapRef.current.setZoom(15);
      gInfoWindowRef.current?.open({
        anchor: gMarkerRef.current,
        map: gMapRef.current,
      });
    }
  };

  return (
    <div ref={containerRef} className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-neutral-200/80 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-neutral-800/80">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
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
              ? " • Regional center estimate"
              : " • Pin-pointed Google Maps coordinates"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {useGoogleJs && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRecenter}
              className="h-8 cursor-pointer text-xs"
            >
              <Compass className="mr-1.5 size-3.5 text-muted-foreground" />
              Recenter Pin
            </Button>
          )}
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

      {/* Deferred Google Maps JS API (when API key is set) or keyless Google Maps Embed */}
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
        <div
          data-lenis-prevent
          className="relative h-[340px] w-full overflow-hidden rounded-[2px] border border-border bg-secondary sm:h-[400px]"
        >
          <iframe
            title={`${liveProperty.title} Google Map Location`}
            src={buildGoogleMapsEmbedUrl(coords.lat, coords.lng, 15)}
            className="h-full w-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        </div>
      )}
    </div>
  );
}

export default PropertyDetailMap;
