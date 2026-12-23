import { NextResponse } from "next/server";
import { z } from "zod";
import { AiServiceError, generateStructuredJson } from "@/lib/ai/gemini";
import { sanitizeUserText } from "@/lib/ai/safety";
import { getCurrentWorkspaceSession, getHomeDashboardData } from "@/lib/data/session";
import { GuideReplySchema } from "@/lib/schemas/ai";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const GuideRequestSchema = z.object({
  message: z.string().trim().min(2).max(600),
});

export async function GET() {
  const session = await getCurrentWorkspaceSession();
  if (!session) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }

  if (session.mode === "demo") {
    return NextResponse.json({ ok: true, messages: [] });
  }

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("guide_messages")
    .select("id, role, content, proposed_action, action_status, created_at")
    .eq("user_id", session.userId)
    .order("created_at", { ascending: true })
    .limit(20);

  return NextResponse.json({ ok: true, messages: data ?? [] });
}

export async function POST(request: Request) {
  const session = await getCurrentWorkspaceSession();
  if (!session) {
    return NextResponse.json(
      { error: "Silakan masuk atau buka mode demo terlebih dahulu." },
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = GuideRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Tulis pertanyaan minimal 2 huruf ya." },
      { status: 400 }
    );
  }

  const userMessage = sanitizeUserText(parsed.data.message, 600);
  const data = await getHomeDashboardData(session);

  // Build anonymized profile snapshot (zero PII sent to AI!)
  const skillCtx = data.skills
    .map((s) => `${s.skill_name} [${s.category}: ${s.status}]`)
    .join("; ");
  const insightCtx = data.insights
    .map(
      (i) =>
        `${i.title} (${i.evidence_type}, status:${i.hitl_status})${
          i.user_challenge_note ? ` — user mengoreksi: "${i.user_challenge_note}"` : ""
        }`
    )
    .join("; ");
  const careerCtx = data.careers
    .map((c) => `${c.title}${c.user_saved ? " (disimpan)" : ""}`)
    .join(", ");
  const rmDone = data.roadmap.filter((r) => r.is_completed).length;

  try {
    const aiRes = await generateStructuredJson({
      language: "id",
      temperature: 0.5,
      preferredSpeed: "fast",
      schema: GuideReplySchema,
      schemaHint: `{
  "reply": "string jawaban jujur, suportif, ringkas (maks 3-5 kalimat), berbasis bukti profil user",
  "evidence_referenced": ["string singkat rujukan bukti jika relevan"],
  "self_perception_note": "string opsional jika terlihat ketidaksesuaian persepsi diri",
  "proposed_action": null ATAU {
    "type": "add_roadmap_item | update_skill_status",
    "summary": "string ringkas aksi yang diusulkan untuk disetujui user",
    "payload": {
      "title": "judul item roadmap (jika add_roadmap_item)",
      "description": "deskripsi aksi nyata (jika add_roadmap_item)",
      "horizon": "short | medium | long",
      "item_type": "challenge | project | skill | goal | resource",
      "skill_name": "nama skill (jika update_skill_status)",
      "skill_status": "have | developing | want_to_learn | unexplored",
      "category": "technical | creative | communication | leadership | analytical | problem_solving | practical"
    }
  }
}`,
      prompt: `Kamu adalah AI Personal Guide di dalam FUTUREPATH. Kamu memahami seluruh profil berkembang remaja ini (tanpa mengetahui identitas pribadinya).

PROFIL SAAT INI:
- Tahap perjalanan: ${data.profile.discovery_stage} dari 4
- Skill: ${skillCtx || "belum dipetakan"}
- Insight potensi: ${insightCtx || "belum tersedia"}
- Arah karier: ${careerCtx || "belum dipilih"}
- Progres roadmap: ${rmDone}/${data.roadmap.length} selesai

PESAN USER:
"${userMessage}"

ATURAN:
- Jawab jujur, hangat, spesifik, dan berbasis bukti — jangan memuji kosong.
- Bantu user merefleksikan pilihannya, jelaskan trade-off, atau sarankan eksperimen nyata kecil.
- Jika user meminta saran aksi konkret, tantangan, menambah target roadmap, atau mengubah status skill, isi "proposed_action" (user tetap harus menekan tombol Setujui sebelum perubahan diterapkan!). Jika cuma ngobrol/bertanya biasa, biarkan "proposed_action": null.`,
    });

    const hasAction = Boolean(aiRes.data.proposed_action);
    let assistantMessageId = `ai-msg-${Date.now()}`;

    if (session.mode === "supabase") {
      const supabase = await createSupabaseServerClient();

      await supabase.from("guide_messages").insert({
        user_id: session.userId,
        role: "user",
        content: userMessage,
        action_status: "none",
      });

      const { data: savedAssistant } = await supabase
        .from("guide_messages")
        .insert({
          user_id: session.userId,
          role: "assistant",
          content: aiRes.data.reply,
          proposed_action: aiRes.data.proposed_action ?? null,
          action_status: hasAction ? "pending" : "none",
        })
        .select("id")
        .single();

      if (savedAssistant?.id) assistantMessageId = savedAssistant.id;
    }

    return NextResponse.json({
      ok: true,
      message: {
        id: assistantMessageId,
        role: "assistant",
        content: aiRes.data.reply,
        evidence_referenced: aiRes.data.evidence_referenced ?? [],
        self_perception_note: aiRes.data.self_perception_note ?? null,
        proposed_action: aiRes.data.proposed_action ?? null,
        action_status: hasAction ? "pending" : "none",
      },
    });
  } catch (err) {
    if (err instanceof AiServiceError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "AI Personal Guide sedang padat sesaat. Coba kirim ulang sebentar." },
      { status: 502 }
    );
  }
}
