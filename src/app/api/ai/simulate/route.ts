import { NextResponse } from "next/server";
import { z } from "zod";
import { AiServiceError, generateStructuredJson } from "@/lib/ai/gemini";
import { sanitizeUserText } from "@/lib/ai/safety";
import { getCurrentWorkspaceSession } from "@/lib/data/session";
import { FutureSimulationSchema } from "@/lib/schemas/ai";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const SimulateRequestSchema = z.object({
  pathA: z.string().trim().min(2).max(80),
  pathB: z.string().trim().min(2).max(80),
  question: z.string().trim().max(180).optional().default(""),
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
  const parsed = SimulateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Isi kedua jalur yang ingin kamu bandingkan (minimal 2 huruf)." },
      { status: 400 }
    );
  }

  const pathA = sanitizeUserText(parsed.data.pathA, 80);
  const pathB = sanitizeUserText(parsed.data.pathB, 80);
  const question = sanitizeUserText(
    parsed.data.question || `Bagaimana jika aku memilih ${pathA} dibanding ${pathB}?`,
    180
  );

  try {
    const aiRes = await generateStructuredJson({
      language: "id",
      temperature: 0.5,
      preferredSpeed: "balanced",
      schema: FutureSimulationSchema,
      schemaHint: `{
  "scenario_question": "string pertanyaan simulasi",
  "path_a": {
    "title": "${pathA}",
    "tagline": "string ringkas 1 kalimat",
    "learning_time_months": { "min": 6, "max": 18 },
    "required_skills": ["3-5 skill nyata spesifik untuk ${pathA}"],
    "education_requirements": ["string"],
    "opportunities": ["string"],
    "challenges": ["string"],
    "alternative_routes": ["string"],
    "first_7_day_test": "string eksperimen nyata 7 hari"
  },
  "path_b": {
    "title": "${pathB}",
    "tagline": "string ringkas 1 kalimat",
    "learning_time_months": { "min": 6, "max": 18 },
    "required_skills": ["3-5 skill nyata spesifik untuk ${pathB}"],
    "education_requirements": ["string"],
    "opportunities": ["string"],
    "challenges": ["string"],
    "alternative_routes": ["string"],
    "first_7_day_test": "string eksperimen nyata 7 hari"
  },
  "comparison_summary": "string perbandingan jujur & netral 2-3 kalimat",
  "key_decision_question": "string 1 pertanyaan reflektif penentu",
  "uncertainty_disclaimer": "string tegas bahwa ini skenario, bukan prediksi pasti"
}`,
      prompt: `Buat simulasi skenario "What-If" berdampingan yang objektif untuk remaja Indonesia (15–19 tahun).

PERTANYAAN SIMULASI: "${question}"
JALUR A: "${pathA}"
JALUR B: "${pathB}"

ATURAN:
- Bandingkan keduanya secara seimbang dan netral (jangan bias memihak satu jalur).
- Untuk "required_skills", analisis secara mandiri & objektif skill nyata yang benar-benar dibutuhkan di dunia studi/kerja untuk masing-masing jalur ("${pathA}" dan "${pathB}"), berisi 3–5 skill spesifik yang membedakan kedua jalur tersebut.
- Estimasi "learning_time_months" harus masuk akal untuk pemula hingga siap bikin proyek nyata.
- Selalu gunakan sapaan akrab "kamu" (jangan "Anda").
- Selalu tekankan di "uncertainty_disclaimer" bahwa ini adalah skenario eksploratif, bukan ramalan pasti.`,
    });

    let savedId = `sim-${Date.now()}`;
    if (session.mode === "supabase") {
      const supabase = await createSupabaseServerClient();
      const { data: inserted } = await supabase
        .from("future_simulations")
        .insert({
          user_id: session.userId,
          scenario_question: aiRes.data.scenario_question,
          path_a_title: aiRes.data.path_a.title,
          path_b_title: aiRes.data.path_b.title,
          path_a_data: aiRes.data.path_a,
          path_b_data: aiRes.data.path_b,
          comparison_summary: `${aiRes.data.comparison_summary} — Pertanyaan kunci: ${aiRes.data.key_decision_question}`,
          uncertainty_disclaimer: aiRes.data.uncertainty_disclaimer,
        })
        .select("id")
        .single();

      if (inserted?.id) savedId = inserted.id;
    }

    return NextResponse.json({
      ok: true,
      id: savedId,
      simulation: aiRes.data,
    });
  } catch (err) {
    if (err instanceof AiServiceError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Layanan AI sedang padat sesaat. Coba jalankan simulasi lagi sebentar." },
      { status: 502 }
    );
  }
}
