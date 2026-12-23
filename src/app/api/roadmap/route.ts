import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentWorkspaceSession } from "@/lib/data/session";
import { RoadmapHorizonSchema } from "@/lib/schemas/ai";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const CreateRoadmapSchema = z.object({
  horizon: RoadmapHorizonSchema,
  item_type: z.enum(["goal", "skill", "project", "challenge", "resource"]).default("goal"),
  title: z.string().trim().min(3).max(90),
  description: z.string().trim().min(4).max(240),
  linked_skill: z.string().max(60).optional().nullable(),
});

export async function POST(request: Request) {
  const session = await getCurrentWorkspaceSession();
  if (!session) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = CreateRoadmapSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Lengkapi judul (min 3 huruf) dan deskripsi target." },
      { status: 400 }
    );
  }

  if (session.mode === "demo") {
    return NextResponse.json({
      ok: true,
      demo: true,
      item: {
        id: `demo-rm-${Date.now()}`,
        ...parsed.data,
        linked_skill: parsed.data.linked_skill ?? null,
        resource_hint: null,
        is_completed: false,
        proposed_by: "user" as const,
        hitl_approved: true,
      },
    });
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("roadmap_items")
    .insert({
      user_id: session.userId,
      horizon: parsed.data.horizon,
      item_type: parsed.data.item_type,
      title: parsed.data.title,
      description: parsed.data.description,
      linked_skill: parsed.data.linked_skill ?? null,
      is_completed: false,
      proposed_by: "user",
      hitl_approved: true,
      sort_order: 99,
    })
    .select(
      "id, horizon, item_type, title, description, linked_skill, resource_hint, is_completed, proposed_by, hitl_approved"
    )
    .single();

  if (error || !data) {
    return NextResponse.json({ error: "Gagal menambah target roadmap." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, item: data });
}
