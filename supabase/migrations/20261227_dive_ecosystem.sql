-- FOUNDER ARC. — DIVE Founder Discovery Ecosystem Migration
-- Target project: FOUNDO (lizsnejjlxneqlwfixrr, ap-south-1)
-- Rules: Strictly non-destructive (NO DROP TABLE, NO TRUNCATE, preserves all existing tables, users & rows).
-- Apply inside Supabase Dashboard -> SQL Editor AFTER 20261226_founder_arc_complete.sql & 20261226_founder_ecosystem.sql.

create extension if not exists pgcrypto;

-- Shared updated_at trigger helper (idempotent)
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- 1. Public Profiles (separate from private auth/profiles so emails & internal metadata are never exposed)
create table if not exists public.public_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null check (username ~ '^[a-z0-9][a-z0-9_-]{2,29}$'),
  display_name text not null default '' check (char_length(display_name) between 0 and 80),
  bio text not null default '' check (char_length(bio) <= 800),
  avatar_path text,
  cover_path text,
  custom_sections jsonb not null default '[]'::jsonb,
  interests text[] not null default '{}'::text[],
  skills text[] not null default '{}'::text[],
  social_links jsonb not null default '[]'::jsonb,
  external_links jsonb not null default '[]'::jsonb,
  featured_achievements text[] not null default '{}'::text[],
  visibility text not null default 'private' check (visibility in ('public', 'unlisted', 'private')),
  leaderboard_opt_in boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create unique index if not exists idx_public_profiles_username_lower on public.public_profiles (lower(username));
create index if not exists idx_public_profiles_visibility_updated on public.public_profiles (visibility, updated_at desc);
create index if not exists idx_public_profiles_interests_gin on public.public_profiles using gin (interests);
create index if not exists idx_public_profiles_skills_gin on public.public_profiles using gin (skills);

alter table public.public_profiles enable row level security;

drop trigger if exists set_public_profiles_updated_at on public.public_profiles;
create trigger set_public_profiles_updated_at
  before update on public.public_profiles
  for each row execute function public.handle_updated_at();

do $$
begin
  -- Public listings only expose visibility = 'public'. Own row is always readable by owner.
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'public_profiles' and policyname = 'public_profiles_select_visible_or_own') then
    create policy public_profiles_select_visible_or_own on public.public_profiles
      for select using (visibility = 'public' or auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'public_profiles' and policyname = 'public_profiles_insert_own') then
    create policy public_profiles_insert_own on public.public_profiles
      for insert with check (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'public_profiles' and policyname = 'public_profiles_update_own') then
    create policy public_profiles_update_own on public.public_profiles
      for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'public_profiles' and policyname = 'public_profiles_delete_own') then
    create policy public_profiles_delete_own on public.public_profiles
      for delete using (auth.uid() = user_id);
  end if;
end $$;

-- 2. Founder Projects Showcase
create table if not exists public.founder_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 100),
  short_description text not null default '' check (char_length(short_description) <= 220),
  description text not null default '' check (char_length(description) <= 3000),
  category text not null default 'Software' check (char_length(category) <= 60),
  status text not null default 'Building' check (status in ('Idea', 'Planning', 'Building', 'Prototype', 'Launched', 'Completed', 'Paused')),
  thumbnail_path text,
  website_url text,
  repository_url text,
  resource_links jsonb not null default '[]'::jsonb,
  visibility text not null default 'private' check (visibility in ('public', 'unlisted', 'private')),
  display_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_founder_projects_user_order on public.founder_projects (user_id, display_order asc, created_at desc);
create index if not exists idx_founder_projects_public_cat on public.founder_projects (visibility, category, created_at desc);

alter table public.founder_projects enable row level security;

