import { NextResponse } from "next/server";
import { AiServiceError, generateStructuredJson } from "@/lib/ai/gemini";
import { getCurrentWorkspaceSession, getHomeDashboardData } from "@/lib/data/session";
import { CareerExplorationSchema } from "@/lib/schemas/ai";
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
  const skillsSummary =
    data.skills.length > 0
      ? data.skills.map((s) => `- ${s.skill_name} [${s.category}] (${s.status})`).join("\n")
      : "- Belum ada skill spesifik yang ditambahkan user.";

  const insightsSummary =
    data.insights.length > 0
      ? data.insights
          .map(
            (i) =>
              `- ${i.title} (${i.evidence_type}, status: ${i.hitl_status}): ${i.summary}${
                i.user_challenge_note ? ` [Koreksi user: ${i.user_challenge_note}]` : ""
              }`
          )
          .join("\n")
      : "- Belum ada insight tersimpan.";

  try {
    const aiRes = await generateStructuredJson({
      language: "id",
      temperature: 0.5,
      preferredSpeed: "balanced",
      schema: CareerExplorationSchema,
      schemaHint: `{
  "summary_note": "string 1-2 kalimat bahwa rekomendasi bersifat eksploratif",
  "directions": [
    {
      "title": "string nama karier / arah",
      "overview": "string 1-2 kalimat singkat",
      "why_match": "string hubungkan dengan pola/skill/koreksi user",
      "relevant_skills": ["string", "..."],
      "skills_to_develop": ["string", "..."],
      "education_paths": ["string jurusan/jalur belajar"],
      "alternative_paths": ["string peran alternatif berdekatan"],
      "tradeoffs": [
        { "aspect": "string", "note": "string jujur tantangan/kompromi" }
      ],
      "real_world_experiment": "string eksperimen 5-7 hari yang bisa dicoba remaja",
      "match_signal": "exploratory | promising | strong_signal"
    }
  ],
  "disclaimer": "string singkat bahwa pilihan masih sangat terbuka"
}`,
      prompt: `Berikan 3 sampai 4 arah karier yang realistis untuk remaja Indonesia (15–19 tahun) berdasarkan profil berkembangnya.

PROFIL SKILL USER:
${skillsSummary}

INSIGHT POTENSI (TERMASUK KOREKSI USER):
${insightsSummary}

ATURAN:
- Utamakan koreksi user (hitl_status = revised) sebagai sinyal penting!
- Jangan mengunci user ke 1 profesi saja; berikan variasi yang saling berbeda beserta kompromi (trade-offs) jujurnya.
- Setiap arah WAJIB punya eksperimen dunia nyata yang bisa dilakukan remaja dalam 7 hari tanpa biaya besar.`,
    });

    let careers = aiRes.data.directions.map((d, idx) => ({
      id: `ai-car-${Date.now()}-${idx}`,
      ...d,
      user_saved: false,
    }));

    if (session.mode === "supabase") {
      const supabase = await createSupabaseServerClient();

      // Keep user's saved careers and refresh unsaved ones cleanly
      await supabase
        .from("career_explorations")
        .delete()
        .eq("user_id", session.userId)
        .eq("user_saved", false);

      const rows = aiRes.data.directions.map((d) => ({
        user_id: session.userId,
        title: d.title,
        overview: d.overview,
        why_match: d.why_match,
        relevant_skills: d.relevant_skills,
        skills_to_develop: d.skills_to_develop,
        education_paths: d.education_paths,
        alternative_paths: d.alternative_paths,
        tradeoffs: d.tradeoffs,
        real_world_experiment: d.real_world_experiment,
        match_signal: d.match_signal,
        user_saved: false,
      }));

      const { data: inserted } = await supabase
        .from("career_explorations")
        .insert(rows)
        .select(
          "id, title, overview, why_match, relevant_skills, skills_to_develop, education_paths, alternative_paths, tradeoffs, real_world_experiment, match_signal, user_saved"
        );

      if (inserted && inserted.length > 0) {
        careers = inserted.map((r) => ({
          ...r,
          relevant_skills: Array.isArray(r.relevant_skills) ? r.relevant_skills : [],
          skills_to_develop: Array.isArray(r.skills_to_develop) ? r.skills_to_develop : [],
          education_paths: Array.isArray(r.education_paths) ? r.education_paths : [],
          alternative_paths: Array.isArray(r.alternative_paths) ? r.alternative_paths : [],
          tradeoffs: Array.isArray(r.tradeoffs) ? r.tradeoffs : [],
        }));
      }

      await supabase
        .from("profiles")
        .update({ discovery_stage: 3 })
        .eq("id", session.userId)
        .lt("discovery_stage", 3);
    }

    return NextResponse.json({
      ok: true,
      summary_note: aiRes.data.summary_note,
      disclaimer: aiRes.data.disclaimer,
      careers,
    });
  } catch (err) {
    if (err instanceof AiServiceError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Layanan AI sedang padat sesaat. Coba lagi sebentar lagi." },
      { status: 502 }
    );
  }
}
