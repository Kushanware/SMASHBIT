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

-- Keep updated_at fresh on profile updates
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- Create a profile row automatically when a user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', 'Student')
  )
  on conflict (id) do update
  set email = excluded.email,
      full_name = excluded.full_name;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Row Level Security
alter table public.profiles enable row level security;
alter table public.resume_analyses enable row level security;
alter table public.interview_sessions enable row level security;
alter table public.interview_messages enable row level security;
alter table public.study_plans enable row level security;

drop policy if exists "Users can read own profile" on public.profiles;
drop policy if exists "Users can insert own profile" on public.profiles;
drop policy if exists "Users can update own profile" on public.profiles;
drop policy if exists "Users can upsert own profile" on public.profiles;

create policy "Users can read own profile"
on public.profiles for select
to authenticated
using (auth.uid() = id);

create policy "Users can insert own profile"
on public.profiles for insert
to authenticated
with check (auth.uid() = id);

create policy "Users can update own profile"
on public.profiles for update
to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

drop policy if exists "Users can read own resume analyses" on public.resume_analyses;
drop policy if exists "Users can insert own resume analyses" on public.resume_analyses;
create policy "Users can read own resume analyses"
on public.resume_analyses for select
to authenticated
using (auth.uid() = user_id);
create policy "Users can insert own resume analyses"
on public.resume_analyses for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "Users can read own interview sessions" on public.interview_sessions;
drop policy if exists "Users can insert own interview sessions" on public.interview_sessions;
create policy "Users can read own interview sessions"
on public.interview_sessions for select
to authenticated
using (auth.uid() = user_id);
create policy "Users can insert own interview sessions"
on public.interview_sessions for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "Users can read messages for own sessions" on public.interview_messages;
drop policy if exists "Users can insert messages for own sessions" on public.interview_messages;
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

drop policy if exists "Users can read own study plans" on public.study_plans;
drop policy if exists "Users can insert own study plans" on public.study_plans;
create policy "Users can read own study plans"
on public.study_plans for select
to authenticated
using (auth.uid() = user_id);
create policy "Users can insert own study plans"
on public.study_plans for insert
to authenticated
with check (auth.uid() = user_id);