drop trigger if exists set_founder_projects_updated_at on public.founder_projects;
create trigger set_founder_projects_updated_at
  before update on public.founder_projects
  for each row execute function public.handle_updated_at();

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'founder_projects' and policyname = 'founder_projects_select_public_or_own') then
    create policy founder_projects_select_public_or_own on public.founder_projects
      for select using (
        auth.uid() = user_id
        or (
          visibility = 'public'
          and exists (
            select 1 from public.public_profiles pp
            where pp.user_id = founder_projects.user_id
              and pp.visibility = 'public'
          )
        )
      );
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'founder_projects' and policyname = 'founder_projects_insert_own') then
    create policy founder_projects_insert_own on public.founder_projects
      for insert with check (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'founder_projects' and policyname = 'founder_projects_update_own') then
    create policy founder_projects_update_own on public.founder_projects
      for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'founder_projects' and policyname = 'founder_projects_delete_own') then
    create policy founder_projects_delete_own on public.founder_projects
      for delete using (auth.uid() = user_id);
  end if;
end $$;

-- 3. Leaderboard Entries (read-only for clients; written exclusively by trusted server-side RPC)
create table if not exists public.leaderboard_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  period_type text not null check (period_type in ('weekly', 'monthly', 'all_time')),
  period_start date not null,
  score integer not null default 0 check (score >= 0),
  consistency_score integer not null default 0 check (consistency_score >= 0),
  goal_score integer not null default 0 check (goal_score >= 0),
  learning_score integer not null default 0 check (learning_score >= 0),
  project_score integer not null default 0 check (project_score >= 0),
  achievement_score integer not null default 0 check (achievement_score >= 0),
  companion_score integer not null default 0 check (companion_score >= 0),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, period_type, period_start)
);

create index if not exists idx_leaderboard_entries_rank on public.leaderboard_entries (period_type, period_start, score desc);
alter table public.leaderboard_entries enable row level security;

-- Revoke direct write privileges so clients can never spoof scores
revoke insert, update, delete on public.leaderboard_entries from anon, authenticated;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'leaderboard_entries' and policyname = 'leaderboard_entries_select_opted_in_or_own') then
    create policy leaderboard_entries_select_opted_in_or_own on public.leaderboard_entries
      for select using (
        auth.uid() = user_id
        or exists (
          select 1 from public.public_profiles pp
          where pp.user_id = leaderboard_entries.user_id
            and pp.visibility = 'public'
            and pp.leaderboard_opt_in = true
        )
      );
  end if;
end $$;

-- 4. Leaderboard Events Ledger (deduplicated per user/event/source; read-only to owner)
create table if not exists public.leaderboard_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null check (event_type in (
    'consistency_day',
    'goal_completed',
    'learning_milestone',
    'project_milestone',
    'achievement_earned',
    'companion_care'
  )),
  points integer not null check (points between 1 and 50),
  source_reference text not null check (char_length(trim(source_reference)) between 1 and 120),
  created_at timestamptz not null default timezone('utc', now()),
  unique (user_id, event_type, source_reference)
);

create index if not exists idx_leaderboard_events_user_created on public.leaderboard_events (user_id, created_at desc);
alter table public.leaderboard_events enable row level security;

revoke insert, update, delete on public.leaderboard_events from anon, authenticated;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'leaderboard_events' and policyname = 'leaderboard_events_select_own') then
    create policy leaderboard_events_select_own on public.leaderboard_events
      for select using (auth.uid() = user_id);
  end if;
end $$;

-- 5. Community Safety Reports (write own, view own; no public enumeration)
create table if not exists public.dive_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_user_id uuid not null references auth.users(id) on delete cascade,
  target_type text not null check (target_type in ('profile', 'project')),
  target_id text not null check (char_length(trim(target_id)) between 1 and 120),
  reason text not null check (reason in ('Spam', 'Unsafe link', 'Impersonation', 'Harassment', 'Misleading', 'Other')),
  details text not null default '' check (char_length(details) <= 1000),
  status text not null default 'open' check (status in ('open', 'reviewed', 'resolved')),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_dive_reports_reporter on public.dive_reports (reporter_user_id, created_at desc);
