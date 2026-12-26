import {
  DEFAULT_LAYOUT_PRESETS,
  DEFAULT_TIMER_PRESETS,
  VERIFIED_ECOSYSTEM_GUIDES,
} from '../constants/ecosystem';
import {
  CURATED_AUTOMATION_GUIDES,
  CURATED_FOUNDER_TOOLS,
  DEFAULT_ONBOARDING,
} from '../constants/founder';
import { supabase } from './supabase';
import {
  AchievementRecord,
  ActivityRecord,
  AutomationGuideItem,
  CompanionProfile,
  DashboardPreferences,
  FounderToolItem,
  GameKey,
  GameScoreRecord,
  MemoImageRecord,
  MemoRecord,
  OnboardingAnswers,
  PriorityLevel,
  ReminderRecord,
  ReminderTone,
  StorageMode,
  UserGoal,
  UserProfile,
  WorkspaceData,
} from '../types/founder';
import { extractFirstName, formatLocalDateKey, normalizeGraphRange } from '../utils/founderLogic';
import { normalizeVisualMode } from '../utils/ecosystemLogic';
import { createDefaultCompanion } from '../utils/petLogic';
import {
  decodeRecurrence,
  encodeRecurrence,
  parseActivityDescription,
  parseMemoContent,
  serializeActivityDescription,
  serializeMemoContent,
} from '../utils/insightsLogic';

const LOCAL_WORKSPACE_KEY = 'founder_arc_local_workspace_v2';
const MEMO_BUCKET = 'memo-images';

export function createEmptyWorkspace(profile: UserProfile): WorkspaceData {
  return {
    profile,
    onboarding: { ...DEFAULT_ONBOARDING, biggestGoals: ['', '', ''] },
    preferences: {
      layoutStyle: 'Minimal',
      visualMode: 'minimal',
      founderProfile: 'Generalist Founder',
      customProfileLabel: '',
      activeLayoutId: DEFAULT_LAYOUT_PRESETS[0].id,
      savedLayouts: DEFAULT_LAYOUT_PRESETS,
      specializedSections: [],
      timerPresets: DEFAULT_TIMER_PRESETS,
      focusSessions: [],
      notificationRules: [],
      randomReminderSettings: {
        enabled: false,
        eligibleDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
        startTime: '09:30',
        endTime: '18:30',
        maxPerDay: 2,
        style: 'friendly',
      },
      customToneMessage: '',
      favoriteToolIds: [],
      favoriteGuideIds: [],
      dailyReminderTime: '09:00',
      activeGraphRange: '14d',
      browserNotificationsEnabled: false,
      benchmarkingOptIn: false,
      analyticsConsent: false,
      reminderTone: 'playful',
      quietHoursStart: '22:00',
      quietHoursEnd: '07:00',
      companion: createDefaultCompanion(),
    },
    goals: [],
    activities: [],
    reminders: [],
    memos: [],
    achievements: [],
    gameScores: [],
  };
}

