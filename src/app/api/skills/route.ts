import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentWorkspaceSession } from "@/lib/data/session";
import { SkillCategorySchema, SkillStatusSchema } from "@/lib/schemas/ai";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const CreateSkillSchema = z.object({
  skill_name: z.string().trim().min(2).max(60),
  category: SkillCategorySchema,
  status: SkillStatusSchema,
  user_note: z.string().max(240).optional().default(""),
});

export async function POST(request: Request) {
  const session = await getCurrentWorkspaceSession();
  if (!session) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = CreateSkillSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Lengkapi nama skill (minimal 2 huruf), kategori, dan status." },
      { status: 400 }
    );
  }

  const confidenceByStatus = {
    have: 80,
    developing: 58,
    want_to_learn: 35,
    unexplored: 50,
  } as const;

  if (session.mode === "demo") {
    return NextResponse.json({
      ok: true,
      demo: true,
      skill: {
        id: `demo-skill-${Date.now()}`,
        ...parsed.data,
        confidence: confidenceByStatus[parsed.data.status],
        source: "user" as const,
      },
    });
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("user_skills")
    .upsert(
      {
        user_id: session.userId,
        skill_name: parsed.data.skill_name,
        category: parsed.data.category,
        status: parsed.data.status,
        confidence: confidenceByStatus[parsed.data.status],
        source: "user",
        user_note: parsed.data.user_note,
      },
      { onConflict: "user_id,skill_name" }
    )
    .select("id, category, skill_name, status, confidence, source, user_note")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: "Gagal menambahkan skill. Coba ulangi lagi." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, skill: data });
}
