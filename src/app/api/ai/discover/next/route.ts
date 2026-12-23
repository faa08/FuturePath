import { NextResponse } from "next/server";
import { z } from "zod";
import { generateStructuredJson } from "@/lib/ai/gemini";
import { sanitizeUserText } from "@/lib/ai/safety";
import { getCurrentWorkspaceSession } from "@/lib/data/session";
import {
  CORE_SCENARIOS,
  FALLBACK_FOLLOWUPS,
  TOTAL_SCENARIO_STEPS,
} from "@/lib/data/scenarios";
import { AdaptiveNextQuestionSchema } from "@/lib/schemas/ai";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const AnswerEntrySchema = z.object({
  stepNumber: z.number().int().min(1).max(TOTAL_SCENARIO_STEPS),
  dimension: z.string(),
  scenarioContext: z.string(),
  questionPrompt: z.string(),
  options: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      signal_hint: z.string(),
    })
  ),
  selectedOptionId: z.string().min(1),
  selectedLabel: z.string().min(1),
  reflectionText: z.string().max(400).optional().default(""),
  isAiFollowup: z.boolean().default(false),
});

const RequestSchema = z.object({
  sessionId: z.string().uuid().nullable().optional(),
  currentAnswer: AnswerEntrySchema,
  history: z.array(AnswerEntrySchema).max(TOTAL_SCENARIO_STEPS),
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
  const parsed = RequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Format jawaban belum valid. Coba ulangi." },
      { status: 400 }
    );
  }

  const { currentAnswer, history } = parsed.data;
  let activeSessionId = parsed.data.sessionId ?? null;
  let savedAnswerId: string | null = null;

  // Persist answer in Supabase for real logged-in users
  if (session.mode === "supabase") {
    const supabase = await createSupabaseServerClient();

    if (!activeSessionId) {
      const { data: created, error: sessionErr } = await supabase
        .from("assessment_sessions")
        .insert({
          user_id: session.userId,
          status: "in_progress",
          total_steps: TOTAL_SCENARIO_STEPS,
        })
        .select("id")
        .single();

      if (sessionErr || !created) {
        return NextResponse.json(
          { error: "Gagal membuat sesi eksplorasi di database." },
          { status: 500 }
        );
      }
      activeSessionId = created.id;
    }

    // Remove previous answer at same step if user went back/re-answered
    await supabase
      .from("assessment_answers")
      .delete()
      .eq("session_id", activeSessionId)
      .eq("user_id", session.userId)
      .eq("step_number", currentAnswer.stepNumber);

    const { data: insertedAnswer, error: answerErr } = await supabase
      .from("assessment_answers")
      .insert({
        session_id: activeSessionId,
        user_id: session.userId,
        step_number: currentAnswer.stepNumber,
        dimension: currentAnswer.dimension,
        scenario_context: currentAnswer.scenarioContext,
        question_prompt: currentAnswer.questionPrompt,
        options: currentAnswer.options,
        selected_option_id: currentAnswer.selectedOptionId,
        selected_label: currentAnswer.selectedLabel,
        reflection_text: sanitizeUserText(currentAnswer.reflectionText, 400),
        is_ai_followup: currentAnswer.isAiFollowup,
      })
      .select("id")
      .single();

    if (answerErr) {
      return NextResponse.json(
        { error: "Gagal menyimpan jawabanmu. Coba ulangi." },
        { status: 500 }
      );
    }
    savedAnswerId = insertedAnswer?.id ?? null;
  }

  const nextStep = currentAnswer.stepNumber + 1;

  // All 6 scenarios answered — ready for Potential Analysis
  if (nextStep > TOTAL_SCENARIO_STEPS) {
    return NextResponse.json({
      ok: true,
      sessionId: activeSessionId,
      savedAnswerId,
      completed: true,
      nextQuestion: null,
    });
  }

  // Steps 2 & 3 come immediately from curated core scenarios (0 latency)
  const coreNext = CORE_SCENARIOS.find((s) => s.stepNumber === nextStep);
  if (coreNext) {
    return NextResponse.json({
      ok: true,
      sessionId: activeSessionId,
      savedAnswerId,
      completed: false,
      nextQuestion: coreNext,
      modelUsed: "curated-core",
      usedFallback: false,
    });
  }

  // Steps 4–6: LIVE Gemini adaptive follow-up tailored to user's history!
  const transcript = history
    .sort((a, b) => a.stepNumber - b.stepNumber)
    .map((h) => {
      const refl = h.reflectionText?.trim()
        ? ` | Refleksi user: "${sanitizeUserText(h.reflectionText, 240)}"`
        : "";
      return `Langkah ${h.stepNumber} (${h.dimension}): ${h.scenarioContext} -> Dipilih: "${h.selectedLabel}"${refl}`;
    })
    .join("\n");

  const targetFocus =
    nextStep === 4
      ? "Gali lebih dalam ketegangan/pola unik yang muncul dari jawaban 1–3 (misal antara sisi kreatif vs analitis, atau mandiri vs memimpin)."
      : nextStep === 5
        ? "Uji bagaimana user bereaksi saat menghadapi kegagalan, ketidakpastian, atau kritik pada topik yang relevan dengan jawabannya."
        : "Gali nilai pribadi, ritme belajar ideal, atau eksperimen kecil yang paling cocok untuk langkah nyata pertamanya.";

  try {
    const aiRes = await generateStructuredJson({
      language: "id",
      temperature: 0.6,
      preferredSpeed: "fast",
      schema: AdaptiveNextQuestionSchema,
      schemaHint: `{
  "dimension": "string (2-4 kata)",
  "scenario_context": "string (1-2 kalimat situasi remaja SMA/SMK Indonesia yang relatable)",
  "question_prompt": "string (1 pertanyaan tajam dan singkat)",
  "adaptation_reason": "string (1 kalimat jujur: kenapa pertanyaan ini dipilih berdasarkan jawaban sebelumnya)",
  "options": [
    { "id": "opt_1", "label": "string singkat & natural", "signal_hint": "string 2-5 kata" },
    ... 3 sampai 4 pilihan berbeda
  ]
}`,
      prompt: `Kamu sedang memandu remaja Indonesia (usia 15–19) dalam sesi "Kenali Diri" langkah ${nextStep} dari ${TOTAL_SCENARIO_STEPS}.

RIWAYAT JAWABAN USER SEJAUH INI:
${transcript}

TUGAS:
Buat 1 skenario lanjutan adaptif untuk langkah ${nextStep}.
Fokus langkah ini: ${targetFocus}

Aturan:
- Sebutkan secara halus alasan adaptasi di "adaptation_reason" yang merujuk pada pilihan user sebelumnya.
- Pilihan jawaban harus setara kualitasnya (tidak ada jawaban "paling benar" atau "paling bagus").
- Jangan mengulang konteks acara sekolah/tugas kelompok yang sama persis dengan langkah sebelumnya.`,
    });

    return NextResponse.json({
      ok: true,
      sessionId: activeSessionId,
      savedAnswerId,
      completed: false,
      nextQuestion: {
        stepNumber: nextStep,
        isAiFollowup: true,
        ...aiRes.data,
      },
      modelUsed: aiRes.modelUsed,
      usedFallback: aiRes.usedFallbackModel,
    });
  } catch {
    // Graceful fallback so user/judge demo is NEVER dead-ended
    const fallback = FALLBACK_FOLLOWUPS[nextStep] ?? FALLBACK_FOLLOWUPS[6];
    return NextResponse.json({
      ok: true,
      sessionId: activeSessionId,
      savedAnswerId,
      completed: false,
      nextQuestion: {
        stepNumber: nextStep,
        isAiFollowup: false,
        ...fallback,
      },
      modelUsed: "fallback-curated",
      usedFallback: true,
    });
  }
}