export function loadLocalWorkspace(): WorkspaceData | null {
  try {
    const raw = window.localStorage.getItem(LOCAL_WORKSPACE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<WorkspaceData>;
    if (!parsed || !parsed.profile || !parsed.onboarding) return null;
    return {
      profile: parsed.profile,
      onboarding: parsed.onboarding,
      preferences: {
        layoutStyle: parsed.preferences?.layoutStyle ?? 'Minimal',
        visualMode: normalizeVisualMode(parsed.preferences?.visualMode, parsed.preferences?.layoutStyle),
        founderProfile: parsed.preferences?.founderProfile ?? 'Generalist Founder',
        customProfileLabel: parsed.preferences?.customProfileLabel ?? '',
        activeLayoutId: parsed.preferences?.activeLayoutId ?? DEFAULT_LAYOUT_PRESETS[0].id,
        savedLayouts: Array.isArray(parsed.preferences?.savedLayouts) && parsed.preferences.savedLayouts.length > 0
          ? parsed.preferences.savedLayouts
          : DEFAULT_LAYOUT_PRESETS,
        specializedSections: Array.isArray(parsed.preferences?.specializedSections)
          ? parsed.preferences.specializedSections
          : [],
        timerPresets: Array.isArray(parsed.preferences?.timerPresets) && parsed.preferences.timerPresets.length > 0
          ? parsed.preferences.timerPresets
          : DEFAULT_TIMER_PRESETS,
        focusSessions: Array.isArray(parsed.preferences?.focusSessions)
          ? parsed.preferences.focusSessions
          : [],
        notificationRules: Array.isArray(parsed.preferences?.notificationRules)
          ? parsed.preferences.notificationRules
          : [],
        randomReminderSettings: parsed.preferences?.randomReminderSettings ?? {
          enabled: false,
          eligibleDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
          startTime: '09:30',
          endTime: '18:30',
          maxPerDay: 2,
          style: 'friendly',
        },
        customToneMessage: parsed.preferences?.customToneMessage ?? '',
        favoriteToolIds: Array.isArray(parsed.preferences?.favoriteToolIds)
          ? parsed.preferences.favoriteToolIds
          : [],
        favoriteGuideIds: Array.isArray(parsed.preferences?.favoriteGuideIds)
          ? parsed.preferences.favoriteGuideIds
          : [],
        dailyReminderTime: parsed.preferences?.dailyReminderTime ?? '09:00',
        activeGraphRange: normalizeGraphRange(parsed.preferences?.activeGraphRange),
        browserNotificationsEnabled: Boolean(parsed.preferences?.browserNotificationsEnabled),
        benchmarkingOptIn: Boolean(parsed.preferences?.benchmarkingOptIn),
        analyticsConsent: Boolean(parsed.preferences?.analyticsConsent),
        petName: typeof parsed.preferences?.petName === 'string' ? parsed.preferences.petName : undefined,
        reminderTimezone:
          typeof parsed.preferences?.reminderTimezone === 'string'
            ? parsed.preferences.reminderTimezone
            : undefined,
        quietHoursStart:
          typeof parsed.preferences?.quietHoursStart === 'string'
            ? parsed.preferences.quietHoursStart
            : '22:00',
        quietHoursEnd:
          typeof parsed.preferences?.quietHoursEnd === 'string'
            ? parsed.preferences.quietHoursEnd
            : '07:00',
        reminderTone: normalizeReminderTone(parsed.preferences?.reminderTone),
        companion: parsed.preferences?.companion
          ? normalizeCompanion(parsed.preferences.companion, parsed.preferences.petName)
          : createDefaultCompanion(parsed.preferences?.petName),
      },
      goals: Array.isArray(parsed.goals) ? parsed.goals : [],
      activities: Array.isArray(parsed.activities) ? parsed.activities : [],
      reminders: Array.isArray(parsed.reminders) ? parsed.reminders : [],
      memos: Array.isArray(parsed.memos) ? parsed.memos : [],
      achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
      gameScores: Array.isArray(parsed.gameScores) ? parsed.gameScores : [],
    };
  } catch {
    return null;
  }
}

export function saveLocalWorkspace(data: WorkspaceData): void {
  try {
    window.localStorage.setItem(LOCAL_WORKSPACE_KEY, JSON.stringify(data));
  } catch {
    // Gracefully handle storage limits
  }
}

export function clearLocalWorkspace(): void {
  try {
    window.localStorage.removeItem(LOCAL_WORKSPACE_KEY);
  } catch {
    // Ignore
  }
}

function isoToLocalDateAndTime(iso: string | null | undefined, fallbackIso: string): {
  date: string;
  time?: string;
} {
  const source = iso || fallbackIso;
  const parsed = new Date(source);
  if (Number.isNaN(parsed.getTime())) {
    return { date: formatLocalDateKey(new Date()) };
  }
  const date = formatLocalDateKey(parsed);
  const hh = String(parsed.getHours()).padStart(2, '0');
  const mm = String(parsed.getMinutes()).padStart(2, '0');
  return { date, time: iso ? `${hh}:${mm}` : undefined };
}

function localDateTimeToIso(dateStr: string, timeStr?: string): string {
  const time = timeStr && /^\d{2}:\d{2}$/.test(timeStr) ? timeStr : '09:00';
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1, hh || 9, mm || 0, 0);
  return dt.toISOString();
}

function normalizePriority(val: unknown): PriorityLevel {
  if (val === 'high' || val === 'medium' || val === 'low') return val;
  return 'medium';
}

