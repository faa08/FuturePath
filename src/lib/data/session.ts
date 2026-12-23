import { cookies } from "next/headers";
import { io } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  DEMO_COOKIE_NAME,
  DEMO_PROFILE,
  getDemoHomeData,
  type CareerExplorationItem,
  type HomeDashboardData,
  type PotentialInsightItem,
  type ProfileSummary,
  type RoadmapItemRecord,
  type SkillItem,
} from "./demo-profile";

export type WorkspaceSession =
  | { mode: "supabase"; userId: string; email: string | null; profile: ProfileSummary }
  | { mode: "demo"; userId: null; email: null; profile: ProfileSummary };

/**
 * Resolves the active session:
 * 1) Real Supabase authenticated user (reads own profile under RLS)
 * 2) Demo mode cookie (1-click judge exploration with seeded data)
 * 3) null (redirect to /auth)
 */
export async function getCurrentWorkspaceSession(): Promise<WorkspaceSession | null> {
  await io();
  const cookieStore = await cookies();
  const isDemoCookie = cookieStore.get(DEMO_COOKIE_NAME)?.value === "1";

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { data: profileRow } = await supabase
          .from("profiles")
          .select("id, display_name, age_band, education_stage, discovery_stage, is_demo")
          .eq("id", user.id)
          .maybeSingle();

        const fallbackName =
          (typeof user.user_metadata?.display_name === "string" &&
            user.user_metadata.display_name.trim()) ||
          user.email?.split("@")[0] ||
          "Penjelajah";

        const profile: ProfileSummary = profileRow ?? {
          id: user.id,
          display_name: fallbackName,
          age_band: "17-18",
          education_stage: "Pelajar SMA/SMK",
          discovery_stage: 1,
          is_demo: false,
        };

        return {
          mode: "supabase",
          userId: user.id,
          email: user.email ?? null,
          profile,
        };
      }
    } catch {
      // Fall through cleanly to demo check if Supabase is temporarily unreachable
    }
  }

  if (isDemoCookie && process.env.DEMO_MODE_ENABLED !== "false") {
    return {
      mode: "demo",
      userId: null,
      email: null,
      profile: DEMO_PROFILE,
    };
  }

  return null;
}

/**
 * Loads the Home Journey Hub dataset for either Demo mode or live Supabase user.
 */
export async function getHomeDashboardData(
  session: WorkspaceSession
): Promise<HomeDashboardData> {
  if (session.mode === "demo") {
    return getDemoHomeData();
  }

  const supabase = await createSupabaseServerClient();
  const uid = session.userId;

  const [answersRes, skillsRes, insightsRes, careersRes, roadmapRes] =
    await Promise.all([
      supabase
        .from("assessment_answers")
        .select("id", { count: "exact", head: true })
        .eq("user_id", uid)
        .not("selected_option_id", "is", null),
      supabase
        .from("user_skills")
        .select("id, category, skill_name, status, confidence, source, user_note")
        .eq("user_id", uid)
        .order("updated_at", { ascending: false }),
      supabase
        .from("potential_insights")
        .select(
          "id, kind, title, summary, evidence_explanation, evidence_type, uncertainty_note, hitl_status, user_challenge_note, ai_revision_note"
        )
        .eq("user_id", uid)
        .order("created_at", { ascending: false }),
      supabase
        .from("career_explorations")
        .select(
          "id, title, overview, why_match, relevant_skills, skills_to_develop, education_paths, alternative_paths, tradeoffs, real_world_experiment, match_signal, user_saved"
        )
        .eq("user_id", uid)
        .order("created_at", { ascending: false }),
      supabase
        .from("roadmap_items")
        .select(
          "id, horizon, item_type, title, description, linked_skill, resource_hint, is_completed, proposed_by, hitl_approved"
        )
        .eq("user_id", uid)
        .order("sort_order", { ascending: true }),
    ]);

  return {
    profile: session.profile,
    completedAnswersCount: answersRes.count ?? 0,
    totalScenarioSteps: 6,
    skills: (skillsRes.data ?? []) as SkillItem[],
    insights: (insightsRes.data ?? []) as PotentialInsightItem[],
    careers: (careersRes.data ?? []) as CareerExplorationItem[],
    roadmap: (roadmapRes.data ?? []) as RoadmapItemRecord[],
  };
}
