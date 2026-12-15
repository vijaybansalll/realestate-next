"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  UploadCloudIcon,
  XIcon,
  StarIcon,
  PlusIcon,
  Loader2Icon,
  ImageIcon,
  BuildingIcon,
  LayersIcon,
  SparklesIcon,
  AlertTriangle,
  ExternalLink,
  Bed,
  Bath,
  Car,
  Sofa,
  Maximize2,
  Layers,
  UtensilsCrossed,
  SunMedium,
  Trees,
  Waves,
  Wine,
  ShieldCheck,
  MapPin,
  ChevronLeft,
  ChevronRight,
  GripVertical,
} from "lucide-react";
import { toast } from "@/components/ui/sonner";
import {
  createProperty,
  dataUrlToImageFile,
  updateProperty,
  uploadPropertyImagesToSupabase,
  fetchPropertyById,
  fetchProperties,
  testSupabaseConnection,
} from "@/lib/supabase";
import { findPotentialDuplicates } from "@/lib/duplicates";
import { getSuggestedNearbyPoisForLocation } from "@/lib/freshness";
import { PropertyLocationPicker } from "@/components/maps/property-location-picker";
import { AdminPageHeader } from "@/components/admin/layout";
import {
  fetchNearbyPoisByCoordinates,
  formatCoordinates,
  hasValidCoordinates,
  resolvePropertyCoordinates,
} from "@/lib/geo";
import type {
  Property,
  PropertyPurpose,
  PropertyType,
  PropertySpecs,
} from "@/types";
import { cn } from "@/lib/utils";

interface PropertyFormProps {
  mode: "create" | "edit";
  propertyId?: string;
}

const AMENITY_CONFIGS: {
  key: keyof PropertySpecs;
  label: string;
  icon: typeof UtensilsCrossed;
}[] = [
  {
    key: "pantry",
    label: "Butler's Pantry",
    icon: UtensilsCrossed,
  },
  {
    key: "alfrescoOutdoor",
    label: "Alfresco / Outdoor",
    icon: SunMedium,
  },
  {
    key: "garden",
    label: "Landscaped Garden",
    icon: Trees,
  },
  {
    key: "pool",
    label: "Swimming Pool",
    icon: Waves,
  },
  {
    key: "wineCellar",
    label: "Wine Cellar",
    icon: Wine,
  },
  {
    key: "smartHome",
    label: "Smart Home",
    icon: ShieldCheck,
  },
];

const DEFAULT_NEW_PROPERTY: Partial<Property> = {
  title: "",
  location: "",
  latitude: undefined,
  longitude: undefined,
  purpose: "buy",
  type: "estate",
  price: 5500000,
  formattedPrice: "$5,500,000",
  bhk: 4,
  bedrooms: 4,
  bathrooms: 4,
  garage: 2,
  homeAreaSqM: 450,
  landAreaSqM: 1200,
  size: "450 m² (4,844 sq ft)",
  image: "",
  images: [],
  isLuxury: true,
  featured: false,
  description:
    "Four-bedroom residence with natural limestone flooring, timber-lined living galleries, western garden orientation, and a covered terrace beside the pool.",
  features: [
    "Infinity Pool",
    "Panoramic Horizons",
    "Wine Sommelier Cellar",
    "Smart Home Automation",
    "Butler's Pantry",
  ],
  specs: {
    homeAreaSqM: 450,
    landAreaSqM: 1200,
    bedrooms: 4,
    bathrooms: 4,
    livingRooms: 2,
    pantry: true,
    alfrescoOutdoor: true,
    garage: 2,
    garden: true,
    pool: true,
    wineCellar: true,
    smartHome: true,
  },
};

