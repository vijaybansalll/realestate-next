import type { Property, PropertyPurpose, PropertyType } from "@/types";

export interface BulkImportResult {
  items: Array<Omit<Property, "id">>;
  errors: string[];
}

const VALID_TYPES: PropertyType[] = [
  "estate",
  "villa",
  "penthouse",
  "townhouse",
  "apartment",
];

const CSV_HEADERS = [
  "title",
  "purpose",
  "type",
  "location",
  "price",
  "formattedPrice",
  "bhk",
  "bedrooms",
  "bathrooms",
  "garage",
  "homeAreaSqM",
  "landAreaSqM",
  "size",
  "featured",
  "isLuxury",
  "image",
  "images",
  "latitude",
  "longitude",
  "description",
  "features",
] as const;

function escapeCsvCell(value: unknown): string {
  const raw = value === undefined || value === null ? "" : String(value);
  if (/[",\r\n]/.test(raw)) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

export function exportPropertiesToJson(properties: Property[]): string {
  return JSON.stringify(properties, null, 2);
}

export function exportPropertiesToCsv(properties: Property[]): string {
  const lines = [CSV_HEADERS.join(",")];

  for (const property of properties) {
    const row = [
      property.title,
      property.purpose,
      property.type,
      property.location,
      property.price,
      property.formattedPrice,
      property.bhk,
      property.bedrooms,
      property.bathrooms,
      property.garage,
      property.homeAreaSqM,
      property.landAreaSqM,
      property.size,
      property.featured ? "true" : "false",
      property.isLuxury ? "true" : "false",
      property.image,
      (property.images || []).join("|"),
      property.latitude ?? "",
      property.longitude ?? "",
      property.description ?? "",
      (property.features || []).join("|"),
    ];
    lines.push(row.map(escapeCsvCell).join(","));
  }

  return lines.join("\n");
}

function parseCsvRows(input: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];
    const next = input[i + 1];

    if (inQuotes) {
      if (char === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        cell += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\r" && next === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      i += 1;
    } else if (char === "\n" || char === "\r") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows.filter((r) => r.some((value) => value.trim().length > 0));
}

function toOptionalNumber(raw: unknown): number | undefined {
  if (raw === undefined || raw === null || String(raw).trim() === "") {
    return undefined;
  }
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function toBooleanFlag(raw: unknown): boolean {
  if (typeof raw === "boolean") return raw;
  const normalized = String(raw ?? "")
    .trim()
    .toLowerCase();
  return normalized === "true" || normalized === "1" || normalized === "yes";
}

function normalizePurpose(raw: unknown): PropertyPurpose {
  const value = String(raw ?? "buy")
    .trim()
    .toLowerCase();
  if (value === "rent" || value === "for-lease" || value === "lease") {
    return "rent";
  }
  return "buy";
}

function normalizeType(raw: unknown): PropertyType {
  const value = String(raw ?? "estate")
    .trim()
    .toLowerCase();
  if ((VALID_TYPES as string[]).includes(value)) {
    return value as PropertyType;
  }
  return "estate";
}

function normalizeCandidateRecord(
  record: Record<string, unknown>,
  rowLabel: string
): { item?: Omit<Property, "id">; error?: string } {
  const title = String(record.title ?? "").trim();
  const location = String(record.location ?? "").trim();
  const price = Number(record.price);

  if (!title || !location || !Number.isFinite(price) || price <= 0) {
    return {
      error: `${rowLabel}: title, location, and a positive price are required.`,
    };
  }

  const purpose = normalizePurpose(record.purpose);
  const type = normalizeType(record.type);

  const imagesRaw = Array.isArray(record.images)
    ? record.images.map((item) => String(item).trim()).filter(Boolean)
    : String(record.images ?? "")
        .split("|")
        .map((item) => item.trim())
        .filter(Boolean);

  const primaryImage =
    String(record.image ?? "").trim() ||
    imagesRaw[0] ||
    "/images/estates/canyon-ridge-estate.jpg";
  const images = Array.from(new Set([primaryImage, ...imagesRaw]));

  const features = Array.isArray(record.features)
    ? record.features.map((item) => String(item).trim()).filter(Boolean)
    : String(record.features ?? "")
        .split("|")
        .map((item) => item.trim())
        .filter(Boolean);

  const bedrooms = toOptionalNumber(record.bedrooms ?? record.bhk) ?? 3;
  const bhk = toOptionalNumber(record.bhk) ?? bedrooms;
  const bathrooms = toOptionalNumber(record.bathrooms) ?? 2;
  const garage = toOptionalNumber(record.garage) ?? 1;
  const homeAreaSqM = toOptionalNumber(record.homeAreaSqM) ?? 320;
  const landAreaSqM = toOptionalNumber(record.landAreaSqM) ?? 650;
  const size =
    String(record.size ?? "").trim() || `${homeAreaSqM} m²`;
  const formattedPrice =
    String(record.formattedPrice ?? "").trim() ||
    `$${Math.round(price).toLocaleString()}${purpose === "rent" ? "/mo" : ""}`;

  const latitude = toOptionalNumber(record.latitude ?? record.lat);
  const longitude = toOptionalNumber(record.longitude ?? record.lng);

  return {
    item: {
      title,
      purpose,
      type,
      location,
      price,
      formattedPrice,
      bhk,
      bedrooms,
      bathrooms,
      garage,
      homeAreaSqM,
      landAreaSqM,
      size,
      featured: toBooleanFlag(record.featured),
      isLuxury: toBooleanFlag(record.isLuxury),
      image: primaryImage,
      images,
      latitude,
      longitude,
      description: String(record.description ?? "").trim() || undefined,
      features: features.length > 0 ? features : undefined,
    },
  };
}

export function parseImportedProperties(
  rawText: string,
  formatHint?: "json" | "csv"
): BulkImportResult {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { items: [], errors: ["File is empty."] };
  }

  const shouldParseJson =
    formatHint === "json" ||
    (!formatHint && (trimmed.startsWith("[") || trimmed.startsWith("{")));

  if (shouldParseJson) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      const list = Array.isArray(parsed)
        ? parsed
        : typeof parsed === "object" &&
            parsed !== null &&
            Array.isArray((parsed as { properties?: unknown[] }).properties)
          ? (parsed as { properties: unknown[] }).properties
          : [parsed];

      const items: Array<Omit<Property, "id">> = [];
      const errors: string[] = [];

      list.forEach((entry, index) => {
        if (typeof entry !== "object" || entry === null) {
          errors.push(`Item ${index + 1}: must be an object.`);
          return;
        }
        const normalized = normalizeCandidateRecord(
          entry as Record<string, unknown>,
          `Item ${index + 1}`
        );
        if (normalized.item) {
          items.push(normalized.item);
        } else if (normalized.error) {
          errors.push(normalized.error);
        }
      });

      return { items, errors };
    } catch {
      return { items: [], errors: ["Invalid JSON syntax."] };
    }
  }

  const rows = parseCsvRows(trimmed);
  if (rows.length < 2) {
    return {
      items: [],
      errors: ["CSV must include a header row and at least one property row."],
    };
  }

  const headers = rows[0].map((header) => header.trim());
  const items: Array<Omit<Property, "id">> = [];
  const errors: string[] = [];

  for (let rowIndex = 1; rowIndex < rows.length; rowIndex += 1) {
    const row = rows[rowIndex];
    const record: Record<string, unknown> = {};
    headers.forEach((header, columnIndex) => {
      record[header] = row[columnIndex] ?? "";
    });
    const normalized = normalizeCandidateRecord(record, `Row ${rowIndex + 1}`);
    if (normalized.item) {
      items.push(normalized.item);
    } else if (normalized.error) {
      errors.push(normalized.error);
    }
  }

  return { items, errors };
}
