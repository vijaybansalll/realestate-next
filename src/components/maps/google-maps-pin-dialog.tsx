"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { MotionSpin } from "@/components/motion/primitives";
import { MOTION_EASE, MOTION_SPRING } from "@/components/motion/reveal";
import {
  CheckCircle2,
  ClipboardPaste,
  ExternalLink,
  Loader2,
  MapPin,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/sonner";
import { formatCoordinates } from "@/lib/geo";
import {
  GOOGLE_PIN_SVG_DATA_URL,
  buildGoogleMapsEmbedUrl,
  buildGoogleMapsLaunchUrl,
  isShortGoogleMapsUrl,
  parseGoogleMapsCoordinates,
  type ParsedGoogleMapsPin,
} from "@/lib/google-maps";
import { GoogleMap, createGooglePinMarker } from "./google-map";

interface GoogleMapsPinDialogProps {
  open: boolean;
  onClose: () => void;
  initialCoords: { lat: number; lng: number };
  locationText?: string;
  hasInteractiveApiKey: boolean;
  onApplyPin: (pin: ParsedGoogleMapsPin) => void;
}

export function GoogleMapsPinDialog({
  open,
  onClose,
  initialCoords,
  locationText,
  hasInteractiveApiKey,
  onApplyPin,
}: GoogleMapsPinDialogProps) {
  const [linkInput, setLinkInput] = useState("");
  const [pendingPin, setPendingPin] =
    useState<ParsedGoogleMapsPin>(initialCoords);
  const [hasResolvedNewPin, setHasResolvedNewPin] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [isResolving, setIsResolving] = useState(false);
  const [modalGoogleFailed, setModalGoogleFailed] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const handleModalGoogleMapReady = useCallback(
    ({ maps, map }: { maps: typeof google.maps; map: google.maps.Map }) => {
      const start = { lat: initialCoords.lat, lng: initialCoords.lng };
      map.setCenter(start);
      const marker = createGooglePinMarker(maps, map, {
        position: start,
        draggable: true,
        iconUrl: GOOGLE_PIN_SVG_DATA_URL,
      });

      const dragListener = marker.addListener("dragend", () => {
        const pos = marker.getPosition();
        if (pos) {
          setPendingPin({
            lat: Number(pos.lat().toFixed(6)),
            lng: Number(pos.lng().toFixed(6)),
          });
          setHasResolvedNewPin(true);
          setParseError(null);
        }
      });

      const clickListener = map.addListener(
        "click",
        (e: google.maps.MapMouseEvent) => {
          if (!e.latLng) return;
          const next = {
            lat: Number(e.latLng.lat().toFixed(6)),
            lng: Number(e.latLng.lng().toFixed(6)),
          };
          marker.setPosition(next);
          setPendingPin(next);
          setHasResolvedNewPin(true);
          setParseError(null);
        }
      );

      return () => {
        dragListener.remove();
        clickListener.remove();
        marker.setMap(null);
      };
    },
    [initialCoords.lat, initialCoords.lng]
  );

  const resolveInput = async (rawValue: string, autoApply = false) => {
    const trimmed = rawValue.trim();
    setLinkInput(rawValue);
    setParseError(null);

    if (!trimmed) {
      setHasResolvedNewPin(false);
      return;
    }

    const direct = parseGoogleMapsCoordinates(trimmed);
    if (direct) {
      setPendingPin(direct);
      setHasResolvedNewPin(true);
      if (autoApply) {
        onApplyPin(direct);
        onClose();
      }
      return;
    }

    if (!isShortGoogleMapsUrl(trimmed) && !trimmed.includes("google.")) {
      return;
    }

    setIsResolving(true);
    try {
      const res = await fetch("/api/admin/resolve-maps-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: trimmed }),
      });
      const json = (await res.json()) as {
        success?: boolean;
        lat?: number;
        lng?: number;
        label?: string;
        error?: string;
      };

      if (
        !res.ok ||
        !json.success ||
        json.lat === undefined ||
        json.lng === undefined
      ) {
        setParseError(
          json.error ||
            "Could not find coordinates in that link. Copy the full URL or right-click the pin in Google Maps to copy coordinates."
        );
        return;
      }

      const resolvedPin = { lat: json.lat, lng: json.lng, label: json.label };
      setPendingPin(resolvedPin);
      setHasResolvedNewPin(true);
      setParseError(null);

      if (autoApply) {
        onApplyPin(resolvedPin);
        onClose();
      }
    } catch {
      setParseError(
        "Could not resolve link right now. Please try pasting coordinates."
      );
    } finally {
      setIsResolving(false);
    }
  };

  const handlePasteFromClipboard = async () => {
    if (typeof navigator === "undefined" || !navigator.clipboard?.readText) {
      toast.info("Paste directly into the box below", {
        description:
          "Press Ctrl+V (or Cmd+V) in the link field to sync your pin.",
      });
      return;
    }

    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        toast.info("Clipboard is empty", {
          description:
            "Copy a Google Maps share link or right-click a pin in Google Maps to copy its coordinates first.",
        });
        return;
      }
      await resolveInput(text, true);
    } catch {
      toast.info("Paste directly into the box below", {
        description: "Click the input field and press Ctrl+V (or Cmd+V).",
      });
    }
  };

  const launchUrl = buildGoogleMapsLaunchUrl(pendingPin, locationText);
  const useInteractiveMap = hasInteractiveApiKey && !modalGoogleFailed;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Pin location using Google Maps"
          onClick={onClose}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: MOTION_EASE }}
          className="fixed inset-0 z-1000 flex items-center justify-center bg-background/80 p-4 backdrop-blur-sm"
        >
          <motion.div
            layout
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={MOTION_SPRING}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl overflow-hidden rounded-lg border border-border bg-card text-foreground shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <div className="flex items-center gap-2.5">
                <MapPin className="size-4 text-accent" />
                <div>
                  <h3 className="text-sm font-semibold text-foreground">
                    Pin Location via Google Maps
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {useInteractiveMap
                      ? "Click anywhere or drag the pin on Google Maps, then apply."
                      : "Drop a pin in Google Maps, then paste the link or coordinates below."}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Google Maps picker"
                className="flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              {/* Interactive Google Maps canvas when API key is configured, otherwise external Google Maps pin sync */}
              {useInteractiveMap ? (
                <GoogleMap
                  center={pendingPin}
                  zoom={15}
                  scrollWheelZoom={true}
                  onMapReady={handleModalGoogleMapReady}
                  onLoadError={() => setModalGoogleFailed(true)}
                  className="h-75"
                />
              ) : (
                <>
                  <div className="space-y-3 rounded-lg border border-border bg-secondary/40 p-3.5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-xs font-semibold text-foreground">
                        How to pin a location in Google Maps:
                      </p>
                      <a
                        href={launchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-border bg-primary px-3 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                      >
                        Open Google Maps
                        <ExternalLink className="size-3.5" />
                      </a>
                    </div>
                    <ol className="list-inside list-decimal space-y-1 text-xs leading-relaxed text-muted-foreground">
                      <li>
                        In the Google Maps tab,{" "}
                        <strong className="text-foreground">right-click</strong>{" "}
                        your exact spot (or press &amp; hold on mobile).
                      </li>
                      <li>
                        Click the{" "}
                        <strong className="text-foreground">
                          numbers at the top
                        </strong>{" "}
                        (like{" "}
                        <span className="font-mono text-foreground">
                          34.0901, -118.4065
                        </span>
                        ) to copy them, or click{" "}
                        <strong className="text-foreground">
                          Share Copy link
                        </strong>
                        .
                      </li>
                      <li>
                        Return here and click{" "}
                        <strong className="text-foreground">
                          Paste &amp; Sync Pin
                        </strong>{" "}
                        below.
                      </li>
                    </ol>
                  </div>

                  <div className="space-y-2">
                    <Label
                      htmlFor="google-maps-link-input"
                      className="text-xs font-medium text-foreground"
                    >
                      Paste copied coordinates or Google Maps link
                    </Label>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <Input
                        id="google-maps-link-input"
                        value={linkInput}
                        onChange={(e) => {
                          void resolveInput(e.target.value, false);
                        }}
                        onPaste={(e) => {
                          const pasted = e.clipboardData.getData("text");
                          if (pasted) {
                            e.preventDefault();
                            void resolveInput(pasted, false);
                          }
                        }}
                        placeholder="Paste 34.0901, -118.4065 or https://maps.google.com/..."
                        className="h-9 flex-1 text-xs"
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={isResolving}
                        onClick={() => {
                          void handlePasteFromClipboard();
                        }}
                        className="h-9 shrink-0 cursor-pointer text-xs"
                      >
                        {isResolving ? (
                          <MotionSpin className="mr-1.5">
                      <Loader2 className="size-3.5" />
                    </MotionSpin>
                        ) : (
                          <ClipboardPaste className="mr-1.5 size-3.5 text-accent" />
                        )}
                        Paste &amp; Sync Pin
                      </Button>
                    </div>
                    {parseError && (
                      <p className="text-xs text-destructive">{parseError}</p>
                    )}
                  </div>

                  <div className="relative overflow-hidden rounded-lg border border-border bg-muted">
                    <span className="pointer-events-none absolute top-2 left-2 z-10 rounded-lg border border-border bg-popover/95 px-2 py-0.5 text-[10px] font-medium text-muted-foreground shadow-sm">
                      Pin Preview (Read-Only - click Satellite/Street on the
                      main map to drop a pin directly)
                    </span>
                    <iframe
                      title="Google Maps Pin Preview"
                      src={buildGoogleMapsEmbedUrl(
                        pendingPin.lat,
                        pendingPin.lng,
                        16
                      )}
                      className="h-50 w-full border-0"
                      loading="lazy"
                    />
                  </div>
                </>
              )}

              {/* Status & Apply Footer */}
              <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2 text-xs">
                  {hasResolvedNewPin ? (
                    <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                      <CheckCircle2 className="size-4 text-emerald-500" />
                      <span>
                        Ready:{" "}
                        {formatCoordinates(pendingPin.lat, pendingPin.lng)}
                        {pendingPin.label ? ` (${pendingPin.label})` : ""}
                      </span>
                    </span>
                  ) : (
                    <span className="font-mono text-muted-foreground">
                      Current:{" "}
                      {formatCoordinates(pendingPin.lat, pendingPin.lng)}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={onClose}
                    className="h-9 cursor-pointer text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={isResolving}
                    onClick={() => {
                      onApplyPin(pendingPin);
                      onClose();
                    }}
                    className="h-9 cursor-pointer bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                  >
                    Apply Pin to Property
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