alter table public.dive_reports enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'dive_reports' and policyname = 'dive_reports_insert_own') then
    create policy dive_reports_insert_own on public.dive_reports
      for insert with check (auth.uid() = reporter_user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'dive_reports' and policyname = 'dive_reports_select_own') then
    create policy dive_reports_select_own on public.dive_reports
      for select using (auth.uid() = reporter_user_id);
  end if;
end $$;

-- 6. Safe RPC for direct username lookups (supports unlisted profiles without allowing enumeration)
create or replace function public.get_dive_profile_by_username(p_username text)
returns setof public.public_profiles
language sql
security definer
set search_path = public
stable
as $$
  select pp.*
  from public.public_profiles pp
  where lower(pp.username) = lower(trim(p_username))
    and (
      pp.visibility in ('public', 'unlisted')
      or pp.user_id = auth.uid()
    )
  limit 1;
$$;

grant execute on function public.get_dive_profile_by_username(text) to anon, authenticated;

-- 7. Safe RPC to fetch visible projects for a username (public or unlisted when directly opened)
create or replace function public.get_dive_projects_by_username(p_username text)
returns setof public.founder_projects
language sql
security definer
set search_path = public
stable
as $$
  select fp.*
  from public.founder_projects fp
  join public.public_profiles pp on pp.user_id = fp.user_id
  where lower(pp.username) = lower(trim(p_username))
    and (
      fp.user_id = auth.uid()
      or (
        pp.visibility in ('public', 'unlisted')
        and fp.visibility in ('public', 'unlisted')
      )
    )
  order by fp.display_order asc, fp.created_at desc;
$$;

grant execute on function public.get_dive_projects_by_username(text) to anon, authenticated;

