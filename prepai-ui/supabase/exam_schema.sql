-- Exam-related tables for PrepAI

-- Exam Plans table
create table if not exists public.exam_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  semester text not null,
  subjects text[] not null,
  exam_dates jsonb, -- {subject: date}
  daily_study_hours int,
  plan jsonb, -- day-wise revision timetable
  priority_subjects text[],
  status text not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Exam Notes table
create table if not exists public.exam_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  subject text not null,
  original_text text,
  summary text,
  key_points text[],
  formulas text[],
  likely_questions text[],
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Previous Year Questions (PYQ) table
create table if not exists public.pyq_analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  subject text not null,
  year int,
  file_path text,
  repeated_topics text[],
  important_units text[],
  probability_topics jsonb, -- {topic: probability}
  priority_chapters text[],
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Subject Weakness Tracker
create table if not exists public.subject_weakness (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  subject text not null,
  weakness_level text not null check (weakness_level in ('weak', 'medium', 'strong')),
  topics text[],
  quiz_scores jsonb, -- {topic: score}
  test_results jsonb,
  last_assessed timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Revision Sessions (for revision mode)
create table if not exists public.revision_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  subject text not null,
  session_type text not null check (session_type in ('quick_notes', 'formulas', 'top_questions', 'memory_revision')),
  content jsonb,
  exam_date date,
  completed boolean default false,
  created_at timestamptz not null default now()
);

-- Study Progress table (unified for both placement + exam)
create table if not exists public.study_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  mode text not null check (mode in ('placement', 'exam', 'both')),
  daily_streak int default 0,
  total_hours_studied int default 0,
  topics_completed text[],
  weak_topics text[],
  overall_progress_score int default 0,
  last_activity timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- AI Usage Tracking (for cost control)
create table if not exists public.ai_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  tokens_used int default 0,
  daily_tokens_limit int default 10000,
  cached_outputs int default 0,
  reset_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Enable RLS
alter table public.exam_plans enable row level security;
alter table public.exam_notes enable row level security;
alter table public.pyq_analyses enable row level security;
alter table public.subject_weakness enable row level security;
alter table public.revision_sessions enable row level security;
alter table public.study_progress enable row level security;
alter table public.ai_usage enable row level security;

-- RLS Policies
create policy "Users can manage own exam plans"
on public.exam_plans for all
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can manage own exam notes"
on public.exam_notes for all
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can manage own PYQ analyses"
on public.pyq_analyses for all
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can manage own subject weakness"
on public.subject_weakness for all
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can manage own revision sessions"
on public.revision_sessions for all
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can manage own study progress"
on public.study_progress for all
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can manage own AI usage"
on public.ai_usage for all
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);
