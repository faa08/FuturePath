import { Suspense } from "react";
import { redirect } from "next/navigation";
import AppShell from "@/components/AppShell";
import RoadmapWorkspace from "@/components/RoadmapWorkspace";
import WorkspaceLoader from "@/components/WorkspaceLoader";
import {
  getCurrentWorkspaceSession,
  getHomeDashboardData,
} from "@/lib/data/session";

async function RoadmapContent() {
  const session = await getCurrentWorkspaceSession();
  if (!session) redirect("/auth");
  const data = await getHomeDashboardData(session);

  return (
    <AppShell
      displayName={data.profile.display_name}
      isDemo={session.mode === "demo"}
    >
      <RoadmapWorkspace
        initialItems={data.roadmap}
        needsAssessment={data.completedAnswersCount < data.totalScenarioSteps}
      />
    </AppShell>
  );
}

export default function RoadmapPage() {
  return (
    <Suspense fallback={<WorkspaceLoader />}>
      <RoadmapContent />
    </Suspense>
  );
}
