import { z } from "zod";

/**
 * Shared enums mirroring supabase/schema.sql
 */
export const SkillCategorySchema = z.enum([
  "technical",
  "creative",
  "communication",
  "leadership",
  "analytical",
  "problem_solving",
  "practical",
]);

export const SkillStatusSchema = z.enum([
  "have",
  "developing",
  "want_to_learn",
  "unexplored",
]);

export const EvidenceTypeSchema = z.enum([
  "observed",
  "self_assessed",
  "ai_hypothesis",
]);

export const InsightKindSchema = z.enum([
  "strength",
  "excellence_area",
  "development_opportunity",
  "underexplored_interest",
  "hidden_capability",
  "pattern",
]);

export const RoadmapHorizonSchema = z.enum(["short", "medium", "long"]);

/**
 * A. Discover Yourself — Adaptive Scenario Generation
 */
export const AdaptiveScenarioOptionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(4).max(120),
  signal_hint: z.string().min(2).max(100),
});

export const AdaptiveNextQuestionSchema = z.object({
  dimension: z.string().min(2).max(60),
  scenario_context: z.string().min(10).max(240),
  question_prompt: z.string().min(10).max(220),
  adaptation_reason: z.string().min(6).max(200),
  options: z.array(AdaptiveScenarioOptionSchema).min(3).max(4),
});

/**
 * C. Potential Discovery — Evidence-Linked Analysis
 */
export const PotentialInsightOutputSchema = z.object({
  kind: InsightKindSchema,
  title: z.string().min(3).max(80),
  summary: z.string().min(10).max(260),
  evidence_explanation: z.string().min(10).max(320),
  evidence_type: EvidenceTypeSchema,
  evidence_step_numbers: z.array(z.number().int().min(1).max(20)).max(5),
  uncertainty_note: z.string().min(6).max(180),
});

export const PotentialAnalysisSchema = z.object({
  overall_pattern: z.string().min(12).max(320),
  dimension_scores: z.record(z.string(), z.number().min(0).max(100)),
  suggested_skills: z
    .array(
      z.object({
        category: SkillCategorySchema,
        skill_name: z.string().min(2).max(60),
        suggested_status: SkillStatusSchema,
        reason: z.string().min(4).max(140),
      })
    )
    .min(3)
    .max(8),
  insights: z.array(PotentialInsightOutputSchema).min(4).max(6),
  disclaimer: z.string().min(10).max(220),
});

/**
 * Human-in-the-Loop — Revising an AI Insight After User Challenge
 */
export const InsightRevisionSchema = z.object({
  revised_title: z.string().min(3).max(80),
  revised_summary: z.string().min(10).max(280),
  revised_evidence_explanation: z.string().min(10).max(320),
  evidence_type: EvidenceTypeSchema,
  ai_revision_note: z.string().min(10).max(260),
  follow_up_question: z.string().min(6).max(180),
});

/**
 * D. Career Exploration — Multiple Pathways + Trade-offs + Real Experiments
 */
export const CareerDirectionSchema = z.object({
  title: z.string().min(3).max(80),
  overview: z.string().min(12).max(280),
  why_match: z.string().min(12).max(280),
  relevant_skills: z.array(z.string().min(2).max(60)).min(2).max(6),
  skills_to_develop: z.array(z.string().min(2).max(60)).min(2).max(6),
  education_paths: z.array(z.string().min(4).max(120)).min(1).max(4),
  alternative_paths: z.array(z.string().min(4).max(120)).min(1).max(4),
  tradeoffs: z
    .array(
      z.object({
        aspect: z.string().min(2).max(60),
        note: z.string().min(6).max(180),
      })
    )
    .min(2)
    .max(4),
  real_world_experiment: z.string().min(12).max(240),
  match_signal: z.enum(["exploratory", "promising", "strong_signal"]),
});

export const CareerExplorationSchema = z.object({
  summary_note: z.string().min(10).max(240),
  directions: z.array(CareerDirectionSchema).min(3).max(4),
  disclaimer: z.string().min(10).max(220),
});

