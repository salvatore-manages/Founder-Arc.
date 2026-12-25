-- ⚠️ LEGACY DRAFT — DO NOT RUN ON THE EXISTING FOUNDO PROJECT (lizsnejjlxneqlwfixrr).
-- This file was an initial template before connecting to the live FOUNDO schema.
-- See /docs/DEPLOYMENT.md and /docs/FOUNDO_RLS_CHECKLIST.md for accurate FOUNDO documentation.
--
-- FOUNDER ARC. — Phase 1 Database Schema & Row Level Security (Supabase / PostgreSQL)
-- Run this script in your Supabase Dashboard -> SQL Editor.
-- Every table enforces authenticated user ownership via auth.uid().

create extension if not exists "pgcrypto";

-- Helper trigger for automatic updated_at timestamps
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- 1. User Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text not null default '',
  first_name text not null default '',
  avatar_url text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;

create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- 2. Onboarding Responses (10-question survey, resumable)
create table if not exists public.onboarding_responses (
  user_id uuid primary key references auth.users(id) on delete cascade,
  current_step integer not null default 1 check (current_step between 1 and 10),
  completed boolean not null default false,
  role_description text not null default '',
  primary_interests text[] not null default '{}',
  currently_building text not null default '',
  biggest_goals text[] not null default '{}',
  biggest_challenge text not null default '',
  typical_day text not null default '',
  daily_reminder_time text not null default '09:00',
  tracking_focus text[] not null default '{}',
  dashboard_preference text not null default 'Minimal',
  useful_note text not null default '',
  completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_onboarding_updated_at on public.onboarding_responses;
create trigger trg_onboarding_updated_at
  before update on public.onboarding_responses
  for each row execute function public.set_updated_at();

alter table public.onboarding_responses enable row level security;

create policy "Users can view own onboarding responses"
  on public.onboarding_responses for select
  using (auth.uid() = user_id);

create policy "Users can insert own onboarding responses"
  on public.onboarding_responses for insert
  with check (auth.uid() = user_id);

create policy "Users can update own onboarding responses"
  on public.onboarding_responses for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 3. Dashboard Preferences
create table if not exists public.dashboard_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  layout_style text not null default 'Minimal'
    check (layout_style in ('Minimal', 'Analytical', 'Colorful and Organized', 'Calendar-focused')),
  daily_reminder_time text not null default '09:00',
  active_graph_range text not null default '14d'
    check (active_graph_range in ('7d', '14d', '30d')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_preferences_updated_at on public.dashboard_preferences;
create trigger trg_preferences_updated_at
  before update on public.dashboard_preferences
  for each row execute function public.set_updated_at();

alter table public.dashboard_preferences enable row level security;

create policy "Users can manage own dashboard preferences"
  on public.dashboard_preferences for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 4. User Goals
create table if not exists public.user_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  category text not null default 'General',
  status text not null default 'active' check (status in ('active', 'completed', 'archived')),
  target_date date,
  source text not null default 'manual' check (source in ('onboarding', 'manual')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_user_goals_user_id on public.user_goals(user_id);

drop trigger if exists trg_user_goals_updated_at on public.user_goals;
create trigger trg_user_goals_updated_at
  before update on public.user_goals
  for each row execute function public.set_updated_at();

alter table public.user_goals enable row level security;

create policy "Users can manage own goals"
  on public.user_goals for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 5. Activity Records
create table if not exists public.activity_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  category text not null default 'Tasks',
  activity_date date not null default current_date,
  completed boolean not null default false,
  completed_at timestamptz,
  duration_minutes integer check (duration_minutes is null or duration_minutes >= 0),
  goal_id uuid references public.user_goals(id) on delete set null,
  notes text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_activity_records_user_date on public.activity_records(user_id, activity_date);

drop trigger if exists trg_activity_records_updated_at on public.activity_records;
create trigger trg_activity_records_updated_at
  before update on public.activity_records
  for each row execute function public.set_updated_at();

alter table public.activity_records enable row level security;

create policy "Users can manage own activities"
  on public.activity_records for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 6. Reminders
create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  time_of_day text not null, -- HH:MM format
  cadence text not null default 'daily' check (cadence in ('daily', 'weekdays', 'once')),
  enabled boolean not null default true,
  source text not null default 'manual' check (source in ('onboarding', 'manual')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_reminders_user_id on public.reminders(user_id);

drop trigger if exists trg_reminders_updated_at on public.reminders;
create trigger trg_reminders_updated_at
  before update on public.reminders
  for each row execute function public.set_updated_at();

alter table public.reminders enable row level security;

create policy "Users can manage own reminders"
  on public.reminders for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 7. Memos
create table if not exists public.memos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default '',
  body text not null check (char_length(trim(body)) > 0),
  mood_label text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_memos_user_created on public.memos(user_id, created_at desc);

drop trigger if exists trg_memos_updated_at on public.memos;
create trigger trg_memos_updated_at
  before update on public.memos
  for each row execute function public.set_updated_at();

alter table public.memos enable row level security;

create policy "Users can manage own memos"
  on public.memos for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 8. Achievements
create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  description text not null default '',
  achieved_on date not null default current_date,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_achievements_user_date on public.achievements(user_id, achieved_on desc);

alter table public.achievements enable row level security;

create policy "Users can manage own achievements"
  on public.achievements for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Auto-create profile row when a new Supabase Auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  raw_name text;
begin
  raw_name := coalesce(
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name',
    split_part(coalesce(new.email, 'Builder'), '@', 1)
  );
  insert into public.profiles (id, email, full_name, first_name, avatar_url)
  values (
    new.id,
    new.email,
    raw_name,
    split_part(raw_name, ' ', 1),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
