import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/auth";
import { listInquiryRecords } from "@/lib/inquiries-store";

export async function GET(request: Request) {
  const session = await verifyAdminRequest(request);
  if (!session) {
    return NextResponse.json(
      { success: false, error: "Unauthorized" },
      { status: 401 }
    );
  }

  const res = await listInquiryRecords();
  return NextResponse.json({
    success: true,
    data: res.data,
    isLiveSupabase: res.isLiveSupabase,
  });
}