const VALID_TONES = new Set<ReminderTone>([
  'friendly', 'genz', 'playful', 'gentle', 'professional', 'direct', 'motivational', 'peaceful', 'funny', 'custom',
]);

function normalizeReminderTone(val: unknown): ReminderTone {
  if (typeof val === 'string' && VALID_TONES.has(val as ReminderTone)) return val as ReminderTone;
  return 'playful';
}

function normalizeCompanion(raw: Partial<CompanionProfile>, legacyName?: string): CompanionProfile {
  const base = createDefaultCompanion(legacyName);
  const validSpecies = new Set(['cat', 'dog', 'bunny', 'fox', 'penguin']);
  return {
    name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim().slice(0, 20) : base.name,
    species: raw.species && validSpecies.has(raw.species) ? raw.species : base.species,
    equippedAccessory: raw.equippedAccessory ?? null,
    activeEnvironment: raw.activeEnvironment ?? base.activeEnvironment,
    paused: Boolean(raw.paused),
    floatingEnabled: raw.floatingEnabled !== false,
    reducedMotion: Boolean(raw.reducedMotion),
    interactionBonusXp:
      typeof raw.interactionBonusXp === 'number' && Number.isFinite(raw.interactionBonusXp)
        ? Math.min(100, Math.max(0, raw.interactionBonusXp))
        : 0,
    foodInventory:
      typeof raw.foodInventory === 'number' && Number.isFinite(raw.foodInventory)
        ? Math.max(0, Math.floor(raw.foodInventory))
        : base.foodInventory,
    totalMealsFed:
      typeof raw.totalMealsFed === 'number' && Number.isFinite(raw.totalMealsFed)
        ? Math.max(0, Math.floor(raw.totalMealsFed))
        : 0,
    petRemindersEnabled: Boolean(raw.petRemindersEnabled),
    unlockedAnimations: Array.isArray(raw.unlockedAnimations) ? raw.unlockedAnimations : base.unlockedAnimations,
    recentEvents: Array.isArray(raw.recentEvents) ? raw.recentEvents.slice(0, 12) : [],
  };
}