-- 8. Trusted Server-Side Balanced Leaderboard Scoring RPC
-- Calculates balanced, anti-overwork scores from real records only.
-- Rest days are never penalized; spammy duplicate events are blocked via UNIQUE(user_id, event_type, source_reference).
create or replace function public.refresh_my_leaderboard_score()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_week_start date := date_trunc('week', timezone('utc', now()))::date;
  v_month_start date := date_trunc('month', timezone('utc', now()))::date;
  v_all_start date := date '2025-01-01';
  v_consistency_w integer := 0;
  v_goal_w integer := 0;
  v_learning_w integer := 0;
  v_project_w integer := 0;
  v_ach_w integer := 0;
  v_comp_w integer := 0;
  v_consistency_m integer := 0;
  v_goal_m integer := 0;
  v_learning_m integer := 0;
  v_project_m integer := 0;
  v_ach_m integer := 0;
  v_comp_m integer := 0;
  v_consistency_a integer := 0;
  v_goal_a integer := 0;
  v_learning_a integer := 0;
  v_project_a integer := 0;
  v_ach_a integer := 0;
  v_comp_a integer := 0;
  v_total_w integer := 0;
  v_total_m integer := 0;
  v_total_a integer := 0;
  v_meals integer := 0;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  -- Record deduplicated real events (caps prevent rewarding unhealthy overwork)
  insert into public.leaderboard_events (user_id, event_type, points, source_reference)
  select v_uid, 'consistency_day', 10, to_char(d::date, 'YYYY-MM-DD')
  from (
    select distinct a.scheduled_at::date as d
    from public.activities a
    where a.user_id = v_uid
      and a.completed = true
      and a.scheduled_at is not null
  ) days
  on conflict (user_id, event_type, source_reference) do nothing;

  insert into public.leaderboard_events (user_id, event_type, points, source_reference)
  select v_uid, 'goal_completed', 25, g.id::text
  from public.goals g
  where g.user_id = v_uid and g.status = 'completed'
  on conflict (user_id, event_type, source_reference) do nothing;

  insert into public.leaderboard_events (user_id, event_type, points, source_reference)
  select v_uid, 'learning_milestone', 15, 'learn-' || to_char(d::date, 'YYYY-MM-DD')
  from (
    select distinct a.scheduled_at::date as d
    from public.activities a
    where a.user_id = v_uid
      and a.completed = true
      and lower(coalesce(a.category, '')) in ('learning', 'research', 'reading', 'study')
  ) ldays
  on conflict (user_id, event_type, source_reference) do nothing;

  insert into public.leaderboard_events (user_id, event_type, points, source_reference)
  select
    v_uid,
    'project_milestone',
    case when fp.status in ('Launched', 'Completed') then 35 else 20 end,
    fp.id::text || '-' || fp.status
  from public.founder_projects fp
  where fp.user_id = v_uid
    and fp.visibility = 'public'
    and fp.status in ('Building', 'Prototype', 'Launched', 'Completed')
  on conflict (user_id, event_type, source_reference) do nothing;

  insert into public.leaderboard_events (user_id, event_type, points, source_reference)
  select v_uid, 'achievement_earned', 20, ac.id::text
  from public.achievements ac
  where ac.user_id = v_uid
  on conflict (user_id, event_type, source_reference) do nothing;

  -- Gentle companion care (max 3 meals counted per week in leaderboard)
  select coalesce(c.total_meals_fed, 0) into v_meals
  from public.companions c
  where c.user_id = v_uid;

  if v_meals > 0 then
    insert into public.leaderboard_events (user_id, event_type, points, source_reference)
    select v_uid, 'companion_care', 5, 'meal-' || s.n::text
    from generate_series(1, least(v_meals, 100)) as s(n)
    on conflict (user_id, event_type, source_reference) do nothing;
  end if;

  -- Aggregate Weekly (balanced caps: max 5 consistency days rewarded so rest days are honored!)
  select
    least(coalesce(sum(case when event_type = 'consistency_day' then points else 0 end), 0), 50),
    least(coalesce(sum(case when event_type = 'goal_completed' then points else 0 end), 0), 100),
    least(coalesce(sum(case when event_type = 'learning_milestone' then points else 0 end), 0), 60),
    least(coalesce(sum(case when event_type = 'project_milestone' then points else 0 end), 0), 70),
    least(coalesce(sum(case when event_type = 'achievement_earned' then points else 0 end), 0), 80),
    least(coalesce(sum(case when event_type = 'companion_care' then points else 0 end), 0), 15)
  into v_consistency_w, v_goal_w, v_learning_w, v_project_w, v_ach_w, v_comp_w
  from public.leaderboard_events
  where user_id = v_uid and created_at >= v_week_start;

  v_total_w := v_consistency_w + v_goal_w + v_learning_w + v_project_w + v_ach_w + v_comp_w;

  insert into public.leaderboard_entries (
    user_id, period_type, period_start, score,
    consistency_score, goal_score, learning_score, project_score, achievement_score, companion_score
  ) values (
    v_uid, 'weekly', v_week_start, v_total_w,
    v_consistency_w, v_goal_w, v_learning_w, v_project_w, v_ach_w, v_comp_w
  )
  on conflict (user_id, period_type, period_start) do update set
    score = excluded.score,
    consistency_score = excluded.consistency_score,
    goal_score = excluded.goal_score,
    learning_score = excluded.learning_score,
    project_score = excluded.project_score,
    achievement_score = excluded.achievement_score,
    companion_score = excluded.companion_score,
    updated_at = timezone('utc', now());

  -- Aggregate Monthly
  select
    least(coalesce(sum(case when event_type = 'consistency_day' then points else 0 end), 0), 200),
    least(coalesce(sum(case when event_type = 'goal_completed' then points else 0 end), 0), 300),
    least(coalesce(sum(case when event_type = 'learning_milestone' then points else 0 end), 0), 180),
    least(coalesce(sum(case when event_type = 'project_milestone' then points else 0 end), 0), 210),
    least(coalesce(sum(case when event_type = 'achievement_earned' then points else 0 end), 0), 240),
    least(coalesce(sum(case when event_type = 'companion_care' then points else 0 end), 0), 60)
  into v_consistency_m, v_goal_m, v_learning_m, v_project_m, v_ach_m, v_comp_m
  from public.leaderboard_events
  where user_id = v_uid and created_at >= v_month_start;

  v_total_m := v_consistency_m + v_goal_m + v_learning_m + v_project_m + v_ach_m + v_comp_m;

  insert into public.leaderboard_entries (
    user_id, period_type, period_start, score,
    consistency_score, goal_score, learning_score, project_score, achievement_score, companion_score
  ) values (
    v_uid, 'monthly', v_month_start, v_total_m,
    v_consistency_m, v_goal_m, v_learning_m, v_project_m, v_ach_m, v_comp_m
  )
  on conflict (user_id, period_type, period_start) do update set
    score = excluded.score,
    consistency_score = excluded.consistency_score,
    goal_score = excluded.goal_score,
    learning_score = excluded.learning_score,
    project_score = excluded.project_score,
    achievement_score = excluded.achievement_score,
    companion_score = excluded.companion_score,
    updated_at = timezone('utc', now());

  -- Aggregate All-time
  select
    coalesce(sum(case when event_type = 'consistency_day' then points else 0 end), 0),
    coalesce(sum(case when event_type = 'goal_completed' then points else 0 end), 0),
    coalesce(sum(case when event_type = 'learning_milestone' then points else 0 end), 0),
    coalesce(sum(case when event_type = 'project_milestone' then points else 0 end), 0),
    coalesce(sum(case when event_type = 'achievement_earned' then points else 0 end), 0),
    least(coalesce(sum(case when event_type = 'companion_care' then points else 0 end), 0), 250)
  into v_consistency_a, v_goal_a, v_learning_a, v_project_a, v_ach_a, v_comp_a
  from public.leaderboard_events
  where user_id = v_uid;

  v_total_a := v_consistency_a + v_goal_a + v_learning_a + v_project_a + v_ach_a + v_comp_a;

  insert into public.leaderboard_entries (
    user_id, period_type, period_start, score,
    consistency_score, goal_score, learning_score, project_score, achievement_score, companion_score
  ) values (
    v_uid, 'all_time', v_all_start, v_total_a,
    v_consistency_a, v_goal_a, v_learning_a, v_project_a, v_ach_a, v_comp_a
  )
  on conflict (user_id, period_type, period_start) do update set
    score = excluded.score,
    consistency_score = excluded.consistency_score,
    goal_score = excluded.goal_score,
    learning_score = excluded.learning_score,
    project_score = excluded.project_score,
    achievement_score = excluded.achievement_score,
    companion_score = excluded.companion_score,
    updated_at = timezone('utc', now());

  return jsonb_build_object(
    'weekly', v_total_w,
    'monthly', v_total_m,
    'all_time', v_total_a
  );
