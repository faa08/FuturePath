import { NextResponse } from "next/server";
import { DEMO_COOKIE_NAME } from "@/lib/data/demo-profile";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST() {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      await supabase.auth.signOut();
    } catch {
      // Ignore upstream sign-out errors and clear demo cookie cleanly
    }
  }

  const res = NextResponse.json({ ok: true, redirectTo: "/" });
  res.cookies.delete(DEMO_COOKIE_NAME);
  return res;
}
