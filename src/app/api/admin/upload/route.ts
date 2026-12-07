import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/auth";
import {
  SUPABASE_STORAGE_BUCKET,
  getSupabaseAdminClient,
  hasServiceRoleKey,
} from "@/lib/supabase-admin";

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB per image
const MAX_FILES_PER_REQUEST = 10;

export async function POST(request: Request) {
  const session = await verifyAdminRequest(request);
  if (!session) {
    return NextResponse.json(
      { success: false, error: "Unauthorized" },
      { status: 401 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid multipart upload payload." },
      { status: 400 }
    );
  }

  const files = formData
    .getAll("files")
    .filter((entry): entry is File => entry instanceof File);

  if (files.length === 0) {
    return NextResponse.json(
      { success: false, error: "No image files provided." },
      { status: 400 }
    );
  }

  if (files.length > MAX_FILES_PER_REQUEST) {
    return NextResponse.json(
      {
        success: false,
        error: `You can upload at most ${MAX_FILES_PER_REQUEST} images at a time.`,
      },
      { status: 400 }
    );
  }

  for (const file of files) {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        {
          success: false,
          error: `Unsupported image type "${file.type || "unknown"}". Allowed: JPG, PNG, WEBP, AVIF.`,
        },
        { status: 400 }
      );
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        {
          success: false,
          error: `File "${file.name}" exceeds the 10 MB size limit.`,
        },
        { status: 413 }
      );
    }
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase || !hasServiceRoleKey()) {
    return NextResponse.json(
      {
        success: false,
        isLiveSupabase: false,
        failureReason: "unconfigured",
        error: !supabase
          ? "Supabase storage is not configured on the server."
          : "SUPABASE_SERVICE_ROLE_KEY is missing in the server environment.",
      },
      { status: 503 }
    );
  }

  const uploadedUrls: string[] = [];
  for (const file of files) {
    const ext =
      file.name
        .split(".")
        .pop()
        ?.replace(/[^a-zA-Z0-9]/g, "") || "jpg";
    const cleanName = file.name.replace(/[^a-zA-Z0-9]/g, "_").slice(0, 48);
    const filePath = `properties/${Date.now()}_${Math.random().toString(36).substring(2, 7)}_${cleanName}.${ext}`;

    const buffer = await file.arrayBuffer();
    const { error } = await supabase.storage
      .from(SUPABASE_STORAGE_BUCKET)
      .upload(filePath, buffer, {
        contentType: file.type,
        cacheControl: "3600",
        upsert: false,
      });

    if (error) {
      const needsServiceRole =
        !hasServiceRoleKey() &&
        (error.message.toLowerCase().includes("row-level security") ||
          error.message.toLowerCase().includes("permission") ||
          error.message.toLowerCase().includes("unauthorized"));

      return NextResponse.json(
        {
          success: false,
          isLiveSupabase: false,
          failureReason: "database_error",
          error: needsServiceRole
            ? "Storage upload rejected because SUPABASE_SERVICE_ROLE_KEY is missing in server environment."
            : error.message,
        },
        { status: needsServiceRole ? 403 : 500 }
      );
    }

    const { data: publicUrlData } = supabase.storage
      .from(SUPABASE_STORAGE_BUCKET)
      .getPublicUrl(filePath);
    uploadedUrls.push(publicUrlData.publicUrl);
  }

  return NextResponse.json({
    success: true,
    isLiveSupabase: true,
    urls: uploadedUrls,
  });
}
