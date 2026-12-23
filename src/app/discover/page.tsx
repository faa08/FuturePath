import { Suspense } from "react";
import { redirect } from "next/navigation";
import AppShell from "@/components/AppShell";
import DiscoverFlow, { type SavedAnswerEntry } from "@/components/DiscoverFlow";
import WorkspaceLoader from "@/components/WorkspaceLoader";
import { getCurrentWorkspaceSession } from "@/lib/data/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function DiscoverContent() {
  const session = await getCurrentWorkspaceSession();
  if (!session) redirect("/auth");

  let initialSessionId: string | null = null;
  let initialAnswers: SavedAnswerEntry[] = [];
  let alreadyCompleted = false;

  if (session.mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { data: latestSession } = await supabase
      .from("assessment_sessions")
      .select("id, status")
      .eq("user_id", session.userId)
      .order("started_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (latestSession) {
      initialSessionId = latestSession.id;
      alreadyCompleted = latestSession.status === "completed";

      const { data: rows } = await supabase
        .from("assessment_answers")
        .select(
          "step_number, dimension, scenario_context, question_prompt, options, selected_option_id, selected_label, reflection_text, is_ai_followup"
        )
        .eq("session_id", latestSession.id)
        .eq("user_id", session.userId)
        .order("step_number", { ascending: true });

      initialAnswers = (rows ?? []).map((r) => ({
        stepNumber: r.step_number,
        dimension: r.dimension,
        scenarioContext: r.scenario_context,
        questionPrompt: r.question_prompt,
        options: Array.isArray(r.options) ? r.options : [],
        selectedOptionId: r.selected_option_id ?? "",
        selectedLabel: r.selected_label ?? "",
        reflectionText: r.reflection_text ?? "",
        isAiFollowup: Boolean(r.is_ai_followup),
      }));
    }
  }

  return (
    <AppShell
      displayName={session.profile.display_name}
      isDemo={session.mode === "demo"}
    >
      <DiscoverFlow
        initialSessionId={initialSessionId}
        initialAnswers={initialAnswers}
        isDemo={session.mode === "demo"}
        alreadyCompleted={alreadyCompleted}
      />
    </AppShell>
  );
}

export default function DiscoverPage() {
  return (
    <Suspense fallback={<WorkspaceLoader />}>
      <DiscoverContent />
    </Suspense>
  );
}
