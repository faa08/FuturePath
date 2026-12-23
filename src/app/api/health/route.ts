import { NextResponse } from "next/server";
import {
  getPrimaryGeminiModel,
  getPrimaryGroqModel,
  isGeminiConfigured,
  isGroqConfigured,
} from "@/lib/ai/gemini";
import { isSupabaseConfigured } from "@/lib/supabase/config";

/**
 * Safe configuration health check — never returns secret values.
 */
export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "FUTUREPATH",
    supabaseConfigured: isSupabaseConfigured(),
    googleAiConfigured: isGeminiConfigured(),
    googleModel: getPrimaryGeminiModel(),
    groqConfigured: isGroqConfigured(),
    groqModel: getPrimaryGroqModel(),
    demoModeEnabled: process.env.DEMO_MODE_ENABLED !== "false",
  });
}