/**
 * E. Future Simulator — "What If" Side-by-Side Scenario Comparison
 */
export const SimulatedPathSchema = z.object({
  title: z.string().min(3).max(80),
  tagline: z.string().min(6).max(140),
  learning_time_months: z.object({
    min: z.number().int().min(1).max(120),
    max: z.number().int().min(1).max(120),
  }),
  required_skills: z.array(z.string().min(2).max(60)).min(3).max(6),
  education_requirements: z.array(z.string().min(4).max(120)).min(1).max(4),
  opportunities: z.array(z.string().min(6).max(140)).min(2).max(4),
  challenges: z.array(z.string().min(6).max(140)).min(2).max(4),
  alternative_routes: z.array(z.string().min(6).max(140)).min(1).max(3),
  first_7_day_test: z.string().min(10).max(200),
});

export const FutureSimulationSchema = z.object({
  scenario_question: z.string().min(6).max(160),
  path_a: SimulatedPathSchema,
  path_b: SimulatedPathSchema,
  comparison_summary: z.string().min(12).max(340),
  key_decision_question: z.string().min(10).max(200),
  uncertainty_disclaimer: z.string().min(10).max(220),
});

/**
 * F. Personal Growth Roadmap — Actionable Short / Medium / Long Term
 */
export const RoadmapItemOutputSchema = z.object({
  horizon: RoadmapHorizonSchema,
  item_type: z.enum(["goal", "skill", "project", "challenge", "resource"]),
  title: z.string().min(4).max(120),
  description: z.string().min(10).max(320),
  linked_skill: z.string().max(80).nullable().optional(),
  resource_hint: z.string().max(220).nullable().optional(),
});

export const RoadmapGenerationSchema = z.object({
  focus_theme: z.string().min(6).max(140),
  items: z.array(RoadmapItemOutputSchema).min(6).max(9),
  encouragement_note: z.string().min(10).max(200),
});

/**
 * G. AI Personal Guide — Honest Companion + Optional Proposed HITL Action
 */
export const ProposedActionSchema = z.object({
  type: z.enum(["add_roadmap_item", "update_skill_status"]),
  summary: z.string().min(4).max(180),
  payload: z.object({
    title: z.string().nullable().optional(),
    description: z.string().nullable().optional(),
    horizon: RoadmapHorizonSchema.nullable().optional(),
    item_type: z
      .enum(["goal", "skill", "project", "challenge", "resource"])
      .nullable()
      .optional(),
    skill_name: z.string().nullable().optional(),
    skill_status: SkillStatusSchema.nullable().optional(),
    category: SkillCategorySchema.nullable().optional(),
  }),
});

export const GuideReplySchema = z.object({
  reply: z.string().min(4).max(1600),
  evidence_referenced: z
    .array(z.string().max(200))
    .nullable()
    .optional()
    .transform((arr) => (arr ? arr.slice(0, 4) : [])),
  self_perception_note: z.string().max(320).nullable().optional(),
  proposed_action: ProposedActionSchema.nullable().optional(),
});

// Exported inferred types
export type SkillCategory = z.infer<typeof SkillCategorySchema>;
export type SkillStatus = z.infer<typeof SkillStatusSchema>;
export type EvidenceType = z.infer<typeof EvidenceTypeSchema>;
export type InsightKind = z.infer<typeof InsightKindSchema>;
export type RoadmapHorizon = z.infer<typeof RoadmapHorizonSchema>;
export type AdaptiveNextQuestion = z.infer<typeof AdaptiveNextQuestionSchema>;
export type PotentialAnalysis = z.infer<typeof PotentialAnalysisSchema>;
export type InsightRevision = z.infer<typeof InsightRevisionSchema>;
export type CareerExploration = z.infer<typeof CareerExplorationSchema>;
export type FutureSimulation = z.infer<typeof FutureSimulationSchema>;
export type RoadmapGeneration = z.infer<typeof RoadmapGenerationSchema>;
export type GuideReply = z.infer<typeof GuideReplySchema>;
export type ProposedAction = z.infer<typeof ProposedActionSchema>;

