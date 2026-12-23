import { Suspense } from "react";
import { redirect } from "next/navigation";
import AppShell from "@/components/AppShell";
import ExploreWorkspace, {
  type SavedSimulationRecord,
} from "@/components/ExploreWorkspace";
import WorkspaceLoader from "@/components/WorkspaceLoader";
import {
  getCurrentWorkspaceSession,
  getHomeDashboardData,
} from "@/lib/data/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { FutureSimulation } from "@/lib/schemas/ai";

async function ExploreContent() {
  const session = await getCurrentWorkspaceSession();
  if (!session) redirect("/auth");
  const data = await getHomeDashboardData(session);

  let initialSimulations: SavedSimulationRecord[] = [];

  if (session.mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { data: rows } = await supabase
      .from("future_simulations")
      .select(
        "id, created_at, scenario_question, path_a_data, path_b_data, comparison_summary, uncertainty_disclaimer"
      )
      .eq("user_id", session.userId)
      .order("created_at", { ascending: false })
      .limit(6);

    initialSimulations = (rows ?? []).map((r) => {
      const [summaryPart, questionPart] = String(r.comparison_summary || "").split(
        " — Pertanyaan kunci: "
      );
      return {
        id: r.id,
        created_at: r.created_at,
        simulation: {
          scenario_question: r.scenario_question,
          path_a: r.path_a_data,
          path_b: r.path_b_data,
          comparison_summary: summaryPart || r.comparison_summary,
          key_decision_question:
            questionPart || "Mana tantangan yang paling siap kamu hadapi tahun ini?",
          uncertainty_disclaimer: r.uncertainty_disclaimer,
        } as FutureSimulation,
      };
    });
  }

  return (
    <AppShell
      displayName={data.profile.display_name}
      isDemo={session.mode === "demo"}
    >
      <ExploreWorkspace
        initialCareers={data.careers}
        initialSimulations={initialSimulations}
        needsAssessment={data.completedAnswersCount < data.totalScenarioSteps}
      />
    </AppShell>
  );
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<WorkspaceLoader />}>
      <ExploreContent />
    </Suspense>
  );
}
