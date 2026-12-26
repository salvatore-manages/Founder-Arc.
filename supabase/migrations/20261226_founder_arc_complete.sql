-- FOUNDER ARC. — Safe Additive Complete Schema & RLS Migration
-- Target project: FOUNDO (lizsnejjlxneqlwfixrr)
-- Rules: Strictly non-destructive (NO DROP TABLE, NO TRUNCATE, preserves existing rows).

create extension if not exists pgcrypto;

-- Shared updated_at trigger helper
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- 1. Companion profile table (5 species, accessories, environments, pause mode, XP event log)
create table if not exists public.companions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text not null default 'Mochi' check (char_length(name) between 1 and 20),
  species text not null default 'cat' check (species in ('cat', 'dog', 'bunny', 'fox', 'penguin')),
  equipped_accessory text check (equipped_accessory is null or equipped_accessory in ('sprout', 'scarf', 'glasses', 'beanie', 'star_pin')),
  active_environment text not null default 'cozy_desk' check (active_environment in ('cozy_desk', 'sunlit_garden', 'night_studio', 'cloud_rooftop')),
  paused boolean not null default false,
  floating_enabled boolean not null default true,
  reduced_motion boolean not null default false,
  interaction_bonus_xp integer not null default 0 check (interaction_bonus_xp between 0 and 100),
  recent_events jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

alter table public.companions enable row level security;

drop trigger if exists set_companions_updated_at on public.companions;
create trigger set_companions_updated_at
  before update on public.companions
  for each row execute function public.handle_updated_at();

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'companions' and policyname = 'companions_select_own') then
    create policy companions_select_own on public.companions for select using (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'companions' and policyname = 'companions_insert_own') then
    create policy companions_insert_own on public.companions for insert with check (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'companions' and policyname = 'companions_update_own') then
    create policy companions_update_own on public.companions for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'companions' and policyname = 'companions_delete_own') then
    create policy companions_delete_own on public.companions for delete using (auth.uid() = user_id);
  end if;
end $$;

-- 2. Web Push Subscriptions table (per-device endpoint owned by authenticated user)
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth_key text not null,
  user_agent text,
  timezone text not null default 'UTC',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_push_subscriptions_user_id on public.push_subscriptions(user_id);

alter table public.push_subscriptions enable row level security;

drop trigger if exists set_push_subscriptions_updated_at on public.push_subscriptions;
create trigger set_push_subscriptions_updated_at
  before update on public.push_subscriptions
  for each row execute function public.handle_updated_at();

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'push_subscriptions' and policyname = 'push_subs_select_own') then
    create policy push_subs_select_own on public.push_subscriptions for select using (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'push_subscriptions' and policyname = 'push_subs_insert_own') then
    create policy push_subs_insert_own on public.push_subscriptions for insert with check (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'push_subscriptions' and policyname = 'push_subs_update_own') then
    create policy push_subs_update_own on public.push_subscriptions for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'push_subscriptions' and policyname = 'push_subs_delete_own') then
    create policy push_subs_delete_own on public.push_subscriptions for delete using (auth.uid() = user_id);
  end if;
end $$;

-- 3. Notification Delivery Log table (prevents duplicate sends per reminder/minute/device)
create table if not exists public.notification_delivery_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  reminder_id uuid not null references public.reminders(id) on delete cascade,
  subscription_id uuid references public.push_subscriptions(id) on delete set null,
  delivery_slot text not null, -- e.g. '2026-12-26T09:00' in user's timezone
  status text not null default 'sent' check (status in ('sent', 'failed', 'skipped_quiet_hours', 'expired')),
  http_status integer,
  created_at timestamptz not null default timezone('utc', now()),
  unique (reminder_id, subscription_id, delivery_slot)
);

create index if not exists idx_notif_logs_user_created on public.notification_delivery_logs(user_id, created_at desc);

alter table public.notification_delivery_logs enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'notification_delivery_logs' and policyname = 'notif_logs_select_own') then
    create policy notif_logs_select_own on public.notification_delivery_logs for select using (auth.uid() = user_id);
  end if;
end $$;

-- 4. Additive performance indexes on existing FOUNDO tables (safe if already present)
create index if not exists idx_activities_user_scheduled on public.activities(user_id, scheduled_at desc);
create index if not exists idx_goals_user_status on public.goals(user_id, status);
create index if not exists idx_memos_user_date on public.memos(user_id, memo_date desc);
create index if not exists idx_memo_images_memo_id on public.memo_images(memo_id);
create index if not exists idx_achievements_user_date on public.achievements(user_id, achieved_on desc);
create index if not exists idx_reminders_user_enabled on public.reminders(user_id, enabled);
create index if not exists idx_games_scores_user_game on public.games_scores(user_id, game_key, played_at desc);

-- 5. Audit & ensure RLS is enabled across all 12 existing FOUNDO tables
alter table if exists public.profiles enable row level security;
alter table if exists public.onboarding_responses enable row level security;
alter table if exists public.dashboard_preferences enable row level security;
alter table if exists public.goals enable row level security;
alter table if exists public.activities enable row level security;
alter table if exists public.memos enable row level security;
alter table if exists public.memo_images enable row level security;
alter table if exists public.achievements enable row level security;
alter table if exists public.reminders enable row level security;
alter table if exists public.games_scores enable row level security;
alter table if exists public.founder_tools enable row level security;
alter table if exists public.automation_guides enable row level security;

-- 6. Ensure published-only public read policies on directory catalogs (if column exists)
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'founder_tools' and column_name = 'is_published'
  ) then
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'founder_tools' and policyname = 'founder_tools_public_published') then
      create policy founder_tools_public_published on public.founder_tools for select using (is_published = true);
    end if;
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'automation_guides' and column_name = 'is_published'
  ) then
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'automation_guides' and policyname = 'automation_guides_public_published') then
      create policy automation_guides_public_published on public.automation_guides for select using (is_published = true);
    end if;
  end if;
end $$;