export async function loadSupabaseWorkspace(authUser: {
  id: string;
  email?: string;
  user_metadata?: Record<string, unknown>;
}): Promise<WorkspaceData> {
  if (!supabase) {
    throw new Error('Authentication service is unavailable.');
  }

  const fallbackFullName =
    String(authUser.user_metadata?.full_name ?? authUser.user_metadata?.name ?? '').trim() ||
    extractFirstName('', authUser.email);
  const fallbackProfile: UserProfile = {
    id: authUser.id,
    email: authUser.email ?? '',
    fullName: fallbackFullName,
    firstName: extractFirstName(fallbackFullName, authUser.email),
    avatarUrl:
      typeof authUser.user_metadata?.avatar_url === 'string'
        ? authUser.user_metadata.avatar_url
        : undefined,
  };

  // Ensure profile row exists for authenticated user
  const [
    profileRes,
    onboardingRes,
    prefRes,
    goalsRes,
    activitiesRes,
    memosRes,
    memoImagesRes,
    achievementsRes,
    remindersRes,
    gamesRes,
  ] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', authUser.id).maybeSingle(),
    supabase.from('onboarding_responses').select('*').eq('user_id', authUser.id).maybeSingle(),
    supabase.from('dashboard_preferences').select('*').eq('user_id', authUser.id).maybeSingle(),
    supabase.from('goals').select('*').eq('user_id', authUser.id).order('created_at', { ascending: false }),
    supabase.from('activities').select('*').eq('user_id', authUser.id).order('scheduled_at', { ascending: false }),
    supabase.from('memos').select('*').eq('user_id', authUser.id).order('memo_date', { ascending: false }),
    supabase.from('memo_images').select('*').eq('user_id', authUser.id).order('created_at', { ascending: true }),
    supabase.from('achievements').select('*').eq('user_id', authUser.id).order('achieved_on', { ascending: false }),
    supabase.from('reminders').select('*').eq('user_id', authUser.id).order('remind_at', { ascending: true }),
    supabase.from('games_scores').select('*').eq('user_id', authUser.id).order('played_at', { ascending: false }),
  ]);

  const queryError =
    profileRes.error ??
    onboardingRes.error ??
    prefRes.error ??
    goalsRes.error ??
    activitiesRes.error ??
    memosRes.error ??
    memoImagesRes.error ??
    achievementsRes.error ??
    remindersRes.error ??
    gamesRes.error;

  if (queryError) {
    throw new Error('Unable to load your saved workspace right now. Please try again.');
  }

  // Safe non-duplicating profile initialization (never overwrites returning user records)
  if (!profileRes.data) {
    const { error: profileUpsertError } = await supabase.from('profiles').upsert(
      {
        id: authUser.id,
        display_name: fallbackProfile.fullName,
        avatar_url: fallbackProfile.avatarUrl ?? null,
      },
      { onConflict: 'id', ignoreDuplicates: true }
    );
    if (profileUpsertError) {
      throw new Error('Unable to initialize your account profile right now. Please try again.');
    }
  }

  const profile: UserProfile = profileRes.data
    ? {
        id: profileRes.data.id,
        email: fallbackProfile.email,
        fullName: profileRes.data.display_name || fallbackProfile.fullName,
        firstName: extractFirstName(profileRes.data.display_name || fallbackProfile.fullName, fallbackProfile.email),
        avatarUrl: profileRes.data.avatar_url ?? fallbackProfile.avatarUrl,
      }
    : fallbackProfile;

  const rawAnswers = (onboardingRes.data?.answers ?? {}) as Partial<OnboardingAnswers>;
  const rawGoals = Array.isArray(rawAnswers.biggestGoals) ? rawAnswers.biggestGoals : [];
  const onboarding: OnboardingAnswers = {
    ...DEFAULT_ONBOARDING,
    ...rawAnswers,
    completed: Boolean(onboardingRes.data?.completed_at || rawAnswers.completed),
    completedAt: onboardingRes.data?.completed_at ?? rawAnswers.completedAt,
    biggestGoals: [rawGoals[0] ?? '', rawGoals[1] ?? '', rawGoals[2] ?? ''],
  };

  const rawPrefs = (prefRes.data?.preferences ?? {}) as Partial<DashboardPreferences>;
  // Safely check optional dedicated companions table when migration has been applied
  let companionFromTable: CompanionProfile | null = null;
  try {
    const { data: compRow, error: compErr } = await supabase
      .from('companions')
      .select('name, species, equipped_accessory, active_environment, paused, floating_enabled, reduced_motion, interaction_bonus_xp, recent_events')
      .eq('user_id', authUser.id)
      .maybeSingle();
    if (!compErr && compRow) {
      companionFromTable = normalizeCompanion({
        name: compRow.name,
        species: compRow.species,
        equippedAccessory: compRow.equipped_accessory,
        activeEnvironment: compRow.active_environment,
        paused: compRow.paused,
        floatingEnabled: compRow.floating_enabled,
        reducedMotion: compRow.reduced_motion,
        interactionBonusXp: compRow.interaction_bonus_xp,
        recentEvents: compRow.recent_events,
      });
    }
  } catch {
    // Table not migrated yet — transparently fall back to dashboard_preferences.preferences.companion
  }

  const resolvedCompanion =
    companionFromTable ??
    (rawPrefs.companion
      ? normalizeCompanion(rawPrefs.companion, rawPrefs.petName)
      : createDefaultCompanion(rawPrefs.petName));

  const preferences: DashboardPreferences = {
    layoutStyle: rawPrefs.layoutStyle ?? onboarding.dashboardPreference ?? 'Minimal',
    visualMode: normalizeVisualMode(rawPrefs.visualMode, rawPrefs.layoutStyle ?? onboarding.dashboardPreference),
    founderProfile: rawPrefs.founderProfile ?? onboarding.founderProfile ?? 'Generalist Founder',
    customProfileLabel: rawPrefs.customProfileLabel ?? onboarding.customProfileLabel ?? '',
    activeLayoutId: rawPrefs.activeLayoutId ?? DEFAULT_LAYOUT_PRESETS[0].id,
    savedLayouts:
      Array.isArray(rawPrefs.savedLayouts) && rawPrefs.savedLayouts.length > 0
        ? rawPrefs.savedLayouts
        : DEFAULT_LAYOUT_PRESETS,
    specializedSections: Array.isArray(rawPrefs.specializedSections)
      ? rawPrefs.specializedSections
      : [],
    timerPresets:
      Array.isArray(rawPrefs.timerPresets) && rawPrefs.timerPresets.length > 0
        ? rawPrefs.timerPresets
        : DEFAULT_TIMER_PRESETS,
    focusSessions: Array.isArray(rawPrefs.focusSessions) ? rawPrefs.focusSessions : [],
    notificationRules: Array.isArray(rawPrefs.notificationRules) ? rawPrefs.notificationRules : [],
    randomReminderSettings: rawPrefs.randomReminderSettings ?? {
      enabled: false,
      eligibleDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      startTime: '09:30',
      endTime: '18:30',
      maxPerDay: 2,
      style: 'friendly',
    },
    customToneMessage: typeof rawPrefs.customToneMessage === 'string' ? rawPrefs.customToneMessage : '',
    favoriteToolIds: Array.isArray(rawPrefs.favoriteToolIds) ? rawPrefs.favoriteToolIds : [],
    favoriteGuideIds: Array.isArray(rawPrefs.favoriteGuideIds) ? rawPrefs.favoriteGuideIds : [],
    dailyReminderTime: rawPrefs.dailyReminderTime ?? onboarding.dailyReminderTime ?? '09:00',
    activeGraphRange: normalizeGraphRange(rawPrefs.activeGraphRange),
    browserNotificationsEnabled: Boolean(rawPrefs.browserNotificationsEnabled),
    benchmarkingOptIn: Boolean(rawPrefs.benchmarkingOptIn),
    analyticsConsent: Boolean(rawPrefs.analyticsConsent),
    petName: resolvedCompanion.name,
    reminderTimezone:
      typeof rawPrefs.reminderTimezone === 'string' ? rawPrefs.reminderTimezone : undefined,
    quietHoursStart:
      typeof rawPrefs.quietHoursStart === 'string' ? rawPrefs.quietHoursStart : '22:00',
    quietHoursEnd:
      typeof rawPrefs.quietHoursEnd === 'string' ? rawPrefs.quietHoursEnd : '07:00',
    reminderTone: normalizeReminderTone(rawPrefs.reminderTone),
    companion: resolvedCompanion,
  };

  const goals: UserGoal[] = (goalsRes.data ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description ?? undefined,
    category: row.category ?? 'General',
    status:
      row.status === 'completed' || row.status === 'archived' ? row.status : 'active',
    priority: normalizePriority(row.priority),
    targetDate: row.target_date ?? undefined,
    source: 'manual',
    createdAt: row.created_at,
  }));

  const activities: ActivityRecord[] = (activitiesRes.data ?? []).map((row) => {
    const dt = isoToLocalDateAndTime(row.scheduled_at, row.created_at);
    const meta = parseActivityDescription(row.description);
    return {
      id: row.id,
      title: row.title,
      category: row.category ?? 'Tasks',
      activityDate: dt.date,
      activityTime: dt.time,
      priority: normalizePriority(row.priority),
      isMilestone: meta.isMilestone,
      completed: row.status === 'completed' || Boolean(row.completed_at),
      completedAt: row.completed_at ?? undefined,
      durationMinutes: meta.durationMinutes,
      goalId: row.goal_id ?? undefined,
      notes: meta.notes || undefined,
      createdAt: row.created_at,
    };
  });

  // Resolve signed URLs for private memo-images bucket
  const imageRows = memoImagesRes.data ?? [];
  const signedMap = new Map<string, string>();
  if (imageRows.length > 0) {
    const paths = imageRows.map((r) => r.storage_path).filter(Boolean);
    if (paths.length > 0) {
      const { data: signedData } = await supabase.storage
        .from(MEMO_BUCKET)
        .createSignedUrls(paths, 60 * 60);
      if (signedData) {
        signedData.forEach((entry) => {
          if (entry.path && entry.signedUrl) {
            signedMap.set(entry.path, entry.signedUrl);
          }
        });
      }
    }
  }

  const imagesByMemo = new Map<string, MemoImageRecord[]>();
  for (const row of imageRows) {
    const arr = imagesByMemo.get(row.memo_id) ?? [];
    arr.push({
      id: row.id,
      memoId: row.memo_id,
      storagePath: row.storage_path,
      signedUrl: signedMap.get(row.storage_path),
      altText: row.alt_text ?? undefined,
      createdAt: row.created_at,
    });
    imagesByMemo.set(row.memo_id, arr);
  }

  const memos: MemoRecord[] = (memosRes.data ?? []).map((row) => {
    const parsed = parseMemoContent(row.content ?? '');
    return {
      id: row.id,
      title: row.title ?? '',
      body: parsed.body,
      memoDate: row.memo_date ?? formatLocalDateKey(new Date(row.created_at)),
      tags: Array.isArray(row.tags) ? row.tags : [],
      externalUrls: parsed.externalUrls,
      isFavorite: Boolean(row.is_favorite),
      images: imagesByMemo.get(row.id) ?? [],
      createdAt: row.created_at,
    };
  });

  const achievements: AchievementRecord[] = (achievementsRes.data ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description ?? undefined,
    achievedOn: row.achieved_on,
    createdAt: row.created_at,
  }));

  const reminders: ReminderRecord[] = (remindersRes.data ?? []).map((row) => {
    const rec = decodeRecurrence(row.recurrence);
    const dt = isoToLocalDateAndTime(row.remind_at, row.created_at);
    return {
      id: row.id,
      title: row.title,
      message: row.message ?? undefined,
      timeOfDay: dt.time ?? '09:00',
      cadence: rec.cadence,
      recurringDays: rec.recurringDays,
      enabled: Boolean(row.enabled),
      source: 'manual',
      createdAt: row.created_at,
    };
  });

  const gameScores: GameScoreRecord[] = (gamesRes.data ?? []).map((row) => ({
    id: row.id,
    gameKey: row.game_key as GameKey,
    score: Number(row.score) || 0,
    durationSeconds: row.duration_seconds ?? undefined,
    playedAt: row.played_at,
  }));

  return {
    profile,
    onboarding,
    preferences,
    goals,
    activities,
    reminders,
    memos,
    achievements,
    gameScores,
  };
}

