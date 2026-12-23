import { NextResponse } from "next/server";
import { DEMO_COOKIE_NAME } from "@/lib/data/demo-profile";

export async function POST() {
  if (process.env.DEMO_MODE_ENABLED === "false") {
    return NextResponse.json(
      { error: "Mode demo sedang dinonaktifkan." },
      { status: 403 }
    );
  }

  const res = NextResponse.json({ ok: true, redirectTo: "/home" });
  res.cookies.set(DEMO_COOKIE_NAME, "1", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24, // 24 hours
    secure: process.env.NODE_ENV === "production",
  });
  return res;
}
