import { Suspense } from "react";
import { redirect } from "next/navigation";
import AppShell from "@/components/AppShell";
import SelfReportView, {
  type LatestSimulationSummary,
} from "@/components/SelfReportView";
import WorkspaceLoader from "@/components/WorkspaceLoader";
import {
  getCurrentWorkspaceSession,
  getHomeDashboardData,
} from "@/lib/data/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function ReportContent() {
  const session = await getCurrentWorkspaceSession();
  if (!session) redirect("/auth");

  const data = await getHomeDashboardData(session);

  let latestSimulation: LatestSimulationSummary | null = null;
  if (session.mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { data: simRow } = await supabase
      .from("future_simulations")
      .select(
        "scenario_question, path_a_title, path_b_title, comparison_summary"
      )
      .eq("user_id", session.userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (simRow) {
      const [summaryPart, questionPart] = String(
        simRow.comparison_summary || ""
      ).split(" — Pertanyaan kunci: ");
      latestSimulation = {
        scenario_question: simRow.scenario_question,
        path_a_title: simRow.path_a_title,
        path_b_title: simRow.path_b_title,
        comparison_summary: summaryPart || simRow.comparison_summary,
        key_decision_question:
          questionPart ||
          "Apa satu eksperimen kecil yang bisa kamu coba minggu ini?",
      };
    }
  }

  const generatedDateLabel = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  return (
    <AppShell
      displayName={data.profile.display_name}
      isDemo={session.mode === "demo"}
    >
      <SelfReportView
        data={data}
        latestSimulation={latestSimulation}
        generatedDateLabel={generatedDateLabel}
      />
    </AppShell>
  );
}

export default function ReportPage() {
  return (
    <Suspense fallback={<WorkspaceLoader />}>
      <ReportContent />
    </Suspense>
  );
}
