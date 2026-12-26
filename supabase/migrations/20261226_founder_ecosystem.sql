-- FOUNDER ARC. — Safe Additive Ecosystem Migration (v2)
-- Target project: FOUNDO (lizsnejjlxneqlwfixrr, ap-south-1)
-- Rules: Strictly non-destructive (NO DROP TABLE, NO TRUNCATE, preserves all existing users & records).
-- Apply AFTER 20261226_founder_arc_complete.sql inside Supabase Dashboard -> SQL Editor.

create extension if not exists pgcrypto;

-- 1. Extend existing companions table with food, feeding, nudges, and unlocked animations
alter table if exists public.companions
  add column if not exists food_inventory integer not null default 3 check (food_inventory >= 0),
  add column if not exists total_meals_fed integer not null default 0 check (total_meals_fed >= 0),
  add column if not exists pet_reminders_enabled boolean not null default false,
  add column if not exists unlocked_animations text[] not null default array['idle', 'wave']::text[];

-- 2. Custom Timer Presets table (up to 50 presets per user enforced in app & reasonable bounds here)
create table if not exists public.custom_timer_presets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  preset_key text not null,
  name text not null check (char_length(name) between 1 and 80),
  mode text not null check (mode in ('countdown', 'stopwatch', 'pomodoro', 'interval')),
  duration_minutes integer not null default 25 check (duration_minutes between 0 and 240),
  break_minutes integer not null default 5 check (break_minutes between 0 and 60),
  long_break_minutes integer not null default 15 check (long_break_minutes between 0 and 90),
  repetitions integer not null default 1 check (repetitions between 1 and 20),
  sound_enabled boolean not null default true,
  notify_enabled boolean not null default true,
  color text not null default '#4B3E7F',
  linked_goal_id uuid references public.goals(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, preset_key)
);

create index if not exists idx_custom_timer_presets_user on public.custom_timer_presets(user_id);
alter table public.custom_timer_presets enable row level security;

drop trigger if exists set_custom_timer_presets_updated_at on public.custom_timer_presets;
create trigger set_custom_timer_presets_updated_at
  before update on public.custom_timer_presets
  for each row execute function public.handle_updated_at();

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'custom_timer_presets' and policyname = 'timer_presets_select_own') then
    create policy timer_presets_select_own on public.custom_timer_presets for select using (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'custom_timer_presets' and policyname = 'timer_presets_insert_own') then
    create policy timer_presets_insert_own on public.custom_timer_presets for insert with check (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'custom_timer_presets' and policyname = 'timer_presets_update_own') then
    create policy timer_presets_update_own on public.custom_timer_presets for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'custom_timer_presets' and policyname = 'timer_presets_delete_own') then
    create policy timer_presets_delete_own on public.custom_timer_presets for delete using (auth.uid() = user_id);
  end if;
end $$;

-- 3. Focus Sessions History table
create table if not exists public.focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  preset_name text not null check (char_length(preset_name) between 1 and 80),
  mode text not null check (mode in ('countdown', 'stopwatch', 'pomodoro', 'interval')),
  duration_seconds integer not null check (duration_seconds > 0),
  linked_goal_id uuid references public.goals(id) on delete set null,
  completed_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_focus_sessions_user_completed on public.focus_sessions(user_id, completed_at desc);
alter table public.focus_sessions enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'focus_sessions' and policyname = 'focus_sessions_select_own') then
    create policy focus_sessions_select_own on public.focus_sessions for select using (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'focus_sessions' and policyname = 'focus_sessions_insert_own') then
    create policy focus_sessions_insert_own on public.focus_sessions for insert with check (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'focus_sessions' and policyname = 'focus_sessions_delete_own') then
    create policy focus_sessions_delete_own on public.focus_sessions for delete using (auth.uid() = user_id);
  end if;
end $$;

-- 4. Custom Notification Rules table
create table if not exists public.custom_notification_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  rule_key text not null,
  label text not null check (char_length(label) between 1 and 100),
  time_of_day text not null check (time_of_day ~ '^\d{2}:\d{2}$'),
  days_of_week integer[] not null default array[1,2,3,4,5]::integer[],
  tone text not null default 'warm' check (tone in ('warm', 'direct', 'calm', 'minimal', 'playful', 'professional', 'encouraging', 'friendly', 'focused', 'custom')),
  custom_message text,
  enabled boolean not null default true,
  linked_section text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, rule_key)
);

create index if not exists idx_notification_rules_user on public.custom_notification_rules(user_id, enabled);
alter table public.custom_notification_rules enable row level security;

drop trigger if exists set_custom_notification_rules_updated_at on public.custom_notification_rules;
create trigger set_custom_notification_rules_updated_at
  before update on public.custom_notification_rules
  for each row execute function public.handle_updated_at();

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'custom_notification_rules' and policyname = 'notif_rules_select_own') then
    create policy notif_rules_select_own on public.custom_notification_rules for select using (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'custom_notification_rules' and policyname = 'notif_rules_insert_own') then
    create policy notif_rules_insert_own on public.custom_notification_rules for insert with check (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'custom_notification_rules' and policyname = 'notif_rules_update_own') then
    create policy notif_rules_update_own on public.custom_notification_rules for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'custom_notification_rules' and policyname = 'notif_rules_delete_own') then
    create policy notif_rules_delete_own on public.custom_notification_rules for delete using (auth.uid() = user_id);
  end if;
