import { Suspense } from "react";
import { redirect } from "next/navigation";
import AppShell from "@/components/AppShell";
import HomeHub from "@/components/HomeHub";
import WorkspaceLoader from "@/components/WorkspaceLoader";
import {
  getCurrentWorkspaceSession,
  getHomeDashboardData,
} from "@/lib/data/session";

async function HomeContent() {
  const session = await getCurrentWorkspaceSession();
  if (!session) {
    redirect("/auth");
  }

  const data = await getHomeDashboardData(session);

  return (
    <AppShell
      displayName={data.profile.display_name}
      isDemo={session.mode === "demo"}
    >
      <HomeHub initialData={data} />
    </AppShell>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<WorkspaceLoader />}>
      <HomeContent />
    </Suspense>
  );
}
