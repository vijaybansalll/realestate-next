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
import { fetchPropertyById, subscribeToProperties } from "@/lib/supabase";
import type { Property } from "@/types";
import {
  createPinMarkerIcon,
  escapeHtml,
  LeafletMap,
  type LeafletMapInstance,
  type LeafletModule,
} from "./leaflet-map";

export interface PropertyDetailMapProps {
  property: Property;
}

export function PropertyDetailMap({ property }: PropertyDetailMapProps) {
  const [syncedProperty, setSyncedProperty] = useState<Property | null>(null);

  const liveProperty =
    syncedProperty && syncedProperty.id === property.id
      ? syncedProperty
      : property;
  const coords = resolvePropertyCoordinates(liveProperty);
  const mapRef = useRef<LeafletMapInstance | null>(null);
  const markerRef = useRef<LeafletNamespace.Marker | null>(null);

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

  // Keep the map marker in sync if live property coordinates update
  useEffect(() => {
    if (markerRef.current && mapRef.current) {
      markerRef.current.setLatLng([coords.lat, coords.lng]);
      mapRef.current.setView([coords.lat, coords.lng]);
    }
  }, [coords.lat, coords.lng]);

  const handleMapReady = useCallback(({ L, map }: { L: LeafletModule; map: LeafletMapInstance }) => {
    mapRef.current = map;
    const marker = L.marker([coords.lat, coords.lng], {
      icon: createPinMarkerIcon(L),
      title: liveProperty.title,
    }).addTo(map);
    marker.bindPopup(
      `<strong>${escapeHtml(liveProperty.title)}</strong><br />${escapeHtml(liveProperty.location)}<br />${formatCoordinates(coords.lat, coords.lng)}`
    );
    markerRef.current = marker;
    return () => {
      marker.remove();
      markerRef.current = null;
      mapRef.current = null;
    };
  }, [coords.lat, coords.lng, liveProperty.location, liveProperty.title]);

  const handleRecenter = () => {
    if (mapRef.current && markerRef.current) {
      mapRef.current.setView([coords.lat, coords.lng], 15);
      markerRef.current.openPopup();
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-neutral-200/80 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-neutral-800/80">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight text-neutral-900 sm:text-2xl dark:text-neutral-100">
              <MapPin className="size-5 text-amber-500 dark:text-amber-400" />
              Exact Property Location
            </h2>
            <Badge
              variant="outline"
              className="border-amber-500/30 font-mono text-[11px] text-amber-700 dark:border-amber-400/30 dark:text-amber-300"
            >
              {formatCoordinates(coords.lat, coords.lng)}
            </Badge>
          </div>
          <p className="mt-1 text-xs text-neutral-600 sm:text-sm dark:text-neutral-400">
            {liveProperty.location}
            {coords.isApproximate
              ? " • Regional center estimate"
              : " • Pin-pointed OpenStreetMap coordinates"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleRecenter}
            className="h-8 cursor-pointer border-neutral-200 text-xs dark:border-neutral-800"
          >
            <Compass className="mr-1.5 size-3.5 text-amber-500" />
            Recenter Pin
          </Button>
          <a
            href={buildGoogleMapsUrl(coords.lat, coords.lng)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 text-xs font-medium text-amber-700 transition-colors hover:bg-amber-500/20 dark:border-amber-400/30 dark:text-amber-300"
          >
            <span>Open in Google Maps</span>
            <ExternalLink className="size-3" />
          </a>
        </div>
      </div>

      <LeafletMap
        center={{ lat: coords.lat, lng: coords.lng }}
        zoom={15}
        scrollWheelZoom={false}
        onMapReady={handleMapReady}
        className="h-[340px] sm:h-[400px]"
      >
        <div className="pointer-events-none absolute top-3 left-3 z-[400] flex items-center gap-1.5 rounded-full border border-neutral-200/90 bg-white/90 px-3 py-1.5 text-[11px] font-medium text-neutral-800 shadow-md backdrop-blur-md dark:border-neutral-700/80 dark:bg-neutral-900/90 dark:text-neutral-100">
          <span className="size-2 rounded-full bg-amber-500" />
          <span className="max-w-[240px] truncate">{liveProperty.title}</span>
        </div>
      </LeafletMap>
    </div>
  );
}

export default PropertyDetailMap;