export async function loadDirectoryTools(): Promise<FounderToolItem[]> {
  if (!supabase) return CURATED_FOUNDER_TOOLS;
  try {
    const { data, error } = await supabase
      .from('founder_tools')
      .select('id, name, description, category, website_url, pricing, features, tags')
      .order('name', { ascending: true });
    if (error || !data || data.length === 0) return CURATED_FOUNDER_TOOLS;
    return data.map((row) => ({
      id: row.id,
      name: row.name,
      description: row.description ?? '',
      category: row.category,
      websiteUrl: row.website_url,
      pricing: row.pricing === 'Free' || row.pricing === 'Paid' ? row.pricing : 'Freemium',
      features: Array.isArray(row.features) ? row.features : [],
      tags: Array.isArray(row.tags) ? row.tags : [],
    }));
  } catch {
    return CURATED_FOUNDER_TOOLS;
  }
}

export async function loadAutomationGuides(): Promise<AutomationGuideItem[]> {
  const fallbackCombined = [...VERIFIED_ECOSYSTEM_GUIDES, ...CURATED_AUTOMATION_GUIDES];
  if (!supabase) return fallbackCombined;
  try {
    const { data, error } = await supabase
      .from('automation_guides')
      .select('id, title, summary, category, difficulty, tools_required, steps, external_links, pricing')
      .order('title', { ascending: true });
    if (error || !data || data.length === 0) return fallbackCombined;
    const remoteItems: AutomationGuideItem[] = data.map((row) => ({
      id: row.id,
      title: row.title,
      summary: row.summary ?? '',
      category: row.category ?? 'Automation',
      difficulty:
        row.difficulty === 'Intermediate' || row.difficulty === 'Advanced'
          ? row.difficulty
          : 'Beginner',
      toolsRequired: Array.isArray(row.tools_required) ? row.tools_required : [],
      steps: Array.isArray(row.steps) ? row.steps : [],
      externalLinks: Array.isArray(row.external_links) ? row.external_links : [],
      pricing: row.pricing === 'Free' || row.pricing === 'Paid' ? row.pricing : 'Freemium',
    }));
    const existingIds = new Set(remoteItems.map((g) => g.id));
    return [...VERIFIED_ECOSYSTEM_GUIDES.filter((g) => !existingIds.has(g.id)), ...remoteItems];
  } catch {
    return fallbackCombined;
  }
}

