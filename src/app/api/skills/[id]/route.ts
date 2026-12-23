import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentWorkspaceSession } from "@/lib/data/session";
import { SkillStatusSchema } from "@/lib/schemas/ai";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const UpdateSkillSchema = z.object({
  status: SkillStatusSchema.optional(),
  user_note: z.string().max(240).optional(),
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
  const parsed = UpdateSkillSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Format pembaruan tidak valid." }, { status: 400 });
  }

  if (session.mode === "demo") {
    return NextResponse.json({ ok: true, id, demo: true, ...parsed.data });
  }

  const confidenceByStatus = {
    have: 80,
    developing: 58,
    want_to_learn: 35,
    unexplored: 50,
  } as const;

  const updates: Record<string, unknown> = {};
  if (parsed.data.status) {
    updates.status = parsed.data.status;
    updates.confidence = confidenceByStatus[parsed.data.status];
  }
  if (parsed.data.user_note !== undefined) {
    updates.user_note = parsed.data.user_note;
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("user_skills")
    .update(updates)
    .eq("id", id)
    .eq("user_id", session.userId)
    .select("id, category, skill_name, status, confidence, source, user_note")
    .single();

  if (error || !data) {
    return NextResponse.json({ error: "Gagal menyimpan perubahan skill." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, skill: data });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentWorkspaceSession();
  if (!session) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }

  const { id } = await context.params;
  if (session.mode === "demo") {
    return NextResponse.json({ ok: true, id, demo: true });
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("user_skills")
    .delete()
    .eq("id", id)
    .eq("user_id", session.userId);

  if (error) {
    return NextResponse.json({ error: "Gagal menghapus skill." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, id });
}
