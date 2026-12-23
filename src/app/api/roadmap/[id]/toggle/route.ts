import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentWorkspaceSession } from "@/lib/data/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const ToggleSchema = z.object({
  is_completed: z.boolean(),
});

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
  const parsed = ToggleSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Format data tidak valid." }, { status: 400 });
  }

  // Demo mode updates client state gracefully without mutating database
  if (session.mode === "demo") {
    return NextResponse.json({
      ok: true,
      id,
      is_completed: parsed.data.is_completed,
      demo: true,
    });
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("roadmap_items")
    .update({
      is_completed: parsed.data.is_completed,
      completed_at: parsed.data.is_completed ? new Date().toISOString() : null,
    })
    .eq("id", id)
    .eq("user_id", session.userId)
    .select("id, is_completed")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: "Gagal menyimpan progres roadmap." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, ...data });
}