export async function persistOnboarding(
  mode: StorageMode,
  userId: string,
  answers: OnboardingAnswers
): Promise<void> {
  if (mode !== 'supabase' || !supabase) return;
  const { error } = await supabase.from('onboarding_responses').upsert(
    {
      user_id: userId,
      answers,
      completed_at: answers.completed ? answers.completedAt ?? new Date().toISOString() : null,
    },
    { onConflict: 'user_id' }
  );
  if (error) throw new Error('Could not save your preferences. Please try again.');
}

export async function persistPreferences(
  mode: StorageMode,
  userId: string,
  preferences: DashboardPreferences
): Promise<void> {
  if (mode !== 'supabase' || !supabase) return;
  const { error } = await supabase.from('dashboard_preferences').upsert(
    {
      user_id: userId,
      preferences,
    },
    { onConflict: 'user_id' }
  );
  if (error) throw new Error('Could not update display preferences.');
}

export async function persistCompanionProfile(
  mode: StorageMode,
  userId: string,
  companion: CompanionProfile,
  currentPrefs: DashboardPreferences
): Promise<void> {
  if (mode !== 'supabase' || !supabase) return;
  // Always persist inside dashboard_preferences so it works immediately
  await persistPreferences(mode, userId, {
    ...currentPrefs,
    petName: companion.name,
    companion,
  });
  // Best-effort sync to dedicated companions table once migration is applied
  try {
    await supabase.from('companions').upsert(
      {
        user_id: userId,
        name: companion.name,
        species: companion.species,
        equipped_accessory: companion.equippedAccessory ?? null,
        active_environment: companion.activeEnvironment,
        paused: companion.paused,
        floating_enabled: companion.floatingEnabled,
        reduced_motion: companion.reducedMotion,
        interaction_bonus_xp: companion.interactionBonusXp,
        recent_events: companion.recentEvents.slice(0, 12),
      },
      { onConflict: 'user_id' }
    );
  } catch {
    // Migration not applied yet — preferences storage already succeeded
  }
}

