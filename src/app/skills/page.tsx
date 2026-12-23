import { Suspense } from "react";
import { redirect } from "next/navigation";
import AppShell from "@/components/AppShell";
import SkillsWorkspace from "@/components/SkillsWorkspace";
import WorkspaceLoader from "@/components/WorkspaceLoader";
import {
  getCurrentWorkspaceSession,
  getHomeDashboardData,
} from "@/lib/data/session";

async function SkillsContent() {
  const session = await getCurrentWorkspaceSession();
  if (!session) redirect("/auth");
  const data = await getHomeDashboardData(session);

  return (
    <AppShell
      displayName={data.profile.display_name}
      isDemo={session.mode === "demo"}
    >
      <SkillsWorkspace
        initialSkills={data.skills}
        initialInsights={data.insights}
      />
    </AppShell>
  );
}

export default function SkillsPage() {
  return (
    <Suspense fallback={<WorkspaceLoader />}>
      <SkillsContent />
    </Suspense>
  );
}