export function PropertyForm({ mode, propertyId }: PropertyFormProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [formData, setFormData] =
    useState<Partial<Property>>(DEFAULT_NEW_PROPERTY);
  const [urlInput, setUrlInput] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingProperty, setIsLoadingProperty] = useState(mode === "edit");
  const [dragActive, setDragActive] = useState(false);
  const [draggedImageIndex, setDraggedImageIndex] = useState<number | null>(
    null
  );
  const [existingProperties, setExistingProperties] = useState<Property[]>([]);
  const [newPoiName, setNewPoiName] = useState("");
  const [newPoiCategory, setNewPoiCategory] = useState<
    "Parks" | "Dining" | "Transit" | "Schools" | "Shopping" | "Healthcare"
  >("Parks");
  const [newPoiDistance, setNewPoiDistance] = useState("");
  const [isAutoFillingPois, setIsAutoFillingPois] = useState(false);
  const hasManuallyEditedPoisRef = useRef(false);
  const poiDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const poiAbortRef = useRef<AbortController | null>(null);
  const poiRequestSeqRef = useRef(0);
  const [saveErrorBanner, setSaveErrorBanner] = useState<{
    reason: string;
    message: string;
  } | null>(null);
  const [dbStatus, setDbStatus] = useState<{
    isConnected: boolean;
    tableExists: boolean;
    isPermissionDenied?: boolean;
    message: string;
    error?: string;
  } | null>(null);

  // Check Supabase connection & schema status + load existing catalog for duplicate checks
  useEffect(() => {
    let isMounted = true;
    testSupabaseConnection().then((status) => {
      if (isMounted) setDbStatus(status);
    });
    fetchProperties().then((res) => {
      if (isMounted) setExistingProperties(res.data);
    });
    return () => {
      isMounted = false;
      if (poiDebounceRef.current) {
        clearTimeout(poiDebounceRef.current);
      }
      poiAbortRef.current?.abort();
    };
  }, []);

  const schedulePoiAutoFill = (
    lat: number,
    lng: number,
    locationHint?: string,
    options: { force?: boolean; immediate?: boolean } = {}
  ) => {
    if (!hasValidCoordinates(lat, lng)) return;
    if (hasManuallyEditedPoisRef.current && !options.force) return;
    if (options.force) {
      hasManuallyEditedPoisRef.current = false;
    }

    if (poiDebounceRef.current) {
      clearTimeout(poiDebounceRef.current);
      poiDebounceRef.current = null;
    }
    poiAbortRef.current?.abort();

    const seq = ++poiRequestSeqRef.current;
    const runLookup = async () => {
      const controller = new AbortController();
      poiAbortRef.current = controller;
      setIsAutoFillingPois(true);

      try {
        const livePois = await fetchNearbyPoisByCoordinates(lat, lng, {
          signal: controller.signal,
        });
        if (controller.signal.aborted || seq !== poiRequestSeqRef.current) {
          return;
        }
        if (hasManuallyEditedPoisRef.current && !options.force) return;

        setFormData((prev) => ({
          ...prev,
          nearbyPointsOfInterest:
            livePois.length > 0
              ? livePois
              : getSuggestedNearbyPoisForLocation(
                  prev.location || locationHint || "",
                  lat,
                  lng
                ),
        }));
      } finally {
        if (seq === poiRequestSeqRef.current) {
          setIsAutoFillingPois(false);
        }
      }
    };

    if (options.immediate) {
      void runLookup();
    } else {
      setIsAutoFillingPois(true);
      poiDebounceRef.current = setTimeout(() => {
        void runLookup();
      }, 350);
    }
  };

  const duplicateMatches = useMemo(
    () => findPotentialDuplicates(formData, existingProperties, propertyId),
    [formData, existingProperties, propertyId]
  );

  // Load existing property when in edit mode
  useEffect(() => {
    if (mode === "edit" && propertyId) {
      let isMounted = true;
      async function loadProp() {
        setIsLoadingProperty(true);
        try {
          const res = await fetchPropertyById(propertyId!);
          if (res.data && isMounted) {
            const existingImages =
              Array.isArray(res.data.images) && res.data.images.length > 0
                ? res.data.images
                : res.data.image
                  ? [res.data.image]
                  : [];

            const propData = res.data;
            const existingSpecs: PropertySpecs = {
              homeAreaSqM:
                propData.specs?.homeAreaSqM ?? propData.homeAreaSqM ?? 400,
              landAreaSqM:
                propData.specs?.landAreaSqM ?? propData.landAreaSqM ?? 1000,
              bedrooms: propData.specs?.bedrooms ?? propData.bedrooms ?? 3,
              bathrooms: propData.specs?.bathrooms ?? propData.bathrooms ?? 2,
              garage: propData.specs?.garage ?? propData.garage ?? 1,
              livingRooms:
                propData.specs?.livingRooms ??
                Math.max(1, Math.floor((propData.bedrooms || 3) / 2)),
              pantry:
                propData.specs?.pantry !== undefined
                  ? propData.specs.pantry
                  : propData.bedrooms >= 3
                    ? "Walk-in Butler's Pantry"
                    : false,
              alfrescoOutdoor:
                propData.specs?.alfrescoOutdoor !== undefined
                  ? propData.specs.alfrescoOutdoor
                  : propData.isLuxury
                    ? "Large alfresco + pool"
                    : "Outdoor Terrace",
              garden:
                propData.specs?.garden !== undefined
                  ? propData.specs.garden
                  : (propData.landAreaSqM || 0) > 500
                    ? "Private Landscaped Grounds"
                    : false,
              pool:
                propData.specs?.pool !== undefined
                  ? propData.specs.pool
                  : propData.features?.some((f) =>
                      f.toLowerCase().includes("pool")
                    ) || false,
              wineCellar:
                propData.specs?.wineCellar !== undefined
                  ? propData.specs.wineCellar
                  : propData.features?.some((f) =>
                      f.toLowerCase().includes("wine")
                    ) || false,
              smartHome:
                propData.specs?.smartHome !== undefined
                  ? propData.specs.smartHome
                  : propData.features?.some((f) =>
                      f.toLowerCase().includes("smart")
                    ) || false,
            };

            const resolvedCoords = resolvePropertyCoordinates(propData);
            setFormData({
              ...propData,
              latitude: resolvedCoords.lat,
              longitude: resolvedCoords.lng,
              featured: Boolean(propData.featured),
              isLuxury: Boolean(propData.isLuxury),
              images: existingImages,
              image: propData.image || existingImages[0] || "",
              specs: existingSpecs,
            });
          }
        } finally {
          if (isMounted) setIsLoadingProperty(false);
        }
      }
      loadProp();
      return () => {
        isMounted = false;
      };
    }
  }, [mode, propertyId]);

  const handleChange = (field: keyof Property, value: unknown) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSpecChange = (specKey: keyof PropertySpecs, value: unknown) => {
    setFormData((prev) => ({
      ...prev,
      specs: {
        ...(prev.specs || {}),
        homeAreaSqM: prev.homeAreaSqM || 400,
        landAreaSqM: prev.landAreaSqM || 1000,
        bedrooms: prev.bedrooms || 3,
        bathrooms: prev.bathrooms || 2,
        livingRooms: prev.specs?.livingRooms || 2,
        pantry: prev.specs?.pantry ?? false,
        alfrescoOutdoor: prev.specs?.alfrescoOutdoor ?? false,
        garage: prev.garage || 1,
        garden: prev.specs?.garden ?? false,
        pool: prev.specs?.pool ?? false,
        wineCellar: prev.specs?.wineCellar ?? false,
        smartHome: prev.specs?.smartHome ?? false,
        [specKey]: value,
      },
    }));
  };

  // Upload multiple images to Supabase storage bucket
  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    setIsUploading(true);
    try {
      const fileArray = Array.from(files);
      const res = await uploadPropertyImagesToSupabase(fileArray);

      if (res.failureReason === "unauthorized") {
        toast.error("Session Expired", {
          description: res.error || "Please sign in again to upload images.",
        });
        router.push("/login");
        return;
      }

      setFormData((prev) => {
        const currentImages = prev.images || [];
        const updatedImages = [...currentImages, ...res.urls];
        return {
          ...prev,
          images: updatedImages,
          image: prev.image || updatedImages[0] || "",
        };
      });

      if (!res.isLiveSupabase) {
        toast.warning("Images Loaded Locally Only", {
          description:
            res.error ||
            "Images are optimized for browser preview only and not uploaded to Supabase Storage.",
          duration: 6000,
        });
      } else {
        const orig = res.totalOriginalBytes ?? 0;
        const opt = res.totalOptimizedBytes ?? 0;
        const savedPct =
          orig > 0 && opt > 0 && opt < orig
            ? Math.round(((orig - opt) / orig) * 100)
            : 0;
        toast.success("Images Optimized & Uploaded", {
          description:
            savedPct > 0
              ? `Uploaded ${res.urls.length} WebP image${res.urls.length > 1 ? "s" : ""} (${savedPct}% smaller).`
              : `Uploaded ${res.urls.length} optimized WebP image${res.urls.length > 1 ? "s" : ""} to Supabase Storage.`,
        });
      }
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  // Drag and Drop handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  };

  // Add image by URL
  const handleAddUrl = () => {
    if (!urlInput.trim()) return;
    const url = urlInput.trim();

    setFormData((prev) => {
      const currentImages = prev.images || [];
      const updatedImages = [...currentImages, url];
      return {
        ...prev,
        images: updatedImages,
        image: prev.image || updatedImages[0] || "",
      };
    });

    setUrlInput("");
  };

  // Remove single image from list
  const handleRemoveImage = (indexToRemove: number) => {
    setFormData((prev) => {
      const current = prev.images || [];
      const filtered = current.filter((_, idx) => idx !== indexToRemove);
      return {
        ...prev,
        images: filtered,
        image:
          prev.image === current[indexToRemove]
            ? filtered[0] || ""
            : prev.image || filtered[0] || "",
      };
    });
  };

  // Set an image as primary cover image
  const handleSetCover = (index: number) => {
    setFormData((prev) => {
      const current = prev.images || [];
      const target = current[index];
      if (!target) return prev;
      const reordered = [target, ...current.filter((_, idx) => idx !== index)];
      return {
        ...prev,
        image: target,
        images: reordered,
      };
    });
  };

  // Reorder gallery images by drag-and-drop or arrow controls (slot 0 = cover photo)
  const handleMoveImage = (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) return;
    setFormData((prev) => {
      const current = [...(prev.images || [])];
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= current.length ||
        toIndex >= current.length
      ) {
        return prev;
      }
      const [moved] = current.splice(fromIndex, 1);
      current.splice(toIndex, 0, moved);
      return {
        ...prev,
        images: current,
        image: current[0] || "",
      };
    });
  };

  // Submit handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !formData.title?.trim() ||
      !formData.location?.trim() ||
      !formData.price
    ) {
      toast.error("Validation Incomplete", {
        description:
          "Please provide the property title, location, and price before saving.",
      });
      return;
    }

    const currentImages = formData.images || [];
    const coverImage = formData.image || currentImages[0] || "";

    setIsSubmitting(true);
    try {
      // If any images are embedded data URLs (e.g. from an offline draft), upload them to storage first to keep the property JSON lightweight
      let normalizedImages = [...currentImages];
      let normalizedCover = coverImage;
      const rawDataUrls = [
        ...normalizedImages.filter((u) => u.startsWith("data:image/")),
        ...(normalizedCover.startsWith("data:image/") &&
        !normalizedImages.includes(normalizedCover)
          ? [normalizedCover]
          : []),
      ];

      if (rawDataUrls.length > 0) {
        const filesToUpload = rawDataUrls
          .map((u, idx) => dataUrlToImageFile(u, idx))
          .filter((f): f is File => f !== null);
        if (filesToUpload.length > 0) {
          const uploadRes = await uploadPropertyImagesToSupabase(filesToUpload);
          if (uploadRes.failureReason === "unauthorized") {
            toast.error("Admin Session Expired", {
              description:
                uploadRes.error || "Please sign in again to save changes.",
            });
            router.push("/login");
            return;
          }
          const replacedMap = new Map<string, string>();
          rawDataUrls.forEach((rawUrl, idx) => {
            if (uploadRes.urls[idx]) {
              replacedMap.set(rawUrl, uploadRes.urls[idx]);
            }
          });
          normalizedImages = normalizedImages.map(
            (u) => replacedMap.get(u) || u
          );
          if (normalizedCover && replacedMap.has(normalizedCover)) {
            normalizedCover = replacedMap.get(normalizedCover)!;
          }
        }
      }

      const specsData: PropertySpecs = {
        homeAreaSqM: Number(
          formData.homeAreaSqM || formData.specs?.homeAreaSqM || 200
        ),
        landAreaSqM: Number(
          formData.landAreaSqM || formData.specs?.landAreaSqM || 300
        ),
        bedrooms: Number(formData.bedrooms || formData.specs?.bedrooms || 3),
        bathrooms: Number(formData.bathrooms || formData.specs?.bathrooms || 2),
        garage: Number(formData.garage || formData.specs?.garage || 1),
        livingRooms:
          formData.specs?.livingRooms ||
          Math.max(1, Math.floor(Number(formData.bedrooms || 3) / 2)),
        pantry: formData.specs?.pantry ?? false,
        alfrescoOutdoor: formData.specs?.alfrescoOutdoor ?? false,
        garden: formData.specs?.garden ?? false,
        pool: formData.specs?.pool ?? false,
        wineCellar: formData.specs?.wineCellar ?? false,
        smartHome: formData.specs?.smartHome ?? false,
      };

      const resolvedCoords = hasValidCoordinates(
        formData.latitude,
        formData.longitude
      )
        ? { lat: Number(formData.latitude), lng: Number(formData.longitude) }
        : resolvePropertyCoordinates({
            id: propertyId || "new",
            location: formData.location || "",
          });

      const numericPrice = Number(formData.price);
      const bedroomsCount = Math.max(
        1,
        Math.round(Number(formData.bedrooms || formData.specs?.bedrooms || 3))
      );
      const bathroomsCount = Math.max(
        1,
        Math.round(Number(formData.bathrooms || formData.specs?.bathrooms || 2))
      );
      const bhkCount = Math.max(
        1,
        Math.round(Number(formData.bhk || bedroomsCount))
      );
      const garageCount = Math.max(
        0,
        Math.round(Number(formData.garage ?? formData.specs?.garage ?? 1))
      );
      const homeArea = Math.max(
        1,
        Number(formData.homeAreaSqM || formData.specs?.homeAreaSqM || 200)
      );
      const landArea = Math.max(
        1,
        Number(formData.landAreaSqM || formData.specs?.landAreaSqM || 300)
      );
      const formattedPriceStr = `$${numericPrice.toLocaleString()}${formData.purpose === "rent" ? "/mo" : ""}`;

      const payload: Partial<Property> = {
        ...formData,
        bhk: bhkCount,
        bedrooms: bedroomsCount,
        bathrooms: bathroomsCount,
        garage: garageCount,
        homeAreaSqM: homeArea,
        landAreaSqM: landArea,
        price: numericPrice,
        latitude: resolvedCoords.lat,
        longitude: resolvedCoords.lng,
        featured: Boolean(formData.featured),
        isLuxury: Boolean(formData.isLuxury),
        verified: Boolean(formData.verified),
        verifiedNote: formData.verifiedNote?.trim() || undefined,
        nearbyPointsOfInterest:
          formData.nearbyPointsOfInterest &&
          formData.nearbyPointsOfInterest.length > 0
            ? formData.nearbyPointsOfInterest
            : undefined,
        specs: specsData,
        image: normalizedCover || normalizedImages[0] || "",
        images:
          normalizedImages.length > 0
            ? normalizedImages
            : [normalizedCover].filter(Boolean),
        formattedPrice: formattedPriceStr,
      };

      setSaveErrorBanner(null);

      let saveRes;
      if (mode === "edit" && propertyId) {
        saveRes = await updateProperty(propertyId, payload);
      } else {
        saveRes = await createProperty(payload as Omit<Property, "id">);
      }

      if (saveRes.failureReason === "unauthorized") {
        toast.error("Admin Session Expired", {
          description: saveRes.error || "Please sign in again to save changes.",
        });
        router.push("/login");
        return;
      }

      if (!saveRes.isLiveSupabase) {
        if (saveRes.failureReason === "unconfigured") {
          toast.warning("Saved in Local Preview Only", {
            description:
              saveRes.error ||
              "Supabase write access is not configured. This listing is stored in browser cache only.",
            duration: 6000,
          });
          router.refresh();
          router.push("/admin/properties");
          return;
        }

        const errorMsg =
          saveRes.error || "Could not confirm save with the Supabase database.";
        setSaveErrorBanner({
          reason: saveRes.failureReason || "database_error",
          message: errorMsg,
        });
        toast.error("Database Save Failed — Cached Locally Only", {
          description: errorMsg,
          duration: 8000,
        });
        return;
      }

      toast.success(
        mode === "edit"
          ? "Property Saved to Database"
          : "Property Published to Database",
        {
          description: `"${payload.title}" was confirmed and saved in Supabase.`,
        }
      );

      router.refresh();
      router.push("/admin/properties");
    } catch (err: unknown) {
      toast.error("Failed to Save Property", {
        description:
          err instanceof Error
            ? err.message
            : "An unexpected error occurred while saving.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentImages = formData.images || [];
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const supabaseProjectRef =
    supabaseUrl.match(/^https:\/\/([^.]+)\.supabase\.co/i)?.[1] || "";

  if (isLoadingProperty) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-24 text-center text-sm text-muted-foreground">
        <Loader2Icon className="size-6 animate-spin text-accent" />
        <span>Loading property details...</span>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pb-12">
      <AdminPageHeader
        backHref="/admin/properties"
        backLabel="Back to Properties Directory"
        icon={<BuildingIcon className="size-4" />}
        title={
          mode === "edit"
            ? `Edit Listing: ${formData.title || "Estate"}`
            : "Add New Estate Listing"
        }
        badge={mode === "edit" ? "Edit Mode" : "New Listing"}
        description="Set core details, pricing, location pin, and gallery media."
        actions={
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center">
            <Link
              href="/admin/properties"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "h-9 justify-center text-xs"
              )}
            >
              Cancel
            </Link>

            <Button
              type="submit"
              variant="primary"
              disabled={isSubmitting || isUploading}
              className="h-9 cursor-pointer justify-center gap-1.5 text-xs font-semibold"
            >
              {isSubmitting ? (
                <>
                  <Loader2Icon className="size-3.5 animate-spin" />
                  Saving...
                </>
              ) : mode === "edit" ? (
                "Save Changes"
              ) : (
                "Publish Property"
              )}
            </Button>
          </div>
        }
      />

      {/* Database Save Failure Alert Banner */}
      {saveErrorBanner && (
        <div
          role="alert"
          className="rounded-[2px] border border-destructive/50 bg-destructive/10 p-4 text-foreground"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-destructive" />
            <div className="flex-1 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-destructive">
                  Database Save Failed — Local Browser Cache Only
                </h3>
                <Badge
                  variant="outline"
                  className="border-destructive/40 text-[10px] text-destructive"
                >
                  Not Saved to Supabase
                </Badge>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Your changes were kept in this browser&apos;s local preview
                cache so you do not lose your work, but Supabase did not confirm
                the save:{" "}
                <strong className="font-medium text-foreground">
                  {saveErrorBanner.message}
                </strong>
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                <Link
                  href="/admin/properties"
                  className="font-semibold text-destructive underline underline-offset-4 hover:text-foreground"
                >
                  View Directory (Marked Local Only)
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Supabase Connection / Table Missing Warning Banner */}
      {dbStatus && (dbStatus.isPermissionDenied || !dbStatus.tableExists) && (
        <div className="rounded-[2px] border border-accent/40 bg-card p-4 text-foreground">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-accent" />
            <div className="flex-1 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-foreground">
                  {dbStatus.isPermissionDenied
                    ? "Supabase Permission Denied: Table 'properties' is missing role permissions"
                    : "Supabase Table Missing: Property will be saved locally only"}
                </h3>
                <Badge
                  variant="outline"
                  className="border-accent/40 text-[10px] text-accent"
                >
                  Local Store Only
                </Badge>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {dbStatus.isPermissionDenied ? (
                  <>
                    The{" "}
                    <code className="rounded-[2px] bg-secondary px-1.5 py-0.5 font-mono text-foreground">
                      public.properties
                    </code>{" "}
                    table exists, but Postgres denied access to the API key role
                    (<code className="font-mono text-foreground">anon</code>,
                    error code 42501). Table privileges and RLS policy must be
                    granted in SQL Editor.
                  </>
                ) : (
                  <>
                    The database table{" "}
                    <code className="rounded-[2px] bg-secondary px-1.5 py-0.5 font-mono text-foreground">
                      public.properties
                    </code>{" "}
                    does not exist yet in your Supabase project
                    {supabaseProjectRef ? (
                      <>
                        {" "}
                        (
                        <code className="font-mono text-foreground">
                          {supabaseProjectRef}
                        </code>
                        )
                      </>
                    ) : null}
                    .
                  </>
                )}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                <a
                  href={
                    supabaseProjectRef
                      ? `https://supabase.com/dashboard/project/${supabaseProjectRef}/sql/new`
                      : "https://supabase.com/dashboard"
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-accent underline underline-offset-4 hover:text-foreground"
                >
                  Open Supabase SQL Editor <ExternalLink className="size-3" />
                </a>
                <span className="text-border">•</span>
                <span className="text-muted-foreground">
                  Run{" "}
                  <strong className="text-foreground">
                    supabase/schema.sql
                  </strong>{" "}
                  to grant permissions and enable live Supabase CRUD.
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Potential Duplicate Listing Warning */}
      {duplicateMatches.length > 0 && (
        <div
          role="status"
          className="rounded-[2px] border border-accent/50 bg-card p-4 text-foreground"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-accent" />
            <div className="flex-1 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-foreground">
                  Potential Duplicate Listing Detected (
                  {duplicateMatches.length})
                </h3>
                <Badge
                  variant="outline"
                  className="border-accent/40 text-[10px] text-accent"
                >
                  Review Before Publishing
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                This draft shares a similar title, address/location, map pin, or
                image with an existing listing:
              </p>
              <ul className="space-y-1.5 text-xs">
                {duplicateMatches.slice(0, 3).map((match) => (
                  <li
                    key={match.property.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-secondary/40 px-3 py-2"
                  >
                    <div>
                      <span className="font-semibold text-foreground">
                        {match.property.title}
                      </span>{" "}
                      <span className="text-muted-foreground">
                        ({match.property.location})
                      </span>
                      <span className="ml-2 text-accent">
                        — {match.reasons.join(", ")}
                      </span>
                    </div>
                    <Link
                      href={`/admin/properties/${match.property.id}/edit`}
                      className="font-medium text-accent underline underline-offset-2 hover:text-foreground"
                    >
                      Inspect listing
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* LEFT TWO COLUMNS: Essentials, Media & Location */}
        <div className="space-y-6 lg:col-span-2">
          {/* SECTION 1: ESSENTIALS, PRICE & OVERVIEW */}
          <Card className="border-border bg-card shadow-none">
            <CardHeader className="border-b border-border pb-3">
              <CardTitle className="flex items-center gap-2 font-sans text-base font-semibold text-foreground">
                <BuildingIcon className="size-4 text-accent" />
                Essentials &amp; Pricing
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Property name, address, category, asking price, and overview.
              </CardDescription>
            </CardHeader>

            <CardContent className="grid grid-cols-1 gap-4 pt-4 sm:grid-cols-2">
              {/* Title */}
              <div className="space-y-1.5 sm:col-span-2">
                <Label className="text-xs font-medium text-foreground">
                  Property Title *
                </Label>
                <Input
                  value={formData.title || ""}
                  onChange={(e) => handleChange("title", e.target.value)}
                  placeholder="e.g. Modern Cascading Villa on Whistler Ridge"
                  required
                />
              </div>

              {/* Location */}
              <div className="space-y-1.5 sm:col-span-2">
                <Label className="text-xs font-medium text-foreground">
                  Location Address / City *
                </Label>
                <Input
                  value={formData.location || ""}
                  onChange={(e) => handleChange("location", e.target.value)}
                  placeholder="e.g. Beverly Hills, California"
                  required
                />
              </div>

              {/* Purpose */}
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  Listing Purpose
                </Label>
                <Select
                  value={formData.purpose || "buy"}
                  onValueChange={(val) =>
                    handleChange("purpose", val as PropertyPurpose)
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select purpose" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="buy">For Sale (Acquisition)</SelectItem>
                    <SelectItem value="rent">For Lease (Rental)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Architecture Type */}
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  Property Architecture
                </Label>
                <Select
                  value={formData.type || "estate"}
                  onValueChange={(val) =>
                    handleChange("type", val as PropertyType)
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="estate">Estate</SelectItem>
                    <SelectItem value="villa">Villa</SelectItem>
                    <SelectItem value="penthouse">Penthouse</SelectItem>
                    <SelectItem value="townhouse">Townhouse</SelectItem>
                    <SelectItem value="apartment">Apartment</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Price */}
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  Price ($ USD) *
                </Label>
                <Input
                  type="number"
                  value={formData.price || 0}
                  onChange={(e) => {
                    const num = Number(e.target.value);
                    handleChange("price", num);
                    handleChange("formattedPrice", `$${num.toLocaleString()}`);
                  }}
                  className="font-mono font-semibold"
                  required
                />
              </div>

              {/* Formatted Price */}
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  Display Formatted Price
                </Label>
                <Input
                  value={formData.formattedPrice || ""}
                  onChange={(e) =>
                    handleChange("formattedPrice", e.target.value)
                  }
                  placeholder="e.g. $14,500,000"
                />
              </div>

              {/* Description */}
              <div className="space-y-1.5 sm:col-span-2">
                <Label className="text-xs font-medium text-foreground">
                  Detailed Residence Overview
                </Label>
                <textarea
                  value={formData.description || ""}
                  onChange={(e) => handleChange("description", e.target.value)}
                  rows={4}
                  placeholder="Describe architectural materials, daylight orientation, landscape setting, and sightlines..."
                  className="w-full rounded-[4px] border border-input bg-card p-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 focus-visible:outline-none"
                />
              </div>
            </CardContent>
          </Card>

          {/* SECTION 2: MEDIA GALLERY & COVER SELECTION */}
          <Card className="border-border bg-card shadow-none">
            <CardHeader className="border-b border-border pb-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2 font-sans text-base font-semibold text-foreground">
                    <ImageIcon className="size-4 text-accent" />
                    Photography &amp; Cover Selection
                  </CardTitle>
                  <CardDescription className="mt-0.5 text-xs text-muted-foreground">
                    Upload curated architectural photos. Drag or reorder
                    thumbnails; the first frame is the public cover image.
                  </CardDescription>
                </div>
                <Badge
                  variant="outline"
                  className="self-start border-border text-xs text-muted-foreground sm:self-auto"
                >
                  {currentImages.length}{" "}
                  {currentImages.length === 1 ? "Image" : "Images"}
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="space-y-4 pt-4">
              {/* Drag & Drop Upload Zone */}
              <div
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`relative flex cursor-pointer flex-col items-center justify-center rounded-[2px] border-2 border-dashed p-5 text-center transition-all sm:p-8 ${
                  dragActive
                    ? "border-accent bg-accent/10"
                    : "border-border bg-secondary/40 hover:border-foreground/30 hover:bg-secondary/70"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={(e) => handleFiles(e.target.files)}
                  className="hidden"
                />

                {isUploading ? (
                  <div className="flex flex-col items-center gap-2 py-3 text-accent">
                    <Loader2Icon className="size-8 animate-spin" />
                    <p className="text-xs font-medium">
                      Optimizing &amp; uploading images to storage...
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <div className="rounded-full border border-border bg-card p-3 text-foreground sm:p-3.5">
                      <UploadCloudIcon className="size-6 text-accent sm:size-7" />
                    </div>
                    <div>
                      <span className="text-sm font-semibold text-foreground">
                        Click to browse photos
                      </span>{" "}
                      <span className="text-sm text-muted-foreground">
                        or drop here
                      </span>
                    </div>
                    <p className="max-w-sm text-xs text-muted-foreground">
                      Supports JPG, PNG, WEBP, AVIF — automatically resized and
                      converted to WebP on upload.
                    </p>
                  </div>
                )}
              </div>

              {/* URL Input Bar */}
              <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
                <Input
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddUrl();
                    }
                  }}
                  placeholder="Or paste an image URL (e.g. /images/estates/canyon-ridge-estate.jpg)"
                  className="h-9 text-xs"
                />
                <Button
                  type="button"
                  onClick={handleAddUrl}
                  size="sm"
                  variant="outline"
                  className="h-9 shrink-0 cursor-pointer justify-center text-xs"
                >
                  <PlusIcon className="mr-1 size-3.5" /> Add URL
                </Button>
              </div>

              {/* Thumbnails Gallery Grid (Drag to reorder; first image = cover) */}
              {currentImages.length > 0 ? (
                <div className="space-y-2 pt-2">
                  <p className="text-[11px] text-muted-foreground">
                    Drag photos to rearrange gallery order or use arrows. First
                    image sets the public cover.
                  </p>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {currentImages.map((imgUrl, index) => {
                      const isCover = index === 0 || imgUrl === formData.image;
                      const isDragging = draggedImageIndex === index;
                      return (
                        <div
                          key={`${imgUrl}-${index}`}
                          draggable
                          onDragStart={(e) => {
                            setDraggedImageIndex(index);
                            e.dataTransfer.effectAllowed = "move";
                            e.dataTransfer.setData("text/plain", String(index));
                          }}
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.dataTransfer.dropEffect = "move";
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            const sourceIdx =
                              draggedImageIndex ??
                              Number(e.dataTransfer.getData("text/plain"));
                            if (Number.isInteger(sourceIdx)) {
                              handleMoveImage(sourceIdx, index);
                            }
                            setDraggedImageIndex(null);
                          }}
                          onDragEnd={() => setDraggedImageIndex(null)}
                          className={`group relative aspect-[4/3] cursor-grab overflow-hidden rounded-[2px] border bg-secondary transition-all active:cursor-grabbing ${
                            isDragging
                              ? "scale-[0.98] opacity-60 ring-2 ring-accent"
                              : isCover
                                ? "border-accent ring-1 ring-accent"
                                : "border-border hover:border-foreground/40"
                          }`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={imgUrl}
                            alt={`Property preview ${index + 1}`}
                            className="h-full w-full object-cover"
                          />

                          {/* Cover Badge or Order Tag */}
                          <div className="absolute top-2 left-2 z-10 flex items-center gap-1">
                            {isCover ? (
                              <Badge className="flex items-center gap-1 bg-primary px-2 py-0.5 text-[10px] font-semibold text-primary-foreground">
                                <StarIcon className="size-3 fill-current text-accent" />{" "}
                                Cover
                              </Badge>
                            ) : (
                              <Badge className="flex items-center gap-0.5 bg-image-overlay/80 px-1.5 py-0.5 text-[10px] font-medium text-image-overlay-foreground">
                                <GripVertical className="size-3" />#{index + 1}
                              </Badge>
                            )}
                          </div>

                          {/* Action Overlay: visible on mobile, hover on desktop */}
                          <div className="absolute inset-0 z-10 flex flex-col justify-between bg-gradient-to-t from-image-overlay/90 via-image-overlay/25 to-image-overlay/45 p-2 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
                            <div className="flex items-center justify-between gap-1">
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={index === 0}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleMoveImage(index, index - 1);
                                  }}
                                  className="flex size-6 cursor-pointer items-center justify-center rounded-[4px] bg-image-overlay/85 text-image-overlay-foreground transition-colors hover:bg-image-overlay-foreground hover:text-image-overlay disabled:cursor-not-allowed disabled:opacity-40"
                                  title="Move left"
                                  aria-label="Move photo left"
                                >
                                  <ChevronLeft className="size-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={index === currentImages.length - 1}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleMoveImage(index, index + 1);
                                  }}
                                  className="flex size-6 cursor-pointer items-center justify-center rounded-[4px] bg-image-overlay/85 text-image-overlay-foreground transition-colors hover:bg-image-overlay-foreground hover:text-image-overlay disabled:cursor-not-allowed disabled:opacity-40"
                                  title="Move right"
                                  aria-label="Move photo right"
                                >
                                  <ChevronRight className="size-3.5" />
                                </button>
                              </div>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRemoveImage(index);
                                }}
                                className="flex size-7 cursor-pointer items-center justify-center rounded-[4px] bg-destructive text-destructive-foreground transition-opacity hover:opacity-90 sm:size-6"
                                title="Delete photo"
                                aria-label="Delete photo"
                              >
                                <XIcon className="size-3.5" />
                              </button>
                            </div>

                            {!isCover && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSetCover(index);
                                }}
                                className="w-full cursor-pointer rounded-[4px] bg-image-overlay/90 py-1 text-center text-[10px] font-semibold text-image-overlay-foreground transition-colors hover:bg-image-overlay-foreground hover:text-image-overlay sm:text-[11px]"
                              >
                                Set as Cover
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="rounded-[2px] border border-dashed border-border bg-secondary/40 p-5 text-center">
                  <p className="text-xs text-muted-foreground">
                    No images uploaded yet. Browse files above or paste an image
                    URL.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* SECTION 3: INTERACTIVE MAP PIN-POINT PICKER */}
          <Card className="border-border bg-card shadow-none">
            <CardHeader className="border-b border-border pb-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2 font-sans text-base font-semibold text-foreground">
                    <MapPin className="size-4 text-accent" />
                    Precise Map Coordinates
                  </CardTitle>
                  <CardDescription className="mt-0.5 text-xs text-muted-foreground">
                    Search an area or drag the marker to set coordinates shown
                    on public detail pages.
                  </CardDescription>
                </div>
                {hasValidCoordinates(formData.latitude, formData.longitude) ? (
                  <Badge
                    variant="outline"
                    className="self-start border-border font-mono text-[11px] text-muted-foreground sm:self-auto"
                  >
                    Pin-pointed:{" "}
                    {formatCoordinates(
                      Number(formData.latitude),
                      Number(formData.longitude)
                    )}
                  </Badge>
                ) : (
                  <Badge
                    variant="outline"
                    className="self-start border-accent/40 text-[11px] text-accent sm:self-auto"
                  >
                    Click map to pinpoint (or uses address region)
                  </Badge>
                )}
              </div>
            </CardHeader>

            <CardContent className="pt-4">
              <PropertyLocationPicker
                latitude={formData.latitude}
                longitude={formData.longitude}
                locationText={formData.location}
                onChange={({ latitude: lat, longitude: lng }) => {
                  setFormData((prev) => ({
                    ...prev,
                    latitude: lat,
                    longitude: lng,
                  }));
                  schedulePoiAutoFill(lat, lng);
                }}
                onLocationTextSuggest={(suggested) => {
                  handleChange("location", suggested);
                }}
              />
            </CardContent>
          </Card>

          {/* COLLAPSIBLE SECTION: ARCHITECTURAL DIMENSIONS & SPECS */}
          <details
            open={mode === "edit"}
            className="group rounded-[2px] border border-border bg-card"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between px-6 py-4 text-sm font-semibold text-foreground">
              <span className="flex items-center gap-2">
                <LayersIcon className="size-4 text-accent" />
                Dimensions &amp; Specifications
              </span>
              <span className="text-xs font-normal text-muted-foreground">
                Click to expand/collapse
              </span>
            </summary>

            <div className="grid grid-cols-2 gap-4 border-t border-border p-6 sm:grid-cols-4">
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                  <Bed className="size-4 text-muted-foreground" />
                  <span>Bedrooms</span>
                </Label>
                <Input
                  type="number"
                  min={1}
                  value={formData.bedrooms || 3}
                  onChange={(e) => {
                    const num = Number(e.target.value);
                    handleChange("bedrooms", num);
                    handleChange("bhk", num);
                    handleSpecChange("bedrooms", num);
                  }}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                  <Bath className="size-4 text-muted-foreground" />
                  <span>Bathrooms</span>
                </Label>
                <Input
                  type="number"
                  min={1}
                  value={formData.bathrooms || 2}
                  onChange={(e) => {
                    const num = Number(e.target.value);
                    handleChange("bathrooms", num);
                    handleSpecChange("bathrooms", num);
                  }}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                  <Car className="size-4 text-muted-foreground" />
                  <span>Garage Bays</span>
                </Label>
                <Input
                  type="number"
                  min={0}
                  value={formData.garage || 1}
                  onChange={(e) => {
                    const num = Number(e.target.value);
                    handleChange("garage", num);
                    handleSpecChange("garage", num);
                  }}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                  <Sofa className="size-4 text-muted-foreground" />
                  <span>Living Rooms</span>
                </Label>
                <Input
                  type="number"
                  min={1}
                  value={formData.specs?.livingRooms || 2}
                  onChange={(e) =>
                    handleSpecChange("livingRooms", Number(e.target.value))
                  }
                />
              </div>

              <div className="col-span-2 space-y-1.5">
                <Label className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                  <Maximize2 className="size-4 text-muted-foreground" />
                  <span>Interior Home Area (m²)</span>
                </Label>
                <Input
                  type="number"
                  min={1}
                  value={formData.homeAreaSqM || 350}
                  onChange={(e) => {
                    const num = Number(e.target.value);
                    handleChange("homeAreaSqM", num);
                    handleChange(
                      "size",
                      `${num} m² (${Math.round(num * 10.764).toLocaleString()} sq ft)`
                    );
                    handleSpecChange("homeAreaSqM", num);
                  }}
                />
              </div>

              <div className="col-span-2 space-y-1.5">
                <Label className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                  <Layers className="size-4 text-muted-foreground" />
                  <span>Land Parcel Area (m²)</span>
                </Label>
                <Input
                  type="number"
                  min={1}
                  value={formData.landAreaSqM || 1000}
                  onChange={(e) => {
                    const num = Number(e.target.value);
                    handleChange("landAreaSqM", num);
                    handleSpecChange("landAreaSqM", num);
                  }}
                />
              </div>

              <div className="space-y-1.5 sm:col-span-4">
                <Label className="text-xs font-medium text-foreground">
                  Size Summary Label
                </Label>
                <Input
                  value={formData.size || ""}
                  onChange={(e) => handleChange("size", e.target.value)}
                  placeholder="e.g. 650 m² (7,000 sq ft)"
                />
              </div>
            </div>
          </details>

          {/* COLLAPSIBLE SECTION: NEARBY HIGHLIGHTS */}
          <details
            open={
              Boolean(formData.nearbyPointsOfInterest?.length) ||
              isAutoFillingPois
            }
            className="group rounded-[2px] border border-border bg-card"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between px-6 py-4 text-sm font-semibold text-foreground">
              <span>Nearby Highlights</span>
              <span className="text-xs font-normal text-muted-foreground">
                {isAutoFillingPois
                  ? "Finding nearby places..."
                  : formData.nearbyPointsOfInterest?.length
                    ? `${formData.nearbyPointsOfInterest.length} highlights from map`
                    : "Auto-filled from map pin"}
              </span>
            </summary>
            <div className="grid grid-cols-1 gap-4 border-t border-border p-6 sm:grid-cols-3">
              <div className="space-y-3 sm:col-span-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label className="text-xs font-medium text-foreground">
                    Nearby Points of Interest (Auto-filled from map pin)
                  </Label>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isAutoFillingPois}
                    onClick={() => {
                      const coords = hasValidCoordinates(
                        formData.latitude,
                        formData.longitude
                      )
                        ? {
                            lat: Number(formData.latitude),
                            lng: Number(formData.longitude),
                          }
                        : resolvePropertyCoordinates({
                            id: propertyId || "new",
                            location: formData.location || "",
                          });
                      schedulePoiAutoFill(
                        coords.lat,
                        coords.lng,
                        formData.location,
                        { force: true, immediate: true }
                      );
                    }}
                    className="h-7 cursor-pointer text-[11px]"
                  >
                    {isAutoFillingPois ? (
                      <>
                        <Loader2Icon className="mr-1.5 size-3 animate-spin" />
                        Detecting...
                      </>
                    ) : (
                      <>
                        <SparklesIcon className="mr-1.5 size-3 text-accent" />
                        Auto-fill from Map Pin
                      </>
                    )}
                  </Button>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                  <Input
                    value={newPoiName}
                    onChange={(e) => setNewPoiName(e.target.value)}
                    placeholder="e.g. Rodeo Drive Corridor"
                    className="text-xs sm:col-span-2"
                  />
                  <Select
                    value={newPoiCategory}
                    onValueChange={(val) =>
                      setNewPoiCategory(
                        val as
                          | "Parks"
                          | "Dining"
                          | "Transit"
                          | "Schools"
                          | "Shopping"
                          | "Healthcare"
                      )
                    }
                  >
                    <SelectTrigger className="text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Parks">Parks</SelectItem>
                      <SelectItem value="Dining">Dining</SelectItem>
                      <SelectItem value="Transit">Transit</SelectItem>
                      <SelectItem value="Schools">Schools</SelectItem>
                      <SelectItem value="Shopping">Shopping</SelectItem>
                      <SelectItem value="Healthcare">Healthcare</SelectItem>
                    </SelectContent>
                  </Select>
                  <div className="flex gap-1.5">
                    <Input
                      value={newPoiDistance}
                      onChange={(e) => setNewPoiDistance(e.target.value)}
                      placeholder="1.2 km"
                      className="text-xs"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        if (!newPoiName.trim() || !newPoiDistance.trim())
                          return;
                        hasManuallyEditedPoisRef.current = true;
                        setFormData((prev) => ({
                          ...prev,
                          nearbyPointsOfInterest: [
                            ...(prev.nearbyPointsOfInterest || []),
                            {
                              name: newPoiName.trim(),
                              category: newPoiCategory,
                              distance: newPoiDistance.trim(),
                            },
                          ],
                        }));
                        setNewPoiName("");
                        setNewPoiDistance("");
                      }}
                      className="shrink-0 cursor-pointer text-xs"
                    >
                      Add
                    </Button>
                  </div>
                </div>
                {formData.nearbyPointsOfInterest &&
                  formData.nearbyPointsOfInterest.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {formData.nearbyPointsOfInterest.map((poi, idx) => (
                        <Badge
                          key={`${poi.name}-${idx}`}
                          variant="secondary"
                          className="gap-1.5 py-1 text-[11px]"
                        >
                          <span>
                            {poi.category}: {poi.name} ({poi.distance}
                            {poi.travelTime ? ` · ${poi.travelTime}` : ""})
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              hasManuallyEditedPoisRef.current = true;
                              setFormData((prev) => ({
                                ...prev,
                                nearbyPointsOfInterest: (
                                  prev.nearbyPointsOfInterest || []
                                ).filter((_, i) => i !== idx),
                              }));
                            }}
                            aria-label={`Remove ${poi.name}`}
                            className="cursor-pointer text-destructive"
                          >
                            <XIcon className="size-3" />
                          </button>
                        </Badge>
                      ))}
                    </div>
                  )}
              </div>
            </div>
          </details>
        </div>

        {/* RIGHT COLUMN: Visibility, Verification & Amenities */}
        <div className="space-y-6">
          {/* VISIBILITY & BADGES */}
          <Card className="border-border bg-card shadow-none">
            <CardHeader className="border-b border-border pb-3">
              <CardTitle className="flex items-center gap-2 font-sans text-base font-semibold text-foreground">
                <SparklesIcon className="size-4 text-accent" />
                Showcase &amp; Verification
              </CardTitle>
            </CardHeader>

            <CardContent className="gap-0 divide-y divide-border">
              <div className="flex items-center justify-between py-4">
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Signature Tier
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Marks this estate as part of the signature portfolio.
                  </p>
                </div>

                <Switch
                  checked={Boolean(formData.isLuxury)}
                  onCheckedChange={(checked) =>
                    handleChange("isLuxury", checked)
                  }
                />
              </div>

              <div className="flex items-center justify-between py-4">
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Featured Showcase
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Includes this estate in the homepage featured showcase.
                  </p>
                </div>
                <Switch
                  checked={Boolean(formData.featured)}
                  onCheckedChange={(checked) =>
                    handleChange("featured", checked)
                  }
                />
              </div>

              <div className="space-y-3 py-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      Ownership &amp; Detail Verification
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Confirms title deed, survey, and listing specifics have
                      been reviewed.
                    </p>
                  </div>
                  <Switch
                    checked={Boolean(formData.verified)}
                    onCheckedChange={(checked) =>
                      handleChange("verified", checked)
                    }
                  />
                </div>
                {formData.verified && (
                  <Input
                    value={formData.verifiedNote || ""}
                    onChange={(e) =>
                      handleChange("verifiedNote", e.target.value)
                    }
                    placeholder="Verification label (e.g. Deed & Survey Verified)"
                    className="text-xs"
                  />
                )}
              </div>
            </CardContent>
          </Card>

          {/* COLLAPSIBLE AMENITIES CHECKLIST */}
          <details className="group rounded-[2px] border border-border bg-card">
            <summary className="flex cursor-pointer list-none items-center justify-between px-6 py-4 text-sm font-semibold text-foreground">
              <span className="flex items-center gap-2">
                <SparklesIcon className="size-4 text-accent" />
                Amenities Checklist
              </span>
              <span className="text-xs font-normal text-muted-foreground">
                6 toggles
              </span>
            </summary>

            <div className="divide-y divide-border border-t border-border px-6">
              {AMENITY_CONFIGS.map((item) => {
                const Icon = item.icon;
                const rawVal = formData.specs?.[item.key];
                const isChecked =
                  typeof rawVal === "boolean"
                    ? rawVal
                    : typeof rawVal === "string"
                      ? rawVal.trim().length > 0 &&
                        !["false", "no", "none", ""].includes(
                          rawVal.trim().toLowerCase()
                        )
                      : false;

                return (
                  <div
                    key={item.key}
                    className="flex items-center justify-between py-4"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="text-accent">
                        <Icon className="size-4" />
                      </div>
                      <Label
                        htmlFor={`amenity-${item.key}`}
                        className="cursor-pointer text-sm font-medium text-foreground"
                      >
                        {item.label}
                      </Label>
                    </div>

                    <Switch
                      id={`amenity-${item.key}`}
                      checked={isChecked}
                      onCheckedChange={(checked) => {
                        handleSpecChange(item.key, checked);
                      }}
                    />
                  </div>
                );
              })}
            </div>
          </details>
        </div>
      </div>

      {/* Bottom Action Footer */}
      <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href="/admin/properties"
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "h-10 w-full justify-center text-xs sm:h-9 sm:w-auto"
          )}
        >
          ← Cancel and Return
        </Link>

        <Button
          type="submit"
          variant="primary"
          disabled={isSubmitting || isUploading}
          className="h-10 w-full cursor-pointer justify-center px-6 text-xs font-semibold sm:h-9 sm:w-auto"
        >
          {isSubmitting
            ? "Saving to Supabase..."
            : mode === "edit"
              ? "Save Property Updates"
              : "Publish Property to Catalog"}
        </Button>
      </div>
    </form>
  );
}

export default PropertyForm;