export async function persistGoal(
  mode: StorageMode,
  userId: string,
  goal: UserGoal
): Promise<void> {
  if (mode !== 'supabase' || !supabase) return;
  const { error } = await supabase.from('goals').upsert({
    id: goal.id,
    user_id: userId,
    title: goal.title,
    description: goal.description ?? null,
    category: goal.category,
    status: goal.status,
    priority: goal.priority,
    target_date: goal.targetDate ?? null,
  });
  if (error) throw new Error('Could not save goal.');
}

export async function deleteGoalRemote(mode: StorageMode, goalId: string): Promise<void> {
  if (mode !== 'supabase' || !supabase) return;
  const { error } = await supabase.from('goals').delete().eq('id', goalId);
  if (error) throw new Error('Could not delete goal.');
}

export async function persistActivity(
  mode: StorageMode,
  userId: string,
  activity: ActivityRecord
): Promise<void> {
  if (mode !== 'supabase' || !supabase) return;
  const { error } = await supabase.from('activities').upsert({
    id: activity.id,
    user_id: userId,
    goal_id: activity.goalId ?? null,
    title: activity.title,
    description: serializeActivityDescription(
      activity.notes,
      activity.durationMinutes,
      activity.isMilestone
    ),
    category: activity.category,
    priority: activity.priority,
    status: activity.completed ? 'completed' : 'planned',
    scheduled_at: localDateTimeToIso(activity.activityDate, activity.activityTime),
    completed_at: activity.completed ? activity.completedAt ?? new Date().toISOString() : null,
  });
  if (error) throw new Error('Could not save activity.');
}

export async function deleteActivityRemote(mode: StorageMode, activityId: string): Promise<void> {
  if (mode !== 'supabase' || !supabase) return;
  const { error } = await supabase.from('activities').delete().eq('id', activityId);
  if (error) throw new Error('Could not delete activity.');
}

export async function persistReminder(
  mode: StorageMode,
  userId: string,
  reminder: ReminderRecord
): Promise<void> {
  if (mode !== 'supabase' || !supabase) return;
  const todayStr = formatLocalDateKey(new Date());
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const { error } = await supabase.from('reminders').upsert({
    id: reminder.id,
    user_id: userId,
    title: reminder.title,
    message: reminder.message ?? null,
    remind_at: localDateTimeToIso(todayStr, reminder.timeOfDay),
    timezone: tz,
    recurrence: encodeRecurrence(reminder.cadence, reminder.recurringDays),
    enabled: reminder.enabled,
  });
  if (error) throw new Error('Could not save reminder.');
}

