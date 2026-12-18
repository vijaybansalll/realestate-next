import {
  getCurrencySymbol,
  hasValidCoordinates,
  inferListingCurrency,
  resolvePropertyCoordinates,
  stripCaCurrencyPrefix,
} from "@/lib/geo";
import type { CurrencyCode, Property } from "@/types";

export function isMissingCoordinateColumnError(message?: string): boolean {
  if (!message) return false;
  const lower = message.toLowerCase();
  return lower.includes("latitude") || lower.includes("longitude");
}

// Map DB row (snake_case) to Property type (camelCase)
export function mapRowToProperty(row: Record<string, unknown>): Property {
  const rawSpecs =
    row.specs && typeof row.specs === "object"
      ? ({ ...(row.specs as Record<string, unknown>) } as Record<
          string,
          unknown
        >)
      : undefined;

  const rawLat =
    row.latitude !== undefined && row.latitude !== null
      ? Number(row.latitude)
      : rawSpecs?.__latitude !== undefined
        ? Number(rawSpecs.__latitude)
        : undefined;
  const rawLng =
    row.longitude !== undefined && row.longitude !== null
      ? Number(row.longitude)
      : rawSpecs?.__longitude !== undefined
        ? Number(rawSpecs.__longitude)
        : undefined;

  const rawNearbyPois = Array.isArray(rawSpecs?.__nearbyPOIs)
    ? (rawSpecs.__nearbyPOIs as Property["nearbyPointsOfInterest"])
    : undefined;
  const rawVerified =
    typeof rawSpecs?.__verified === "boolean" ? rawSpecs.__verified : undefined;
  const rawVerifiedNote =
    typeof rawSpecs?.__verifiedNote === "string"
      ? rawSpecs.__verifiedNote
      : undefined;
  const rawAdvisorId =
    typeof rawSpecs?.__advisorId === "string"
      ? rawSpecs.__advisorId
      : undefined;
  const rawListingStatus =
    rawSpecs?.__listingStatus === "active" ||
    rawSpecs?.__listingStatus === "under-offer" ||
    rawSpecs?.__listingStatus === "sold" ||
    rawSpecs?.__listingStatus === "leased" ||
    rawSpecs?.__listingStatus === "price-reduced"
      ? (rawSpecs.__listingStatus as Property["listingStatus"])
      : undefined;
  const rawActivityHistory = Array.isArray(rawSpecs?.__activityHistory)
    ? (rawSpecs.__activityHistory as Property["activityHistory"])
    : undefined;
  const rawOpenHouses = Array.isArray(rawSpecs?.__openHouses)
    ? (rawSpecs.__openHouses as Property["openHouses"])
    : undefined;
  const rawTourFormats = Array.isArray(rawSpecs?.__tourFormats)
    ? (rawSpecs.__tourFormats as Property["tourFormats"])
    : undefined;
  const rawTourUrl =
    typeof rawSpecs?.__virtualTourUrl === "string"
      ? rawSpecs.__virtualTourUrl
      : undefined;
  const rawFloorPlanUrl =
    typeof rawSpecs?.__floorPlan === "string"
      ? rawSpecs.__floorPlan
      : undefined;
  const rawCarryingCosts =
    rawSpecs?.__carryingCosts && typeof rawSpecs.__carryingCosts === "object"
      ? (rawSpecs.__carryingCosts as Property["carryingCosts"])
      : undefined;
  const rawAccessibility = Array.isArray(rawSpecs?.__accessibility)
    ? (rawSpecs.__accessibility as Property["accessibilityFeatures"])
    : undefined;
  const rawRentalDetails =
    rawSpecs?.__rentalDetails && typeof rawSpecs.__rentalDetails === "object"
      ? (rawSpecs.__rentalDetails as Property["rentalDetails"])
      : undefined;
  const rawCurrency =
    rawSpecs?.__currency === "USD" ||
    rawSpecs?.__currency === "CAD" ||
    rawSpecs?.__currency === "GBP" ||
    rawSpecs?.__currency === "EUR"
      ? (rawSpecs.__currency as CurrencyCode)
      : inferListingCurrency(row.formatted_price as string | undefined);
  const rawCommercialDetails =
    rawSpecs?.__commercialDetails &&
    typeof rawSpecs.__commercialDetails === "object"
      ? (rawSpecs.__commercialDetails as Property["commercialDetails"])
      : undefined;

  if (rawSpecs) {
    delete rawSpecs.__latitude;
    delete rawSpecs.__longitude;
    delete rawSpecs.__floorPlan;
    delete rawSpecs.__brochureUrl;
    delete rawSpecs.__priceHistory;
    delete rawSpecs.__nearbyPOIs;
    delete rawSpecs.__virtualTourUrl;
    delete rawSpecs.__virtualTourType;
    delete rawSpecs.__verified;
    delete rawSpecs.__verifiedNote;
    delete rawSpecs.__advisorId;
    delete rawSpecs.__listingStatus;
    delete rawSpecs.__activityHistory;
    delete rawSpecs.__openHouses;
    delete rawSpecs.__tourFormats;
    delete rawSpecs.__carryingCosts;
    delete rawSpecs.__accessibility;
    delete rawSpecs.__rentalDetails;
    delete rawSpecs.__currency;
    delete rawSpecs.__commercialDetails;
  }

  const id = String(row.id);
  const location = (row.location as string) || "Unknown Location";
  const resolved = hasValidCoordinates(rawLat, rawLng)
    ? { lat: rawLat!, lng: rawLng! }
    : resolvePropertyCoordinates({ id, location });

  return {
    id,
    title: (row.title as string) || "Untitled Property",
    location,
    latitude: resolved.lat,
    longitude: resolved.lng,
    purpose: row.purpose === "rent" ? "rent" : "buy",
    type: (row.type as Property["type"]) || "estate",
    bhk: Number(row.bhk) || 3,
    bedrooms: Number(row.bedrooms) || 3,
    bathrooms: Number(row.bathrooms) || 2,
    garage: Number(row.garage) || 1,
    price: Number(row.price) || 0,
    currency: rawCurrency,
    formattedPrice:
      stripCaCurrencyPrefix(row.formatted_price as string) ||
      `${getCurrencySymbol(rawCurrency)}${Number(row.price || 0).toLocaleString()}`,
    isLuxury: Boolean(row.is_luxury),
    homeAreaSqM: Number(row.home_area_sqm) || 200,
    landAreaSqM: Number(row.land_area_sqm) || 300,
    size: (row.size as string) || `${row.home_area_sqm || 200} m²`,
    image: (row.image as string) || "/images/estates/canyon-ridge-estate.jpg",
    images:
      Array.isArray(row.images) && row.images.length > 0
        ? (row.images as string[])
        : [row.image as string].filter(Boolean),
    description: (row.description as string) || "",
    features: Array.isArray(row.features) ? (row.features as string[]) : [],
    featured: Boolean(row.featured),
    specs: (rawSpecs as unknown as Property["specs"]) || undefined,
    nearbyPointsOfInterest: rawNearbyPois,
    verified: rawVerified,
    verifiedNote: rawVerifiedNote,
    advisorId: rawAdvisorId,
    listingStatus: rawListingStatus,
    activityHistory: rawActivityHistory,
    openHouses: rawOpenHouses,
    tourFormats: rawTourFormats,
    tourUrl: rawTourUrl,
    floorPlanUrl: rawFloorPlanUrl,
    carryingCosts: rawCarryingCosts,
    accessibilityFeatures: rawAccessibility,
    rentalDetails: rawRentalDetails,
    commercialDetails: rawCommercialDetails,
    createdAt: typeof row.created_at === "string" ? row.created_at : undefined,
    updatedAt: typeof row.updated_at === "string" ? row.updated_at : undefined,
  };
}

