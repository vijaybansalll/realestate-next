import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase";
import { siteConfig } from "@/config/site";

export function GET() {
  return NextResponse.json(
    {
      ok: true,
      service: siteConfig.name,
      supabaseConfigured: isSupabaseConfigured(),
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
