import { NextResponse } from "next/server";
import { z } from "zod";
import { AiServiceError, generateStructuredJson } from "@/lib/ai/gemini";
import { sanitizeUserText } from "@/lib/ai/safety";
import { getCurrentWorkspaceSession } from "@/lib/data/session";
import { InsightRevisionSchema } from "@/lib/schemas/ai";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const RespondSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("accept"),
    insightId: z.string().min(1),
  }),
  z.object({
    action: z.literal("challenge"),
    insightId: z.string().min(1),
    currentTitle: z.string().min(2).max(120),
    currentSummary: z.string().min(2).max(400),
    currentEvidence: z.string().min(2).max(400),
    challengeNote: z.string().trim().min(3).max(400),
  }),
]);

export async function POST(request: Request) {
  const session = await getCurrentWorkspaceSession();
  if (!session) {
    return NextResponse.json(
      { error: "Silakan masuk atau buka mode demo terlebih dahulu." },
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = RespondSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Tulis alasan koreksi minimal 3 huruf ya." },
      { status: 400 }
    );
  }

  const data = parsed.data;

  // --- ACTION 1: ACCEPT (Human approves AI hypothesis) ---
  if (data.action === "accept") {
    if (session.mode === "supabase") {
      const supabase = await createSupabaseServerClient();
      const { error } = await supabase
        .from("potential_insights")
        .update({ hitl_status: "accepted" })
        .eq("id", data.insightId)
        .eq("user_id", session.userId);

      if (error) {
        return NextResponse.json(
          { error: "Gagal menyimpan persetujuan insight." },
          { status: 500 }
        );
      }

      // Gently advance stage to 3 (Explore & Simulate)
      await supabase
        .from("profiles")
        .update({ discovery_stage: 3 })
        .eq("id", session.userId)
        .lt("discovery_stage", 3);
    }

    return NextResponse.json({
      ok: true,
      action: "accept",
      insightId: data.insightId,
      hitl_status: "accepted",
    });
  }

  // --- ACTION 2: CHALLENGE & REVISE (True Human-in-the-Loop!) ---
  const safeNote = sanitizeUserText(data.challengeNote, 400);

  try {
    const aiRes = await generateStructuredJson({
      language: "id",
      temperature: 0.45,
      preferredSpeed: "fast",
      schema: InsightRevisionSchema,
      schemaHint: `{
  "revised_title": "string tajam 3-7 kata yang lebih akurat",
  "revised_summary": "string 1-2 kalimat hasil penyesuaian jujur",
  "revised_evidence_explanation": "string sebutkan bahwa ini telah disesuaikan dengan koreksi user",
  "evidence_type": "self_assessed | ai_hypothesis | observed",
  "ai_revision_note": "string 1-2 kalimat menjelaskan apa yang diubah dan alasannya secara jujur",
  "follow_up_question": "string 1 pertanyaan refleksi singkat"
}`,
      prompt: `Seorang remaja (15–19 tahun) mengoreksi/menantang salah satu kesimpulan AI tentang dirinya.

KESIMPULAN AI SEBELUMNYA:
- Judul: "${data.currentTitle}"
- Ringkasan: "${data.currentSummary}"
- Bukti awal: "${data.currentEvidence}"

KOREKSI / BANTAHAN DARI USER:
"${safeNote}"

TUGAS:
1. Dengarkan perspektif user dengan serius — jangan bersikeras mempertahankan kesimpulan lama, tapi juga jangan asal memuji kosong.
2. Revisi judul, ringkasan, dan penjelasan bukti agar lebih akurat dan menghargai koreksi user.
3. Ubah "evidence_type" menjadi "self_assessed" jika sekarang bertumpu pada pengalaman nyata yang diceritakan user, atau "ai_hypothesis" jika masih perlu diuji.
4. Jelaskan dengan jujur apa yang berubah di "ai_revision_note".`,
    });

    if (session.mode === "supabase") {
      const supabase = await createSupabaseServerClient();
      const { error } = await supabase
        .from("potential_insights")
        .update({
          title: aiRes.data.revised_title,
          summary: aiRes.data.revised_summary,
          evidence_explanation: aiRes.data.revised_evidence_explanation,
          evidence_type: aiRes.data.evidence_type,
          hitl_status: "revised",
          user_challenge_note: safeNote,
          ai_revision_note: `${aiRes.data.ai_revision_note} — Refleksi lanjutan: ${aiRes.data.follow_up_question}`,
        })
        .eq("id", data.insightId)
        .eq("user_id", session.userId);

      if (error) {
        return NextResponse.json(
          { error: "Gagal menyimpan hasil revisi ke database." },
          { status: 500 }
        );
      }

      await supabase
        .from("profiles")
        .update({ discovery_stage: 3 })
        .eq("id", session.userId)
        .lt("discovery_stage", 3);
    }

    return NextResponse.json({
      ok: true,
      action: "challenge",
      insightId: data.insightId,
      hitl_status: "revised",
      user_challenge_note: safeNote,
      revision: aiRes.data,
    });
  } catch (err) {
    if (err instanceof AiServiceError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "AI sedang padat sesaat. Coba kirim koreksimu lagi sebentar." },
      { status: 502 }
    );
  }
}
