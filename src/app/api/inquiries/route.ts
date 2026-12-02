import { NextResponse } from "next/server";
import { sendInquiryEmail, type ContactEmailPayload } from "@/lib/email";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  let body: ContactEmailPayload;
  try {
    body = (await request.json()) as ContactEmailPayload;
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid request payload." },
      { status: 400 }
    );
  }

  if (!body?.name || typeof body.name !== "string" || !body.name.trim()) {
    return NextResponse.json(
      { success: false, error: "Full name is required." },
      { status: 400 }
    );
  }

  if (
    !body?.email ||
    typeof body.email !== "string" ||
    !EMAIL_PATTERN.test(body.email.trim())
  ) {
    return NextResponse.json(
      { success: false, error: "A valid email address is required." },
      { status: 400 }
    );
  }

  try {
    const result = await sendInquiryEmail({
      ...body,
      name: body.name.trim(),
      email: body.email.trim(),
      phone: body.phone?.trim(),
      message: body.message?.trim(),
    });

    return NextResponse.json({
      success: true,
      message: "Inquiry delivered successfully.",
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
