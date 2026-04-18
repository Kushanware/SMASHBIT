-- Enable UUID helper
create extension if not exists "pgcrypto";

-- Profiles table linked to auth.users
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  year text,
  branch text,
  goal_type text,
  days_left int,
  weak_areas text,
  target_subjects text,
  target_company text,
  goal text,
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles add column if not exists year text;
alter table public.profiles add column if not exists branch text;
alter table public.profiles add column if not exists goal_type text;
alter table public.profiles add column if not exists days_left int;
alter table public.profiles add column if not exists weak_areas text;
alter table public.profiles add column if not exists target_subjects text;
alter table public.profiles add column if not exists target_company text;
alter table public.profiles add column if not exists goal text;
alter table public.profiles add column if not exists onboarding_completed boolean not null default false;

create table if not exists public.resume_analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  role text,
  resume_text text,
  ats_score int,
  feedback jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.interview_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  interview_type text not null,
  status text not null default 'active',
  created_at timestamptz not null default now()
);

create table if not exists public.interview_messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.interview_sessions (id) on delete cascade,
  role text not null check (role in ('user', 'ai')),
  content text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.study_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  goal text not null,
  days_left int,
  level text,
  plan jsonb,
  created_at timestamptz not null default now()
);

-- Row Level Security
alter table public.profiles enable row level security;
alter table public.resume_analyses enable row level security;
alter table public.interview_sessions enable row level security;
alter table public.interview_messages enable row level security;
alter table public.study_plans enable row level security;

-- Profiles policies
create policy "Users can read own profile"
on public.profiles for select
to authenticated
using (auth.uid() = id);

create policy "Users can upsert own profile"
on public.profiles for all
to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

-- Resume policies
create policy "Users can read own resume analyses"
on public.resume_analyses for select
to authenticated
using (auth.uid() = user_id);

create policy "Users can insert own resume analyses"
on public.resume_analyses for insert
to authenticated
with check (auth.uid() = user_id);

-- Interview session policies
create policy "Users can read own interview sessions"
on public.interview_sessions for select
to authenticated
using (auth.uid() = user_id);

create policy "Users can insert own interview sessions"
on public.interview_sessions for insert
to authenticated
with check (auth.uid() = user_id);

-- Interview message policies
create policy "Users can read messages for own sessions"
on public.interview_messages for select
to authenticated
using (
  exists (
    select 1 from public.interview_sessions s
    where s.id = session_id and s.user_id = auth.uid()
  )
);

create policy "Users can insert messages for own sessions"
on public.interview_messages for insert
to authenticated
with check (
  exists (
    select 1 from public.interview_sessions s
    where s.id = session_id and s.user_id = auth.uid()
  )
);

-- Study plan policies
create policy "Users can read own study plans"
on public.study_plans for select
to authenticated
using (auth.uid() = user_id);

create policy "Users can insert own study plans"
on public.study_plans for insert
to authenticated
with check (auth.uid() = user_id);

-- ============================================================
-- AI Response Cache (shared across all users)
-- ============================================================
create table if not exists public.ai_cache (
  id uuid primary key default gen_random_uuid(),
  feature text not null,
  input_hash text not null,
  input_preview text,
  response jsonb not null,
  hit_count int not null default 0,
  created_at timestamptz not null default now()
);

create unique index if not exists idx_ai_cache_feature_hash
  on public.ai_cache (feature, input_hash);

-- ============================================================
-- Per-User Daily API Usage Tracking
-- ============================================================
create table if not exists public.ai_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  feature text not null,
  usage_date date not null default current_date,
  count int not null default 1,
  created_at timestamptz not null default now()
);

create unique index if not exists idx_ai_usage_user_feature_date
  on public.ai_usage (user_id, feature, usage_date);

-- ai_cache RLS
alter table public.ai_cache enable row level security;

create policy "Authenticated users can read ai_cache"
  on public.ai_cache for select to authenticated using (true);

create policy "Authenticated users can insert ai_cache"
  on public.ai_cache for insert to authenticated with check (true);

create policy "Authenticated users can update ai_cache"
  on public.ai_cache for update to authenticated using (true) with check (true);

-- ai_usage RLS
alter table public.ai_usage enable row level security;

create policy "Users can read own ai_usage"
  on public.ai_usage for select to authenticated using (auth.uid() = user_id);

create policy "Users can insert own ai_usage"
  on public.ai_usage for insert to authenticated with check (auth.uid() = user_id);

create policy "Users can update own ai_usage"
  on public.ai_usage for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