export async function deleteReminderRemote(mode: StorageMode, reminderId: string): Promise<void> {
  if (mode !== 'supabase' || !supabase) return;
  const { error } = await supabase.from('reminders').delete().eq('id', reminderId);
  if (error) throw new Error('Could not delete reminder.');
}

export async function persistMemo(
  mode: StorageMode,
  userId: string,
  memo: MemoRecord
): Promise<void> {
  if (mode !== 'supabase' || !supabase) return;
  const { error } = await supabase.from('memos').upsert({
    id: memo.id,
    user_id: userId,
    title: memo.title,
    content: serializeMemoContent(memo.body, memo.externalUrls),
    memo_date: memo.memoDate,
    tags: memo.tags,
    is_favorite: memo.isFavorite,
  });
  if (error) throw new Error('Could not save memo.');
}

export async function deleteMemoRemote(mode: StorageMode, memo: MemoRecord): Promise<void> {
  if (mode !== 'supabase' || !supabase) return;
  // Clean up attached private storage objects first
  if (memo.images.length > 0) {
    const paths = memo.images.map((img) => img.storagePath).filter(Boolean);
    if (paths.length > 0) {
      await supabase.storage.from(MEMO_BUCKET).remove(paths);
    }
  }
  const { error } = await supabase.from('memos').delete().eq('id', memo.id);
  if (error) throw new Error('Could not delete memo.');
}

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

export async function uploadMemoImage(
  mode: StorageMode,
  userId: string,
  memoId: string,
  file: File
): Promise<MemoImageRecord> {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
    throw new Error('Please upload a JPG, PNG, WebP, or GIF image.');
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('Images must be smaller than 8 MB.');
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 64) || 'photo.jpg';
  const id =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `img-${Date.now()}`;
  const storagePath = `${userId}/${memoId}/${id}-${safeName}`;

  if (mode === 'supabase' && supabase) {
    const { error: uploadError } = await supabase.storage
      .from(MEMO_BUCKET)
      .upload(storagePath, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: file.type,
      });
    if (uploadError) {
      throw new Error('Photo upload failed. Please try a smaller JPG, PNG, or WebP image.');
    }

    const { error: insertError } = await supabase.from('memo_images').insert({
      id,
      user_id: userId,
      memo_id: memoId,
      storage_path: storagePath,
      alt_text: file.name,
    });
    if (insertError) {
      await supabase.storage.from(MEMO_BUCKET).remove([storagePath]);
      throw new Error('Could not attach photo to this memo.');
    }

    const { data: signedData } = await supabase.storage
      .from(MEMO_BUCKET)
      .createSignedUrl(storagePath, 60 * 60);

    return {
      id,
      memoId,
      storagePath,
      signedUrl: signedData?.signedUrl,
      altText: file.name,
      createdAt: new Date().toISOString(),
    };
  }

  // Local preview mode: convert image to browser data URL for previewing
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read selected image.'));
    reader.readAsDataURL(file);
  });

  return {
    id,
    memoId,
    storagePath,
    signedUrl: dataUrl,
    altText: file.name,
    createdAt: new Date().toISOString(),
  };
}

export async function persistAchievement(
  mode: StorageMode,
  userId: string,
  achievement: AchievementRecord
): Promise<void> {
  if (mode !== 'supabase' || !supabase) return;
  const { error } = await supabase.from('achievements').upsert({
    id: achievement.id,
    user_id: userId,
    title: achievement.title,
    description: achievement.description ?? null,
    achieved_on: achievement.achievedOn,
  });
  if (error) throw new Error('Could not save achievement.');
}

export async function persistGameScore(
  mode: StorageMode,
  userId: string,
  score: GameScoreRecord
): Promise<void> {
  if (mode !== 'supabase' || !supabase) return;
  const { error } = await supabase.from('games_scores').insert({
    id: score.id,
    user_id: userId,
    game_key: score.gameKey,
    score: score.score,
    duration_seconds: score.durationSeconds ?? null,
    played_at: score.playedAt,
  });
  if (error) throw new Error('Could not save game score.');
}