// Map Property (camelCase) to DB row (snake_case)
export function mapPropertyToRow(
  property: Partial<Property>,
  options: { embedCoordsInSpecs?: boolean } = {}
) {
  const imagesList =
    property.images && property.images.length > 0
      ? property.images
      : property.image
        ? [property.image]
        : [];
  const coverImage = property.image || imagesList[0] || "";
  const homeArea =
    property.homeAreaSqM !== undefined
      ? Number(property.homeAreaSqM)
      : undefined;
  const landArea =
    property.landAreaSqM !== undefined
      ? Number(property.landAreaSqM)
      : undefined;
  const numPrice =
    property.price !== undefined ? Number(property.price) : undefined;

  const row: Record<string, unknown> = {};

  if (property.title !== undefined) row.title = property.title;
  if (property.location !== undefined) row.location = property.location;
  if (!options.embedCoordsInSpecs) {
    if (hasValidCoordinates(property.latitude, property.longitude)) {
      row.latitude = Number(property.latitude);
      row.longitude = Number(property.longitude);
    }
  }
  if (property.purpose !== undefined) row.purpose = property.purpose;
  if (property.type !== undefined) row.type = property.type;
  if (property.bhk !== undefined) row.bhk = Number(property.bhk);
  if (property.bedrooms !== undefined) row.bedrooms = Number(property.bedrooms);
  if (property.bathrooms !== undefined)
    row.bathrooms = Number(property.bathrooms);
  if (property.garage !== undefined) row.garage = Number(property.garage);
  if (numPrice !== undefined) row.price = numPrice;
  const resolvedCurrency =
    property.currency || inferListingCurrency(property.formattedPrice);
  if (property.formattedPrice !== undefined) {
    row.formatted_price = property.formattedPrice;
  } else if (numPrice !== undefined) {
    row.formatted_price = `${getCurrencySymbol(resolvedCurrency)}${numPrice.toLocaleString()}${property.purpose === "rent" ? "/mo" : ""}`;
  }
  if (property.isLuxury !== undefined)
    row.is_luxury = Boolean(property.isLuxury);
  if (homeArea !== undefined) row.home_area_sqm = homeArea;
  if (landArea !== undefined) row.land_area_sqm = landArea;
  if (property.size !== undefined) {
    row.size = property.size;
  } else if (homeArea !== undefined) {
    row.size = `${homeArea} m²`;
  }
  if (property.image !== undefined || property.images !== undefined) {
    row.image = coverImage;
    row.images =
      imagesList.length > 0 ? imagesList : [coverImage].filter(Boolean);
  }
  if (property.description !== undefined)
    row.description = property.description;
  if (property.features !== undefined) row.features = property.features;
  if (property.featured !== undefined)
    row.featured = Boolean(property.featured);
  if (
    property.specs !== undefined ||
    property.nearbyPointsOfInterest !== undefined ||
    property.verified !== undefined ||
    property.verifiedNote !== undefined ||
    property.advisorId !== undefined ||
    property.listingStatus !== undefined ||
    property.activityHistory !== undefined ||
    property.openHouses !== undefined ||
    property.tourFormats !== undefined ||
    property.tourUrl !== undefined ||
    property.floorPlanUrl !== undefined ||
    property.carryingCosts !== undefined ||
    property.accessibilityFeatures !== undefined ||
    property.rentalDetails !== undefined ||
    property.commercialDetails !== undefined ||
    property.currency !== undefined ||
    (options.embedCoordsInSpecs &&
      hasValidCoordinates(property.latitude, property.longitude))
  ) {
    const specsPayload: Record<string, unknown> = {
      ...((property.specs as unknown as Record<string, unknown>) || {}),
    };
    if (
      options.embedCoordsInSpecs &&
      hasValidCoordinates(property.latitude, property.longitude)
    ) {
      specsPayload.__latitude = Number(property.latitude);
      specsPayload.__longitude = Number(property.longitude);
    }
    if (property.nearbyPointsOfInterest !== undefined) {
      specsPayload.__nearbyPOIs = property.nearbyPointsOfInterest;
    }
    if (property.verified !== undefined) {
      specsPayload.__verified = Boolean(property.verified);
    }
    if (property.verifiedNote !== undefined) {
      specsPayload.__verifiedNote = property.verifiedNote;
    }
    if (property.advisorId !== undefined) {
      specsPayload.__advisorId = property.advisorId;
    }
    if (property.listingStatus !== undefined) {
      specsPayload.__listingStatus = property.listingStatus;
    }
    if (property.activityHistory !== undefined) {
      specsPayload.__activityHistory = property.activityHistory;
    }
    if (property.openHouses !== undefined) {
      specsPayload.__openHouses = property.openHouses;
    }
    if (property.tourFormats !== undefined) {
      specsPayload.__tourFormats = property.tourFormats;
    }
    if (property.tourUrl !== undefined) {
      specsPayload.__virtualTourUrl = property.tourUrl;
    }
    if (property.floorPlanUrl !== undefined) {
      specsPayload.__floorPlan = property.floorPlanUrl;
    }
    if (property.carryingCosts !== undefined) {
      specsPayload.__carryingCosts = property.carryingCosts;
    }
    if (property.accessibilityFeatures !== undefined) {
      specsPayload.__accessibility = property.accessibilityFeatures;
    }
    if (property.rentalDetails !== undefined) {
      specsPayload.__rentalDetails = property.rentalDetails;
    }
    if (property.commercialDetails !== undefined) {
      specsPayload.__commercialDetails = property.commercialDetails;
    }
    if (property.currency !== undefined) {
      specsPayload.__currency = property.currency;
    }
    row.specs = specsPayload;
  }

  return row;
}
