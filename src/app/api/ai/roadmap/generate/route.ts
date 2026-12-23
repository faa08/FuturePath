import { NextResponse } from "next/server";
import { AiServiceError, generateStructuredJson } from "@/lib/ai/gemini";
import { getCurrentWorkspaceSession, getHomeDashboardData } from "@/lib/data/session";
import { RoadmapGenerationSchema } from "@/lib/schemas/ai";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST() {
  const session = await getCurrentWorkspaceSession();
  if (!session) {
    return NextResponse.json(
      { error: "Silakan masuk atau buka mode demo terlebih dahulu." },
      { status: 401 }
    );
  }

  const data = await getHomeDashboardData(session);
  const skillsSummary = data.skills
    .map((s) => `- ${s.skill_name} (${s.status})`)
    .join("\n");
  const insightsSummary = data.insights
    .map((i) => `- ${i.title} [${i.hitl_status}]: ${i.summary}`)
    .join("\n");
  const careersSummary = data.careers
    .map((c) => `- ${c.title}${c.user_saved ? " [DISIMPAN USER]" : ""}`)
    .join("\n");

  try {
    const aiRes = await generateStructuredJson({
      language: "id",
      temperature: 0.5,
      preferredSpeed: "balanced",
      schema: RoadmapGenerationSchema,
      schemaHint: `{
  "focus_theme": "string 1 kalimat tema pengembangan",
  "items": [
    {
      "horizon": "short | medium | long",
      "item_type": "goal | skill | project | challenge | resource",
      "title": "string 4-8 kata konkret",
      "description": "string 1 kalimat aksi nyata",
      "linked_skill": "string opsional",
      "resource_hint": "string saran belajar praktis & gratis"
    }
  ],
  "encouragement_note": "string singkat suportif & realistis (tanpa pujian kosong)"
}`,
      prompt: `Susun Personal Growth Roadmap yang realistis untuk remaja Indonesia (15–19 tahun).

SKILL SAAT INI:
${skillsSummary || "- Masih tahap eksplorasi awal"}

INSIGHT POTENSI:
${insightsSummary || "- Belum tersedia"}

ARAH KARIER YANG SEDANG DIJELAJAHI:
${careersSummary || "- Masih terbuka"}

ATURAN:
- Buat 7 sampai 8 item terbagi seimbang: 3 "short" (1–4 minggu ke depan), 3 "medium" (2–6 bulan), dan 2 "long" (6–18 bulan).
- Utamakan karier yang disimpan user & skill berstatus "developing" / "want_to_learn" / "unexplored".
- Harus berisi kombinasi proyek mini, tantangan praktis, skill, dan tujuan realistis.`,
    });

    let items = aiRes.data.items.map((it, idx) => ({
      id: `ai-rm-${Date.now()}-${idx}`,
      horizon: it.horizon,
      item_type: it.item_type,
      title: it.title,
      description: it.description,
      linked_skill: it.linked_skill ?? null,
      resource_hint: it.resource_hint ?? null,
      is_completed: false,
      proposed_by: "system" as const,
      hitl_approved: true,
    }));

    if (session.mode === "supabase") {
      const supabase = await createSupabaseServerClient();

      // Keep completed items intact as progress history!
      await supabase
        .from("roadmap_items")
        .delete()
        .eq("user_id", session.userId)
        .eq("is_completed", false)
        .eq("proposed_by", "system");

      const rows = aiRes.data.items.map((it, idx) => ({
        user_id: session.userId,
        horizon: it.horizon,
        item_type: it.item_type,
        title: it.title,
        description: it.description,
        linked_skill: it.linked_skill ?? null,
        resource_hint: it.resource_hint ?? null,
        is_completed: false,
        proposed_by: "system",
        hitl_approved: true,
        sort_order: idx + 1,
      }));

      await supabase.from("roadmap_items").insert(rows);

      const { data: allRows } = await supabase
        .from("roadmap_items")
        .select(
          "id, horizon, item_type, title, description, linked_skill, resource_hint, is_completed, proposed_by, hitl_approved"
        )
        .eq("user_id", session.userId)
        .order("sort_order", { ascending: true });

      if (allRows) {
        items = allRows;
      }

      await supabase
        .from("profiles")
        .update({ discovery_stage: 4 })
        .eq("id", session.userId);
    }

    return NextResponse.json({
      ok: true,
      focus_theme: aiRes.data.focus_theme,
      encouragement_note: aiRes.data.encouragement_note,
      items,
    });
  } catch (err) {
    if (err instanceof AiServiceError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "AI sedang padat sesaat. Coba susun ulang roadmap sebentar lagi." },
      { status: 502 }
    );
  }
}