end;
$$;

revoke all on function public.refresh_my_leaderboard_score() from anon;
grant execute on function public.refresh_my_leaderboard_score() to authenticated;

-- 9. Public Display Assets Storage Bucket (strictly separated from private memo-images bucket)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'dive-public-assets',
  'dive-public-assets',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

-- Storage RLS: anyone can view public display assets; users can ONLY upload/update/delete inside their own <auth.uid()>/ folder
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'dive_assets_public_read') then
    create policy dive_assets_public_read on storage.objects
      for select using (bucket_id = 'dive-public-assets');
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'dive_assets_insert_own_folder') then
    create policy dive_assets_insert_own_folder on storage.objects
      for insert with check (
        bucket_id = 'dive-public-assets'
        and auth.role() = 'authenticated'
        and (storage.foldername(name))[1] = auth.uid()::text
      );
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'dive_assets_update_own_folder') then
    create policy dive_assets_update_own_folder on storage.objects
      for update using (
        bucket_id = 'dive-public-assets'
        and (storage.foldername(name))[1] = auth.uid()::text
      );
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'dive_assets_delete_own_folder') then
    create policy dive_assets_delete_own_folder on storage.objects
      for delete using (
        bucket_id = 'dive-public-assets'
        and (storage.foldername(name))[1] = auth.uid()::text
      );
  end if;
end $$;
