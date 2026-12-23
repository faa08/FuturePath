import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentWorkspaceSession } from "@/lib/data/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const SaveSchema = z.object({ user_saved: z.boolean() });

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentWorkspaceSession();
  if (!session) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = SaveSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Format tidak valid." }, { status: 400 });
  }

  if (session.mode === "demo") {
    return NextResponse.json({ ok: true, id, user_saved: parsed.data.user_saved, demo: true });
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("career_explorations")
    .update({ user_saved: parsed.data.user_saved })
    .eq("id", id)
    .eq("user_id", session.userId);

  if (error) {
    return NextResponse.json({ error: "Gagal menyimpan arah karier." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, id, user_saved: parsed.data.user_saved });
}