end $$;

-- 5. Saved Dashboard Layouts table
create table if not exists public.dashboard_layouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  layout_key text not null,
  name text not null check (char_length(name) between 1 and 80),
  visual_mode text not null default 'minimal' check (visual_mode in ('minimal', 'glass', 'analytical', 'garden')),
  accent_color text not null default '#4F4186',
  chart_style text not null default 'bars' check (chart_style in ('bars', 'line', 'area')),
  widgets jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, layout_key)
);

create index if not exists idx_dashboard_layouts_user on public.dashboard_layouts(user_id);
alter table public.dashboard_layouts enable row level security;

drop trigger if exists set_dashboard_layouts_updated_at on public.dashboard_layouts;
create trigger set_dashboard_layouts_updated_at
  before update on public.dashboard_layouts
  for each row execute function public.handle_updated_at();

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'dashboard_layouts' and policyname = 'dash_layouts_select_own') then
    create policy dash_layouts_select_own on public.dashboard_layouts for select using (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'dashboard_layouts' and policyname = 'dash_layouts_insert_own') then
    create policy dash_layouts_insert_own on public.dashboard_layouts for insert with check (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'dashboard_layouts' and policyname = 'dash_layouts_update_own') then
    create policy dash_layouts_update_own on public.dashboard_layouts for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'dashboard_layouts' and policyname = 'dash_layouts_delete_own') then
    create policy dash_layouts_delete_own on public.dashboard_layouts for delete using (auth.uid() = user_id);
  end if;
end $$;

-- 6. User favorites for Tools/Free Alternatives & Guides
create table if not exists public.user_tool_favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  tool_id text not null,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, tool_id)
);

alter table public.user_tool_favorites enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'user_tool_favorites' and policyname = 'tool_favs_select_own') then
    create policy tool_favs_select_own on public.user_tool_favorites for select using (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'user_tool_favorites' and policyname = 'tool_favs_insert_own') then
    create policy tool_favs_insert_own on public.user_tool_favorites for insert with check (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'user_tool_favorites' and policyname = 'tool_favs_delete_own') then
    create policy tool_favs_delete_own on public.user_tool_favorites for delete using (auth.uid() = user_id);
  end if;
end $$;

create table if not exists public.user_guide_favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  guide_id text not null,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, guide_id)
);

alter table public.user_guide_favorites enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'user_guide_favorites' and policyname = 'guide_favs_select_own') then
    create policy guide_favs_select_own on public.user_guide_favorites for select using (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'user_guide_favorites' and policyname = 'guide_favs_insert_own') then
    create policy guide_favs_insert_own on public.user_guide_favorites for insert with check (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'user_guide_favorites' and policyname = 'guide_favs_delete_own') then
    create policy guide_favs_delete_own on public.user_guide_favorites for delete using (auth.uid() = user_id);
  end if;
end $$;

-- 7. Consolidated Game Progress table (personal bests & play counts across 10 games)
create table if not exists public.game_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  game_key text not null check (game_key in (
    'memory_matrix',
    'pattern_detective',
    'logic_grid',
    'code_breaker',
    'speed_typing',
    'word_association',
    'focus_quest',
    'decision_simulator',
    'startup_architect',
    'idea_machine'
  )),
  best_score integer not null default 0 check (best_score >= 0),
  plays_count integer not null default 0 check (plays_count >= 0),
  last_played_at timestamptz,
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, game_key)
);

alter table public.game_progress enable row level security;
drop trigger if exists set_game_progress_updated_at on public.game_progress;
create trigger set_game_progress_updated_at
  before update on public.game_progress
  for each row execute function public.handle_updated_at();

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'game_progress' and policyname = 'game_progress_select_own') then
    create policy game_progress_select_own on public.game_progress for select using (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'game_progress' and policyname = 'game_progress_insert_own') then
    create policy game_progress_insert_own on public.game_progress for insert with check (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'game_progress' and policyname = 'game_progress_update_own') then
    create policy game_progress_update_own on public.game_progress for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
  end if;
end $$;

-- 8. Additive CMS fields on founder_tools & automation_guides (safe if already present)
alter table if exists public.founder_tools
  add column if not exists is_published boolean not null default true,
  add column if not exists replaces text,
  add column if not exists limitations text,
  add column if not exists platforms text[],
  add column if not exists last_verified text,
  add column if not exists verification_status text not null default 'verified' check (verification_status in ('verified', 'requires_verification'));

alter table if exists public.automation_guides
  add column if not exists is_published boolean not null default true,
  add column if not exists intro text,
  add column if not exists why_use_it text,
  add column if not exists free_vs_paid text,
  add column if not exists troubleshooting text[],
  add column if not exists last_verified text,
  add column if not exists verification_status text not null default 'verified' check (verification_status in ('verified', 'requires_verification'));

-- Ensure published-only public SELECT policies exist (safe idempotent check)
do $$
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'founder_tools' and column_name = 'is_published') then
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'founder_tools' and policyname = 'founder_tools_public_published') then
      create policy founder_tools_public_published on public.founder_tools for select using (is_published = true);
    end if;
  end if;

  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'automation_guides' and column_name = 'is_published') then
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'automation_guides' and policyname = 'automation_guides_public_published') then
      create policy automation_guides_public_published on public.automation_guides for select using (is_published = true);
    end if;
  end if;
end $$;
