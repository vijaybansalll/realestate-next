import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createVisitorInquiryCancelToken,
  verifyVisitorInquiryCancelToken,
} from "@/lib/auth";
import { sendInquiryEmail } from "@/lib/email";
import {
  cancelInquiryByVisitor,
  createInquiryRecord,
} from "@/lib/inquiries-store";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { generateViewingConfirmationCode } from "@/lib/viewing-slots";

const MAX_INQUIRY_PAYLOAD_BYTES = 16 * 1024; // 16 KB
const INQUIRY_RATE_LIMIT = { maxRequests: 5, windowMs: 10 * 60 * 1000 }; // 5 per 10 min
const DUPLICATE_COOLDOWN = { maxRequests: 1, windowMs: 30 * 1000 }; // 1 per 30s per email

const inquiryRequestSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters.")
      .max(120, "Full name must be 120 characters or fewer."),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .max(254, "Email address is too long.")
      .pipe(z.email("A valid email address is required.")),
    phone: z
      .string()
      .trim()
      .max(40, "Phone number must be 40 characters or fewer.")
      .refine((val) => {
        if (!val) return true;
        if (!/^[+\d\s().-]+$/.test(val)) return false;
        const digits = val.replace(/\D/g, "");
        return digits.length >= 7 && digits.length <= 15;
      }, "Please enter a valid phone number.")
      .optional(),
    message: z
      .string()
      .trim()
      .max(2000, "Message must be 2,000 characters or fewer.")
      .optional(),
    subject: z
      .string()
      .trim()
      .max(160, "Subject must be 160 characters or fewer.")
      .optional(),
    propertyId: z
      .string()
      .trim()
      .max(120, "Property ID is too long.")
      .optional(),
    propertyTitle: z
      .string()
      .trim()
      .max(160, "Property title must be 160 characters or fewer.")
      .optional(),
    propertyLocation: z
      .string()
      .trim()
      .max(200, "Property location must be 200 characters or fewer.")
      .optional(),
    propertyPrice: z
      .string()
      .trim()
      .max(60, "Property price must be 60 characters or fewer.")
      .optional(),
    propertyImage: z
      .string()
      .trim()
      .max(1000, "Property image URL is too long.")
      .refine(
        (val) =>
          val === "" ||
          val.startsWith("https://") ||
          val.startsWith("http://") ||
          val.startsWith("/"),
        "Property image must be a valid URL or site path."
      )
      .optional(),
    preferredDate: z
      .string()
      .trim()
      .max(80, "Preferred date must be 80 characters or fewer.")
      .optional(),
    preferredTimeSlot: z
      .string()
      .trim()
      .max(40, "Preferred time slot must be 40 characters or fewer.")
      .optional(),
    viewingMode: z.enum(["in-person", "virtual"]).optional(),
    source: z
      .enum(["contact-page", "property-inquiry-modal", "property-detail-page"])
      .optional(),
    leadContext: z
      .object({
        landingPath: z.string().trim().max(240).optional(),
        searchQuery: z.string().trim().max(240).optional(),
        preset: z.string().trim().max(100).optional(),
        campaign: z.string().trim().max(120).optional(),
        referrer: z.string().trim().max(240).optional(),
      })
      .optional(),
  })
  .strict();

