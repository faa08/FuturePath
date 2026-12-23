import { NextResponse } from "next/server";
import { z } from "zod";
import { AiServiceError, generateStructuredJson } from "@/lib/ai/gemini";
import { sanitizeUserText } from "@/lib/ai/safety";
import { getCurrentWorkspaceSession } from "@/lib/data/session";
import { PotentialAnalysisSchema } from "@/lib/schemas/ai";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const AnalyzeRequestSchema = z.object({
  sessionId: z.string().uuid().nullable().optional(),
  answers: z
    .array(
      z.object({
        stepNumber: z.number().int().min(1).max(10),
        dimension: z.string(),
        scenarioContext: z.string(),
        questionPrompt: z.string(),
        selectedLabel: z.string(),
        reflectionText: z.string().optional().default(""),
      })
    )
    .min(3),
});

export async function POST(request: Request) {
  const session = await getCurrentWorkspaceSession();
  if (!session) {
    return NextResponse.json(
      { error: "Silakan masuk atau buka mode demo terlebih dahulu." },
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = AnalyzeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Minimal 3 skenario perlu dijawab sebelum dianalisis." },
      { status: 400 }
    );
  }

  const { sessionId, answers } = parsed.data;
  const transcript = answers
    .sort((a, b) => a.stepNumber - b.stepNumber)
    .map((a) => {
      const refl = a.reflectionText?.trim()
        ? ` | Refleksi: "${sanitizeUserText(a.reflectionText, 240)}"`
        : "";
      return `Skenario #${a.stepNumber} [${a.dimension}]: ${a.scenarioContext} -> "${a.selectedLabel}"${refl}`;
    })
    .join("\n");

  try {
    const aiRes = await generateStructuredJson({
      language: "id",
      temperature: 0.45,
      schema: PotentialAnalysisSchema,
      schemaHint: `{
  "overall_pattern": "string (ringkasan pola 1-2 kalimat jujur, bukan vonis)",
  "dimension_scores": {
    "Kreativitas": 0-100,
    "Analitis": 0-100,
    "Komunikasi": 0-100,
    "Kepemimpinan": 0-100,
    "Teknis": 0-100,
    "Pemecahan Masalah": 0-100
  },
  "suggested_skills": [
    {
      "category": "technical | creative | communication | leadership | analytical | problem_solving | practical",
      "skill_name": "string 2-5 kata",
      "suggested_status": "have | developing | want_to_learn | unexplored",
      "reason": "string singkat"
    }
  ],
  "insights": [
    {
      "kind": "strength | excellence_area | development_opportunity | underexplored_interest | hidden_capability | pattern",
      "title": "string tajam 3-7 kata",
      "summary": "string 1-2 kalimat",
      "evidence_explanation": "string sebutkan Skenario #berapa sebagai bukti",
      "evidence_type": "observed | self_assessed | ai_hypothesis",
      "evidence_step_numbers": [1, 3],
      "uncertainty_note": "string singkat batasan kesimpulan"
    }
  ],
  "disclaimer": "string jujur bahwa hasil ini eksploratif & bukan tes psikologi permanen"
}`,
      prompt: `Analisis seluruh jawaban skenario remaja ini secara objektif, jujur, dan berbasis bukti.

DATA JAWABAN USER:
${transcript}

ATURAN PENTING:
- Buat 4 sampai 6 insights dengan variasi "kind" (kekuatan, peluang pengembangan, minat yang belum dieksplorasi, potensi tersembunyi, pola).
- Setiap insight WAJIB merujuk nomor skenario nyata di "evidence_step_numbers" dan "evidence_explanation".
- Bedakan dengan jujur antara "observed" (langsung terlihat dari pilihan), "self_assessed" (dari refleksi user), dan "ai_hypothesis" (tafsiran tentatif AI).
- Jangan memuji berlebihan atau memberi label permanen.
- Pada "suggested_skills", berikan 5 sampai 7 skill lintas kategori termasuk minimal 1 skill dengan status "unexplored" (jangan menganggap belum diuji = tidak mampu).`,
    });

    // Save insights, suggested skills, and stage progression in Supabase for real users
    let savedInsightsCount = aiRes.data.insights.length;
    if (session.mode === "supabase") {
      const supabase = await createSupabaseServerClient();

      // Build step_number -> UUID map for true database evidence linking
      const stepToUuid = new Map<number, string>();
      if (sessionId) {
        const { data: dbAnswers } = await supabase
          .from("assessment_answers")
          .select("id, step_number")
          .eq("session_id", sessionId)
          .eq("user_id", session.userId);

        for (const row of dbAnswers ?? []) {
          stepToUuid.set(row.step_number, row.id);
        }

        await supabase
          .from("assessment_sessions")
          .update({
            status: "completed",
            dimension_signals: aiRes.data.dimension_scores,
            completed_at: new Date().toISOString(),
          })
          .eq("id", sessionId)
          .eq("user_id", session.userId);
      }

      // Clear previous pending AI insights from this session so re-runs stay clean
      if (sessionId) {
        await supabase
          .from("potential_insights")
          .delete()
          .eq("user_id", session.userId)
          .eq("session_id", sessionId);
      }

      const insightRows = aiRes.data.insights.map((ins) => ({
        user_id: session.userId,
        session_id: sessionId ?? null,
        kind: ins.kind,
        title: ins.title,
        summary: ins.summary,
        evidence_explanation: ins.evidence_explanation,
        evidence_type: ins.evidence_type,
        evidence_refs: ins.evidence_step_numbers
          .map((n) => stepToUuid.get(n))
          .filter((v): v is string => Boolean(v)),
        uncertainty_note: ins.uncertainty_note,
        hitl_status: "pending" as const,
      }));

      const { data: insertedInsights } = await supabase
        .from("potential_insights")
        .insert(insightRows)
        .select("id");
      savedInsightsCount = insertedInsights?.length ?? insightRows.length;

      // Insert suggested skills WITHOUT overwriting user's manual edits (ignoreDuplicates)
      const skillRows = aiRes.data.suggested_skills.map((sk) => ({
        user_id: session.userId,
        category: sk.category,
        skill_name: sk.skill_name,
        status: sk.suggested_status,
        source: "assessment" as const,
        user_note: sk.reason,
      }));

      await supabase
        .from("user_skills")
        .upsert(skillRows, { onConflict: "user_id,skill_name", ignoreDuplicates: true });

      // Advance discovery_stage to at least 2 (Skill & Potential Review)
      const { data: currentProfile } = await supabase
        .from("profiles")
        .select("discovery_stage")
        .eq("id", session.userId)
        .maybeSingle();

      if ((currentProfile?.discovery_stage ?? 1) < 2) {
        await supabase
          .from("profiles")
          .update({ discovery_stage: 2 })
          .eq("id", session.userId);
      }
    }

    return NextResponse.json({
      ok: true,
      analysis: aiRes.data,
      savedInsightsCount,
      modelUsed: aiRes.modelUsed,
      usedFallback: aiRes.usedFallbackModel,
      persistedToDb: session.mode === "supabase",
    });
  } catch (err) {
    if (err instanceof AiServiceError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: "Analisis AI sedang sibuk. Coba ulangi beberapa detik lagi." },
      { status: 502 }
    );
  }
}
