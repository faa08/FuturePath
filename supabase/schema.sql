-- ============================================================================
-- FUTUREPATH — Supabase PostgreSQL Schema
-- Privacy-first, Evidence-based, Human-in-the-Loop (HITL) Architecture
-- Run this entire file in: Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. ENUMS
-- ----------------------------------------------------------------------------
do $$ begin
  create type public.skill_category as enum (
    'technical',
    'creative',
    'communication',
    'leadership',
    'analytical',
    'problem_solving',
    'practical'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.skill_status as enum (
    'have',
    'developing',
    'want_to_learn',
    'unexplored'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.evidence_type as enum (
    'observed',
    'self_assessed',
    'ai_hypothesis'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.hitl_status as enum (
    'pending',
    'accepted',
    'challenged',
    'revised'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.insight_kind as enum (
    'strength',
    'excellence_area',
    'development_opportunity',
    'underexplored_interest',
    'hidden_capability',
    'pattern'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.roadmap_horizon as enum (
    'short',
    'medium',
    'long'
  );
exception when duplicate_object then null; end $$;

-- ----------------------------------------------------------------------------
-- 2. UPDATED_AT HELPER
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 3. PROFILES (Minimal PII — safe for teens 15-19)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Explorer',
  age_band text check (age_band in ('15-16', '17-18', '19')) default '17-18',
  education_stage text not null default 'High school student',
  preferred_language text not null default 'en' check (preferred_language in ('en', 'id')),
  bio_note text default '',
  discovery_stage smallint not null default 1 check (discovery_stage between 1 and 4),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Auto-create minimal profile when a new user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''), 'Explorer')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 4. ASSESSMENT SESSIONS & ADAPTIVE ANSWERS (Discover Yourself)
-- ----------------------------------------------------------------------------
create table if not exists public.assessment_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'in_progress' check (status in ('in_progress', 'completed')),
  total_steps smallint not null default 6,
  dimension_signals jsonb not null default '{}'::jsonb,
  started_at timestamptz not null default now(),
  completed_at timestamptz
);

create table if not exists public.assessment_answers (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.assessment_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  step_number smallint not null,
  dimension text not null,
  scenario_context text not null,
  question_prompt text not null,
  options jsonb not null default '[]'::jsonb,
  selected_option_id text,
  selected_label text,
  reflection_text text default '',
  is_ai_followup boolean not null default false,
  parent_answer_id uuid references public.assessment_answers(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_assessment_answers_session
  on public.assessment_answers(session_id, step_number);

-- ----------------------------------------------------------------------------
-- 5. SKILL MAPPING (4 honest statuses — never assume untested = lacking)
-- ----------------------------------------------------------------------------
create table if not exists public.user_skills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category public.skill_category not null,
  skill_name text not null,
  status public.skill_status not null default 'unexplored',
  confidence smallint not null default 50 check (confidence between 0 and 100),
  source text not null default 'user' check (source in ('user', 'assessment', 'ai_suggested')),
  user_note text default '',
  updated_at timestamptz not null default now(),
  unique (user_id, skill_name)
);

drop trigger if exists trg_user_skills_updated_at on public.user_skills;
create trigger trg_user_skills_updated_at
  before update on public.user_skills
  for each row execute function public.set_updated_at();

create index if not exists idx_user_skills_user on public.user_skills(user_id);

-- ----------------------------------------------------------------------------
-- 6. POTENTIAL DISCOVERY (Evidence-linked + Human-in-the-Loop Challenge)
-- ----------------------------------------------------------------------------
create table if not exists public.potential_insights (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid references public.assessment_sessions(id) on delete set null,
  kind public.insight_kind not null,
  title text not null,
  summary text not null,
  evidence_explanation text not null,
  evidence_type public.evidence_type not null default 'ai_hypothesis',
  evidence_refs uuid[] not null default '{}',
  uncertainty_note text not null default 'This is an exploratory hypothesis, not a permanent label.',
  hitl_status public.hitl_status not null default 'pending',
  user_challenge_note text,
  ai_revision_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_potential_insights_updated_at on public.potential_insights;
create trigger trg_potential_insights_updated_at
  before update on public.potential_insights
  for each row execute function public.set_updated_at();

create index if not exists idx_potential_insights_user on public.potential_insights(user_id);

-- ----------------------------------------------------------------------------
-- 7. CAREER EXPLORATIONS (Multi-option + Trade-offs + Real Experiments)
-- ----------------------------------------------------------------------------
create table if not exists public.career_explorations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  overview text not null,
  why_match text not null,
  relevant_skills jsonb not null default '[]'::jsonb,
  skills_to_develop jsonb not null default '[]'::jsonb,
  education_paths jsonb not null default '[]'::jsonb,
  alternative_paths jsonb not null default '[]'::jsonb,
  tradeoffs jsonb not null default '[]'::jsonb,
  real_world_experiment text not null,
  match_signal text not null default 'exploratory' check (match_signal in ('exploratory', 'promising', 'strong_signal')),
  user_saved boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_career_explorations_user on public.career_explorations(user_id);

-- ----------------------------------------------------------------------------
-- 8. FUTURE SIMULATIONS ("What If" Side-by-Side Scenarios)
-- ----------------------------------------------------------------------------
create table if not exists public.future_simulations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  scenario_question text not null,
  path_a_title text not null,
  path_b_title text not null,
  path_a_data jsonb not null,
  path_b_data jsonb not null,
  comparison_summary text not null,
  uncertainty_disclaimer text not null default 'Scenarios illustrate possibilities and trade-offs, not guaranteed predictions.',
  created_at timestamptz not null default now()
);

create index if not exists idx_future_simulations_user on public.future_simulations(user_id);

-- ----------------------------------------------------------------------------
-- 9. PERSONAL GROWTH ROADMAP (Persistent + AI-proposed HITL approvals)
-- ----------------------------------------------------------------------------
create table if not exists public.roadmap_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  horizon public.roadmap_horizon not null,
  item_type text not null default 'goal' check (item_type in ('goal', 'skill', 'project', 'challenge', 'resource')),
  title text not null,
  description text not null,
  linked_skill text,
  resource_hint text,
  is_completed boolean not null default false,
  proposed_by text not null default 'system' check (proposed_by in ('system', 'ai_guide', 'user')),
  hitl_approved boolean not null default true,
  sort_order smallint not null default 0,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_roadmap_items_updated_at on public.roadmap_items;
create trigger trg_roadmap_items_updated_at
  before update on public.roadmap_items
  for each row execute function public.set_updated_at();

create index if not exists idx_roadmap_items_user on public.roadmap_items(user_id, horizon);

-- ----------------------------------------------------------------------------
-- 10. AI PERSONAL GUIDE HISTORY (Contextual + Proposed Actions)
-- ----------------------------------------------------------------------------
create table if not exists public.guide_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  proposed_action jsonb,
  action_status text not null default 'none' check (action_status in ('none', 'pending', 'approved', 'dismissed')),
  created_at timestamptz not null default now()
);

create index if not exists idx_guide_messages_user on public.guide_messages(user_id, created_at);

-- ----------------------------------------------------------------------------
-- 11. ROW LEVEL SECURITY (RLS) — Every user can ONLY access their own data
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.assessment_sessions enable row level security;
alter table public.assessment_answers enable row level security;
alter table public.user_skills enable row level security;
alter table public.potential_insights enable row level security;
alter table public.career_explorations enable row level security;
alter table public.future_simulations enable row level security;
alter table public.roadmap_items enable row level security;
alter table public.guide_messages enable row level security;

-- Profiles
drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile" on public.profiles for select using (auth.uid() = id);
drop policy if exists "Users insert own profile" on public.profiles;
create policy "Users insert own profile" on public.profiles for insert with check (auth.uid() = id);
drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

-- Assessment sessions
drop policy if exists "Own assessment sessions" on public.assessment_sessions;
create policy "Own assessment sessions" on public.assessment_sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Assessment answers
drop policy if exists "Own assessment answers" on public.assessment_answers;
create policy "Own assessment answers" on public.assessment_answers
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- User skills
drop policy if exists "Own user skills" on public.user_skills;
create policy "Own user skills" on public.user_skills
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Potential insights
drop policy if exists "Own potential insights" on public.potential_insights;
create policy "Own potential insights" on public.potential_insights
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Career explorations
drop policy if exists "Own career explorations" on public.career_explorations;
create policy "Own career explorations" on public.career_explorations
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Future simulations
drop policy if exists "Own future simulations" on public.future_simulations;
create policy "Own future simulations" on public.future_simulations
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Roadmap items
drop policy if exists "Own roadmap items" on public.roadmap_items;
create policy "Own roadmap items" on public.roadmap_items
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Guide messages
drop policy if exists "Own guide messages" on public.guide_messages;
create policy "Own guide messages" on public.guide_messages
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 12. EXPLICIT ROLE GRANTS (Required on newer Supabase Postgres defaults)
-- Note: anon intentionally receives NO table privileges (privacy-first for teens).
-- ----------------------------------------------------------------------------
grant usage on schema public to anon, authenticated, service_role;

grant select, insert, update, delete on table
  public.profiles,
  public.assessment_sessions,
  public.assessment_answers,
  public.user_skills,
  public.potential_insights,
  public.career_explorations,
  public.future_simulations,
  public.roadmap_items,
  public.guide_messages
to authenticated;

grant all privileges on table
  public.profiles,
  public.assessment_sessions,
  public.assessment_answers,
  public.user_skills,
  public.potential_insights,
  public.career_explorations,
  public.future_simulations,
  public.roadmap_items,
  public.guide_messages
to service_role;