export async function POST(request: Request) {
  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const declaredSize = Number(contentLengthHeader);
    if (
      Number.isFinite(declaredSize) &&
      declaredSize > MAX_INQUIRY_PAYLOAD_BYTES
    ) {
      return NextResponse.json(
        { success: false, error: "Request payload exceeds the 16 KB limit." },
        { status: 413 }
      );
    }
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return NextResponse.json(
      { success: false, error: "Unable to read request body." },
      { status: 400 }
    );
  }

  const byteLength = new TextEncoder().encode(rawText).byteLength;
  if (byteLength > MAX_INQUIRY_PAYLOAD_BYTES) {
    return NextResponse.json(
      { success: false, error: "Request payload exceeds the 16 KB limit." },
      { status: 413 }
    );
  }

  let rawJson: unknown;
  try {
    rawJson = JSON.parse(rawText);
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = inquiryRequestSchema.safeParse(rawJson);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: parsed.error.issues[0]?.message || "Invalid inquiry payload.",
      },
      { status: 400 }
    );
  }

  const clientIp = getClientIp(request);
  const ipLimit = checkRateLimit(`inquiry:ip:${clientIp}`, INQUIRY_RATE_LIMIT);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      {
        success: false,
        error:
          "Too many inquiries submitted recently. Please wait before trying again.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(ipLimit.retryAfterSeconds) },
      }
    );
  }

  const duplicateLimit = checkRateLimit(
    `inquiry:dup:${clientIp}:${parsed.data.email}`,
    DUPLICATE_COOLDOWN
  );
  if (!duplicateLimit.allowed) {
    return NextResponse.json(
      {
        success: false,
        error:
          "Please wait a moment before submitting another inquiry with the same email.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(duplicateLimit.retryAfterSeconds) },
      }
    );
  }

  const confirmationCode = generateViewingConfirmationCode();

  // Persist inquiry record for admin inquiry management
  const stored = await createInquiryRecord({
    name: parsed.data.name,
    email: parsed.data.email,
    phone: parsed.data.phone,
    message: parsed.data.message,
    propertyId: parsed.data.propertyId,
    propertyTitle: parsed.data.propertyTitle,
    propertyLocation: parsed.data.propertyLocation,
    propertyPrice: parsed.data.propertyPrice,
    preferredDate: parsed.data.preferredDate,
    preferredTimeSlot: parsed.data.preferredTimeSlot,
    viewingMode: parsed.data.viewingMode,
    source: parsed.data.source,
    leadContext: parsed.data.leadContext,
  });
  const cancelToken = await createVisitorInquiryCancelToken(
    stored.data.id,
    parsed.data.email
  );

  const smtpConfigured = Boolean(
    process.env.EMAIL_USER?.trim() && process.env.EMAIL_PASS?.trim()
  );

  if (!smtpConfigured) {
    return NextResponse.json({
      success: true,
      inquiryId: stored.data.id,
      confirmationCode,
      cancelToken,
      emailSent: false,
      message: "Inquiry recorded successfully.",
    });
  }

  try {
    const result = await sendInquiryEmail(parsed.data, {
      sendClientConfirmation: false,
    });

    return NextResponse.json({
      success: true,
      inquiryId: stored.data.id,
      confirmationCode,
      cancelToken,
      emailSent: true,
      message: "Inquiry delivered to admin mailbox.",
      messageId: result.messageId,
    });
  } catch (error: unknown) {
    console.error("API /api/inquiries error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Unable to deliver inquiry right now. Please try again shortly.",
      },
      { status: 500 }
    );
  }
}

const visitorCancelSchema = z
  .object({
    inquiryId: z.string().trim().min(1).max(120),
    email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
    cancelToken: z.string().trim().min(16).max(200),
  })
  .strict();

export async function PATCH(request: Request) {
  let rawJson: unknown;
  try {
    rawJson = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = visitorCancelSchema.safeParse(rawJson);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error:
          parsed.error.issues[0]?.message ||
          "Inquiry ID, email, and signed cancellation token are required.",
      },
      { status: 400 }
    );
  }

  const tokenOk = await verifyVisitorInquiryCancelToken(
    parsed.data.cancelToken,
    parsed.data.inquiryId,
    parsed.data.email
  );
  if (!tokenOk) {
    return NextResponse.json(
      {
        success: false,
        error: "Invalid or expired cancellation authorization token.",
      },
      { status: 403 }
    );
  }

  const result = await cancelInquiryByVisitor(
    parsed.data.inquiryId,
    parsed.data.email
  );
  if (!result.data) {
    return NextResponse.json(
      {
        success: false,
        error: "Matching inquiry request not found.",
      },
      { status: 404 }
    );
  }

  return NextResponse.json({
    success: true,
    inquiry: result.data,
    message: "Your inquiry request has been cancelled.",
  });
}
