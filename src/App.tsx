/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { AppShell } from './components/AppShell';
import { AuthLanding } from './components/AuthLanding';
import { DiveView } from './components/DiveView';
import { FloatingCompanion } from './components/FloatingCompanion';
import { HomeDashboard } from './components/HomeDashboard';
import { LeaderboardView } from './components/LeaderboardView';
import { MemoView } from './components/MemoView';
import { MoreView } from './components/MoreView';
import { MyProfileView } from './components/MyProfileView';
import { OnboardingSurvey } from './components/OnboardingSurvey';
import { ActiveModalType, QuickActionModals } from './components/QuickActionModals';
import {
  CURATED_AUTOMATION_GUIDES,
  CURATED_FOUNDER_TOOLS,
  REMINDER_TONE_MESSAGES,
  WEEKDAYS,
} from './constants/founder';
import { setAnalyticsConsent, trackEvent } from './lib/analytics';
import { toFriendlyAuthError, toFriendlySaveError } from './lib/errorMessages';
import {
  isInsideQuietHours,
  subscribeToWebPush,
  unsubscribeFromWebPush,
} from './lib/pushNotifications';
import {
  clearLocalWorkspace,
  createEmptyWorkspace,
  deleteActivityRemote,
  deleteGoalRemote,
  deleteMemoRemote,
  deleteReminderRemote,
  loadAutomationGuides,
  loadDirectoryTools,
  loadLocalWorkspace,
  loadSupabaseWorkspace,
  persistAchievement,
  persistActivity,
  persistCompanionProfile,
  persistGameScore,
  persistGoal,
  persistMemo,
  persistOnboarding,
  persistPreferences,
  persistReminder,
  saveLocalWorkspace,
  uploadMemoImage,
} from './lib/dataService';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import {
  AchievementRecord,
  ActivityRecord,
  AutomationGuideItem,
  CompanionEventRecord,
  CompanionProfile,
  DashboardLayoutPreset,
  DashboardPreference,
  FocusSessionRecord,
  FounderProfileType,
  FounderToolItem,
  GameKey,
  GameScoreRecord,
  GraphRange,
  MemoImageRecord,
  MemoRecord,
  MoreSectionId,
  NotificationRule,
  OnboardingAnswers,
  PrimaryTab,
  PriorityLevel,
  RandomReminderSettings,
  ReminderRecord,
  ReminderTone,
  SpecializedSection,
  StorageMode,
  TimerPreset,
  UserGoal,
  VisualExperienceMode,
  WorkspaceData,
} from './types/founder';
import { extractFirstName, formatLocalDateKey } from './utils/founderLogic';
import { isRandomReminderWindowOpen, normalizeVisualMode } from './utils/ecosystemLogic';
import { buildPersonalizedReminderMessage } from './utils/insightsLogic';
import { createDefaultCompanion } from './utils/petLogic';
import { VERIFIED_ECOSYSTEM_GUIDES } from './constants/ecosystem';

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

export default function App() {
  const [booting, setBooting] = useState(true);
  const [storageMode, setStorageMode] = useState<StorageMode>('local');
  const [workspace, setWorkspace] = useState<WorkspaceData | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null);
  const [inAppReminderToast, setInAppReminderToast] = useState<ReminderRecord | null>(null);
  const firedRemindersRef = useRef<Set<string>>(new Set());

  const [activeTab, setActiveTab] = useState<PrimaryTab>('home');
  const [diveInitialUsername, setDiveInitialUsername] = useState<string | null>(() => {
    try {
      const param = new URLSearchParams(window.location.search).get('dive');
      return param ? param.trim() : null;
    } catch {
      return null;
    }
  });
  const [moreSection, setMoreSection] = useState<MoreSectionId>('hub');
  const [editingOnboarding, setEditingOnboarding] = useState(false);
  const [isSavingOnboarding, setIsSavingOnboarding] = useState(false);
  const [selectedDateKey, setSelectedDateKey] = useState(() => formatLocalDateKey(new Date()));
  const [activeModal, setActiveModal] = useState<ActiveModalType>(null);

  const [toolsCatalog, setToolsCatalog] = useState<FounderToolItem[]>(CURATED_FOUNDER_TOOLS);
  const [guidesCatalog, setGuidesCatalog] = useState<AutomationGuideItem[]>([
    ...VERIFIED_ECOSYSTEM_GUIDES,
    ...CURATED_AUTOMATION_GUIDES,
  ]);
  const [celebrateTrigger, setCelebrateTrigger] = useState(0);
  const [celebrationMessage, setCelebrationMessage] = useState<string | null>(null);
  const oauthCallbackHandledRef = useRef(false);
  const randomReminderCountRef = useRef<{ date: string; count: number }>({ date: '', count: 0 });

  function notifySuccess(msg: string) {
    setFeedbackError(null);
    setFeedbackSuccess(msg);
    window.setTimeout(() => {
      setFeedbackSuccess((curr) => (curr === msg ? null : curr));
    }, 2800);
  }

  function triggerCompanionCelebration(eventLabel: string, xpDelta: number, bubble: string) {
    setCelebrationMessage(bubble);
    setCelebrateTrigger((n) => n + 1);
    setWorkspace((prev) => {
      if (!prev) return prev;
      const currentCompanion =
        prev.preferences.companion ?? createDefaultCompanion(prev.preferences.petName);
      const evt: CompanionEventRecord = {
        id: makeId(),
        label: eventLabel,
        xpEarned: xpDelta,
        createdAt: new Date().toISOString(),
      };
      const nextCompanion: CompanionProfile = {
        ...currentCompanion,
        foodInventory: Math.max(0, (currentCompanion.foodInventory ?? 2) + 1),
        recentEvents: [evt, ...currentCompanion.recentEvents].slice(0, 12),
      };
      const nextPrefs = { ...prev.preferences, companion: nextCompanion };
      persistCompanionProfile(storageMode, prev.profile.id, nextCompanion, nextPrefs).catch(() => {
        // Non-blocking decorative XP log sync
      });
      return { ...prev, preferences: nextPrefs };
    });
  }

  // Sync visual experience mode to document root so all surfaces & modals cascade cleanly
  const activeVisualMode: VisualExperienceMode = normalizeVisualMode(
    workspace?.preferences.visualMode,
    workspace?.preferences.layoutStyle
  );
  useEffect(() => {
    document.documentElement.setAttribute('data-visual-mode', activeVisualMode);
  }, [activeVisualMode]);

  // Open DIVE automatically when a shared ?dive=<username> link is visited
  useEffect(() => {
    if (diveInitialUsername && workspace?.onboarding.completed) {
      setActiveTab('dive');
    }
  }, [diveInitialUsername, workspace?.onboarding.completed]);

  // Sync privacy analytics consent flag (off by default)
  useEffect(() => {
    setAnalyticsConsent(Boolean(workspace?.preferences.analyticsConsent));
  }, [workspace?.preferences.analyticsConsent]);

  // Persist preview workspace locally
  useEffect(() => {
    if (workspace && storageMode === 'local') {
      saveLocalWorkspace(workspace);
    }
  }, [workspace, storageMode]);

  // Load curated directory rows from FOUNDO when available
  useEffect(() => {
    let active = true;
    Promise.all([loadDirectoryTools(), loadAutomationGuides()]).then(([tools, guides]) => {
      if (!active) return;
      setToolsCatalog(tools);
      setGuidesCatalog(guides);
    });
    return () => {
      active = false;
    };
  }, []);

  // Reliable in-app reminder polling (checks every 30s while app is open, respects quiet hours & tone)
  useEffect(() => {
    if (!workspace || !workspace.onboarding.completed) return;
    const interval = window.setInterval(() => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const currentHHMM = `${hh}:${mm}`;
      if (
        isInsideQuietHours(
          currentHHMM,
          workspace.preferences.quietHoursStart,
          workspace.preferences.quietHoursEnd
        )
      ) {
        return;
      }

      const todayKey = formatLocalDateKey(now);
      const dayShort = now.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 3);
      const tone = workspace.preferences.reminderTone || 'playful';
      const tonePool = REMINDER_TONE_MESSAGES[tone];

      for (const rem of workspace.reminders) {
        if (!rem.enabled) continue;
        if (rem.timeOfDay !== currentHHMM) continue;
        if (rem.recurringDays.length > 0 && !rem.recurringDays.includes(dayShort)) continue;
        const firedKey = `${rem.id}-${todayKey}-${currentHHMM}`;
        if (firedRemindersRef.current.has(firedKey)) continue;
        firedRemindersRef.current.add(firedKey);

        const playfulLine = tonePool[Math.floor(Math.random() * tonePool.length)];
        const finalBody =
          rem.message ||
          `${playfulLine} ${buildPersonalizedReminderMessage(workspace.onboarding, workspace.goals)}`;

        setInAppReminderToast({ ...rem, message: finalBody });
        if (
          workspace.preferences.browserNotificationsEnabled &&
          typeof window !== 'undefined' &&
          'Notification' in window &&
          Notification.permission === 'granted'
        ) {
          new Notification(rem.title, {
            body: finalBody,
          });
        }
      }

      // Optional Randomized Reminders strictly within user's window, days, maxPerDay, and quiet hours
      const randCfg = workspace.preferences.randomReminderSettings;
      if (randCfg?.enabled) {
        if (randomReminderCountRef.current.date !== todayKey) {
          randomReminderCountRef.current = { date: todayKey, count: 0 };
        }
        const canSend = isRandomReminderWindowOpen({
          settings: randCfg,
          now,
          sentTodayCount: randomReminderCountRef.current.count,
          quietHoursStart: workspace.preferences.quietHoursStart,
          quietHoursEnd: workspace.preferences.quietHoursEnd,
        });
        if (canSend && Math.random() < 0.04) {
          randomReminderCountRef.current.count += 1;
          const stylePool = REMINDER_TONE_MESSAGES[randCfg.style] ?? REMINDER_TONE_MESSAGES.friendly;
          const text =
            randCfg.style === 'custom' && (randCfg.customMessage || workspace.preferences.customToneMessage)
              ? randCfg.customMessage || workspace.preferences.customToneMessage || stylePool[0]
              : stylePool[Math.floor(Math.random() * stylePool.length)];
          setInAppReminderToast({
            id: `rand-${Date.now()}`,
            title: 'Gentle Founder Check-in',
            message: text,
            timeOfDay: currentHHMM,
            cadence: 'once',
            recurringDays: [],
            enabled: true,
            source: 'manual',
            createdAt: now.toISOString(),
          });
        }
      }
    }, 30000);

    return () => window.clearInterval(interval);
  }, [workspace]);

  // Honor PWA shortcut query params once workspace is ready
  useEffect(() => {
    if (!workspace || !workspace.onboarding.completed) return;
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab');
    const sectionParam = params.get('section');
    const actionParam = params.get('action');

    if (tabParam === 'memo' || tabParam === 'home' || tabParam === 'more') {
      setActiveTab(tabParam);
    }
    if (sectionParam === 'companion' || sectionParam === 'tools' || sectionParam === 'guides' || sectionParam === 'reminders') {
      setActiveTab('more');
      setMoreSection(sectionParam);
    }
    if (actionParam === 'new-activity') {
      setActiveModal({ kind: 'activity', defaultDate: formatLocalDateKey(new Date()) });
    }
  }, [workspace?.profile.id, workspace?.onboarding.completed]);

  // Initial auth session hydration
  useEffect(() => {
    let mounted = true;
    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';

    async function hydrate() {
      // Explicit PKCE Google OAuth callback handling at /auth/callback
      const isCallbackPath = window.location.pathname === '/auth/callback';
      const searchParams = new URLSearchParams(window.location.search);
      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
      const callbackError =
        searchParams.get('error_description') ||
        searchParams.get('error') ||
        hashParams.get('error_description') ||
        hashParams.get('error');
      const authCode = searchParams.get('code');

      if ((isCallbackPath || authCode || callbackError) && !oauthCallbackHandledRef.current) {
        oauthCallbackHandledRef.current = true;
        if (callbackError) {
          window.history.replaceState({}, '', '/');
          if (mounted) {
            setAuthError(toFriendlyAuthError(new Error(callbackError), 'Google sign-in was cancelled or could not be completed.'));
            setBooting(false);
          }
          return;
        }
        if (authCode && isSupabaseConfigured && supabase) {
          try {
            const { data, error } = await supabase.auth.exchangeCodeForSession(authCode);
            window.history.replaceState({}, '', '/');
            if (error) {
              if (mounted) {
                setAuthError(toFriendlyAuthError(error, 'Unable to finish Google sign-in. Please try again.'));
                setBooting(false);
              }
              return;
            }
            if (data.session?.user) {
              const loaded = await loadSupabaseWorkspace(data.session.user);
              if (mounted) {
                clearLocalWorkspace();
                setAuthError(null);
                setStorageMode('supabase');
                setWorkspace(loaded);
                setBooting(false);
              }
              return;
            }
          } catch (err) {
            window.history.replaceState({}, '', '/');
            if (mounted) {
              setAuthError(toFriendlySaveError(err, 'Unable to finish Google sign-in. Please try again.'));
              setBooting(false);
            }
            return;
          }
        }
        if (isCallbackPath) {
          window.history.replaceState({}, '', '/');
        }
      }

      if (isSupabaseConfigured && supabase) {
        try {
          const {
            data: { session },
            error,
          } = await supabase.auth.getSession();
          if (error) {
            if (mounted) setAuthError(toFriendlyAuthError(error, 'Unable to restore your session. Please sign in again.'));
          } else if (session?.user) {
            const loaded = await loadSupabaseWorkspace(session.user);
            if (mounted) {
              setStorageMode('supabase');
              setWorkspace(loaded);
              setBooting(false);
            }
            return;
          }
        } catch (err) {
          if (mounted) {
            setAuthError(
              toFriendlySaveError(err, 'Unable to restore your session. Please try again.')
            );
          }
        }
      }

      const savedLocal = loadLocalWorkspace();
      if (savedLocal) {
        if (mounted) {
          setStorageMode('local');
          setWorkspace(savedLocal);
          setBooting(false);
        }
        return;
      }

      if (autostart && mounted) {
        const quickWorkspace = createEmptyWorkspace({
          id: makeId(),
          email: '',
          fullName: 'Maya Lin',
          firstName: 'Maya',
        });
        quickWorkspace.onboarding = {
          ...quickWorkspace.onboarding,
          completed: true,
          roleDescription: 'Aspiring Founder',
          primaryInterests: ['AI', 'Design'],
          currentlyBuilding: 'An independent study companion',
          biggestGoals: ['Ship first public version', 'Write 5 build memos', ''],
          biggestChallenge: 'Consistency',
          typicalDay: 'Morning-focused',
          dailyReminderTime: '09:00',
          trackingFocus: ['Projects', 'Habits', 'Learning'],
          dashboardPreference: 'Minimal',
          completedAt: new Date().toISOString(),
        };
        quickWorkspace.goals = [
          {
            id: makeId(),
            title: 'Ship first public version',
            category: 'Projects',
            status: 'active',
            priority: 'high',
            source: 'onboarding',
            createdAt: new Date().toISOString(),
          },
        ];
        quickWorkspace.reminders = [
          {
            id: makeId(),
            title: 'Daily focus check-in',
            message: 'Set one clear priority for today.',
            timeOfDay: '09:00',
            cadence: 'daily',
            recurringDays: [...WEEKDAYS],
            enabled: true,
            source: 'onboarding',
            createdAt: new Date().toISOString(),
          },
        ];
        setStorageMode('local');
        setWorkspace(quickWorkspace);
      }

      if (mounted) setBooting(false);
    }

    hydrate();

    let subscription: { unsubscribe: () => void } | null = null;
    if (isSupabaseConfigured && supabase) {
      const { data } = supabase.auth.onAuthStateChange(async (event, session) => {
        if (!mounted) return;
        if (event === 'SIGNED_OUT') {
          setWorkspace(null);
          setActiveTab('home');
          setMoreSection('hub');
          setEditingOnboarding(false);
          return;
        }
        if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') && session?.user) {
          try {
            const loaded = await loadSupabaseWorkspace(session.user);
            if (mounted) {
              clearLocalWorkspace();
              setAuthError(null);
              setStorageMode('supabase');
              setWorkspace(loaded);
            }
          } catch (err) {
            if (mounted) {
              setAuthError(toFriendlySaveError(err, 'Unable to load your workspace right now. Please try again.'));
            }
          }
        }
      });
      subscription = data.subscription;
    }

    return () => {
      mounted = false;
      subscription?.unsubscribe();
    };
  }, []);

  function handleEnterLocalPreview(nameInput: string) {
    const cleanName = nameInput.trim() || 'Builder';
    const ws = createEmptyWorkspace({
      id: makeId(),
      email: '',
      fullName: cleanName,
      firstName: extractFirstName(cleanName),
    });
    setStorageMode('local');
    setWorkspace(ws);
    setActiveTab('home');
    setMoreSection('hub');
    setEditingOnboarding(false);
  }

  function handleSaveOnboardingProgress(updated: OnboardingAnswers) {
    if (!workspace) return;
    setFeedbackError(null);
    setWorkspace((prev) =>
      prev
        ? {
            ...prev,
            onboarding: updated,
            preferences: {
              ...prev.preferences,
              layoutStyle: updated.dashboardPreference,
              dailyReminderTime: updated.dailyReminderTime,
            },
          }
        : prev
    );
    if (storageMode === 'supabase') {
      persistOnboarding(storageMode, workspace.profile.id, updated).catch((err) => {
        setFeedbackError(toFriendlySaveError(err, "We couldn't save your progress. Please try again."));
      });
    }
  }

  async function handleCompleteOnboarding(completed: OnboardingAnswers) {
    if (!workspace) return;
    setIsSavingOnboarding(true);
    setFeedbackError(null);

    try {
      const nowIso = new Date().toISOString();
      const nonEmptyGoals = completed.biggestGoals.map((g) => g.trim()).filter(Boolean);
      const existingTitles = new Set(workspace.goals.map((g) => g.title.toLowerCase()));
      const newGoals: UserGoal[] = nonEmptyGoals
        .filter((t) => !existingTitles.has(t.toLowerCase()))
        .map((title) => ({
          id: makeId(),
          title,
          category: completed.trackingFocus[0] ?? 'Projects',
          status: 'active',
          priority: 'high',
          source: 'onboarding',
          createdAt: nowIso,
        }));

      const nextGoals = [...newGoals, ...workspace.goals];

      const existingOnboardingReminder = workspace.reminders.find((r) => r.source === 'onboarding');
      const dailyReminder: ReminderRecord = existingOnboardingReminder
        ? { ...existingOnboardingReminder, timeOfDay: completed.dailyReminderTime, enabled: true }
        : {
            id: makeId(),
            title: 'Daily focus check-in',
            message: buildPersonalizedReminderMessage(completed, nextGoals),
            timeOfDay: completed.dailyReminderTime,
            cadence: 'daily',
            recurringDays: [...WEEKDAYS],
            enabled: true,
            source: 'onboarding',
            createdAt: nowIso,
          };

      const nextReminders = [
        dailyReminder,
        ...workspace.reminders.filter((r) => r.id !== dailyReminder.id),
      ];

      const nextPreferences = {
        ...workspace.preferences,
        layoutStyle: completed.dashboardPreference,
        dailyReminderTime: completed.dailyReminderTime,
      };

      if (storageMode === 'supabase') {
        await persistOnboarding(storageMode, workspace.profile.id, completed);
        await persistPreferences(storageMode, workspace.profile.id, nextPreferences);
        await Promise.all([
          ...newGoals.map((g) => persistGoal(storageMode, workspace.profile.id, g)),
          persistReminder(storageMode, workspace.profile.id, dailyReminder),
        ]);
      }

      setWorkspace((prev) =>
        prev
          ? {
              ...prev,
              onboarding: completed,
              preferences: nextPreferences,
              goals: nextGoals,
              reminders: nextReminders,
            }
          : prev
      );
      setEditingOnboarding(false);
      setActiveTab('home');
      notifySuccess('Your workspace is ready.');
      trackEvent('onboarding_completed', { dashboard_style: completed.dashboardPreference });
    } catch (err) {
      setFeedbackError(toFriendlySaveError(err, "We couldn't save your answers. Please try again."));
    } finally {
      setIsSavingOnboarding(false);
    }
  }

  async function handleSaveActivity(payload: {
    id?: string;
    title: string;
    category: string;
    activityDate: string;
    activityTime?: string;
    priority: PriorityLevel;
    isMilestone: boolean;
    durationMinutes?: number;
    goalId?: string;
    notes?: string;
    completedNow: boolean;
  }) {
    if (!workspace) return;
    const nowIso = new Date().toISOString();
    const existing = payload.id ? workspace.activities.find((a) => a.id === payload.id) : null;
    const record: ActivityRecord = {
      id: existing?.id ?? makeId(),
      title: payload.title,
      category: payload.category,
      activityDate: payload.activityDate,
      activityTime: payload.activityTime,
      priority: payload.priority,
      isMilestone: payload.isMilestone,
      durationMinutes: payload.durationMinutes,
      goalId: payload.goalId,
      notes: payload.notes,
      completed: payload.completedNow,
      completedAt: payload.completedNow ? existing?.completedAt ?? nowIso : undefined,
      createdAt: existing?.createdAt ?? nowIso,
    };

    await persistActivity(storageMode, workspace.profile.id, record);
    setSelectedDateKey(payload.activityDate);
    setWorkspace((prev) => {
      if (!prev) return prev;
      const nextList = existing
        ? prev.activities.map((a) => (a.id === record.id ? record : a))
        : [record, ...prev.activities];
      return { ...prev, activities: nextList };
    });
    notifySuccess(existing ? 'Activity updated.' : 'Activity added.');
    if (record.completed && !existing?.completed) {
      triggerCompanionCelebration(
        record.isMilestone ? `Milestone: ${record.title}` : `Completed: ${record.title}`,
        record.isMilestone ? 45 : 20,
        record.isMilestone ? 'Big milestone!' : 'Nice win!'
      );
      trackEvent('activity_completed', {
        category: record.category,
        has_goal: Boolean(record.goalId),
        is_milestone: Boolean(record.isMilestone),
      });
    }
  }

  async function handleToggleActivity(id: string) {
    if (!workspace) return;
    const target = workspace.activities.find((a) => a.id === id);
    if (!target) return;
    const updated: ActivityRecord = {
      ...target,
      completed: !target.completed,
      completedAt: !target.completed ? new Date().toISOString() : undefined,
    };
    setWorkspace((prev) =>
      prev
        ? { ...prev, activities: prev.activities.map((a) => (a.id === id ? updated : a)) }
        : prev
    );
    if (updated.completed) {
      triggerCompanionCelebration(
        updated.isMilestone ? `Milestone: ${updated.title}` : `Completed: ${updated.title}`,
        updated.isMilestone ? 45 : 20,
        'Small W. Big plans.'
      );
      trackEvent('activity_completed', {
        category: updated.category,
        has_goal: Boolean(updated.goalId),
        is_milestone: Boolean(updated.isMilestone),
      });
    }
    persistActivity(storageMode, workspace.profile.id, updated).catch((err) => {
      setFeedbackError(toFriendlySaveError(err, "We couldn't update this activity. Please try again."));
    });
  }

  function handleDeleteActivity(id: string) {
    if (!workspace) return;
    setWorkspace((prev) =>
      prev ? { ...prev, activities: prev.activities.filter((a) => a.id !== id) } : prev
    );
    deleteActivityRemote(storageMode, id).catch((err) => {
      setFeedbackError(toFriendlySaveError(err, "We couldn't delete this activity. Please try again."));
    });
    notifySuccess('Activity removed.');
  }

  async function handleSaveGoal(payload: {
    id?: string;
    title: string;
    description?: string;
    category: string;
    priority: PriorityLevel;
    targetDate?: string;
  }) {
    if (!workspace) return;
    const existing = payload.id ? workspace.goals.find((g) => g.id === payload.id) : null;
    const goal: UserGoal = {
      id: existing?.id ?? makeId(),
      title: payload.title,
      description: payload.description,
      category: payload.category,
      priority: payload.priority,
      status: existing?.status ?? 'active',
      targetDate: payload.targetDate,
      source: existing?.source ?? 'manual',
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };
    await persistGoal(storageMode, workspace.profile.id, goal);
    setWorkspace((prev) => {
      if (!prev) return prev;
      const list = existing
        ? prev.goals.map((g) => (g.id === goal.id ? goal : g))
        : [goal, ...prev.goals];
      return { ...prev, goals: list };
    });
    notifySuccess(existing ? 'Goal updated.' : 'Goal added.');
    if (!existing) {
      trackEvent('goal_created', { category: goal.category });
    }
  }

  function handleToggleGoal(id: string) {
    if (!workspace) return;
    const target = workspace.goals.find((g) => g.id === id);
    if (!target) return;
    const completing = target.status !== 'completed';
    const updated: UserGoal = { ...target, status: completing ? 'completed' : 'active' };
    const newAchievement: AchievementRecord | null = completing
      ? {
          id: makeId(),
          title: `Completed goal: ${target.title}`,
          description: target.category,
          achievedOn: formatLocalDateKey(new Date()),
          createdAt: new Date().toISOString(),
        }
      : null;

    setWorkspace((prev) =>
      prev
        ? {
            ...prev,
            goals: prev.goals.map((g) => (g.id === id ? updated : g)),
            achievements: newAchievement
              ? [newAchievement, ...prev.achievements]
              : prev.achievements,
          }
        : prev
    );
    persistGoal(storageMode, workspace.profile.id, updated).catch((err) => {
      setFeedbackError(toFriendlySaveError(err, "We couldn't update this goal. Please try again."));
    });
    if (newAchievement) {
      persistAchievement(storageMode, workspace.profile.id, newAchievement).catch((err) => {
        setFeedbackError(toFriendlySaveError(err, "We couldn't save this achievement. Please try again."));
      });
      triggerCompanionCelebration(`Goal met: ${target.title}`, 60, 'Goal crushed!');
      notifySuccess('Goal completed and added to achievements.');
    }
  }

  function handleDeleteGoal(id: string) {
    if (!workspace) return;
    setWorkspace((prev) =>
      prev ? { ...prev, goals: prev.goals.filter((g) => g.id !== id) } : prev
    );
    deleteGoalRemote(storageMode, id).catch((err) => {
      setFeedbackError(toFriendlySaveError(err, "We couldn't delete this goal. Please try again."));
    });
    notifySuccess('Goal removed.');
  }

  async function handleSaveAchievement(payload: {
    title: string;
    description?: string;
    achievedOn: string;
  }) {
    if (!workspace) return;
    const ach: AchievementRecord = {
      id: makeId(),
      title: payload.title,
      description: payload.description,
      achievedOn: payload.achievedOn,
      createdAt: new Date().toISOString(),
    };
    await persistAchievement(storageMode, workspace.profile.id, ach);
    setWorkspace((prev) =>
      prev ? { ...prev, achievements: [ach, ...prev.achievements] } : prev
    );
    triggerCompanionCelebration(`Achievement: ${ach.title}`, 35, 'So proud of you!');
    notifySuccess('Achievement recorded.');
  }

  async function handleSaveMemo(payload: {
    id?: string;
    title: string;
    body: string;
    memoDate: string;
    tags: string[];
    externalUrls: string[];
    isFavorite: boolean;
    pendingFiles: File[];
    existingImages: MemoImageRecord[];
  }) {
    if (!workspace) return;
    const memoId = payload.id ?? makeId();
    const existing = payload.id ? workspace.memos.find((m) => m.id === payload.id) : null;

    const baseMemo: MemoRecord = {
      id: memoId,
      title: payload.title,
      body: payload.body,
      memoDate: payload.memoDate,
      tags: payload.tags,
      externalUrls: payload.externalUrls,
      isFavorite: payload.isFavorite,
      images: payload.existingImages,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };

    await persistMemo(storageMode, workspace.profile.id, baseMemo);

    const uploadedImages: MemoImageRecord[] = [];
    for (const file of payload.pendingFiles) {
      const img = await uploadMemoImage(storageMode, workspace.profile.id, memoId, file);
      uploadedImages.push(img);
    }

    const finalMemo: MemoRecord = {
      ...baseMemo,
      images: [...payload.existingImages, ...uploadedImages],
    };

    setWorkspace((prev) => {
      if (!prev) return prev;
      const list = existing
        ? prev.memos.map((m) => (m.id === memoId ? finalMemo : m))
        : [finalMemo, ...prev.memos];
      return { ...prev, memos: list };
    });
    notifySuccess(existing ? 'Memo updated.' : 'Memo saved to your archive.');
    if (!existing) {
      triggerCompanionCelebration(`Saved memo: ${finalMemo.title || 'New entry'}`, 12, 'Memory saved!');
      trackEvent('memo_created');
    }
  }

  function handleToggleFavoriteMemo(memoId: string) {
    if (!workspace) return;
    const target = workspace.memos.find((m) => m.id === memoId);
    if (!target) return;
    const updated: MemoRecord = { ...target, isFavorite: !target.isFavorite };
    setWorkspace((prev) =>
      prev
        ? { ...prev, memos: prev.memos.map((m) => (m.id === memoId ? updated : m)) }
        : prev
    );
    persistMemo(storageMode, workspace.profile.id, updated).catch((err) => {
      setFeedbackError(toFriendlySaveError(err, "We couldn't update this memo. Please try again."));
    });
  }

  async function handleDeleteMemo(memo: MemoRecord) {
    if (!workspace) return;
    setWorkspace((prev) =>
      prev ? { ...prev, memos: prev.memos.filter((m) => m.id !== memo.id) } : prev
    );
    await deleteMemoRemote(storageMode, memo).catch((err) => {
      setFeedbackError(toFriendlySaveError(err, "We couldn't delete this memo. Please try again."));
    });
    notifySuccess('Memo deleted.');
  }

  async function handleSaveReminder(payload: {
    id?: string;
    title: string;
    message?: string;
    timeOfDay: string;
    cadence: 'daily' | 'weekdays' | 'once';
    recurringDays: string[];
  }) {
    if (!workspace) return;
    const existing = payload.id ? workspace.reminders.find((r) => r.id === payload.id) : null;
    const rem: ReminderRecord = {
      id: existing?.id ?? makeId(),
      title: payload.title,
      message: payload.message,
      timeOfDay: payload.timeOfDay,
      cadence: payload.cadence,
      recurringDays: payload.recurringDays,
      enabled: existing?.enabled ?? true,
      source: existing?.source ?? 'manual',
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };
    await persistReminder(storageMode, workspace.profile.id, rem);
    setWorkspace((prev) => {
      if (!prev) return prev;
      const list = existing
        ? prev.reminders.map((r) => (r.id === rem.id ? rem : r))
        : [...prev.reminders, rem];
      return { ...prev, reminders: list };
    });
    notifySuccess(existing ? 'Reminder updated.' : 'Reminder saved.');
    if (!existing) {
      trackEvent('reminder_created', { cadence: rem.cadence });
    }
  }

  function handleToggleReminder(id: string) {
    if (!workspace) return;
    const target = workspace.reminders.find((r) => r.id === id);
    if (!target) return;
    const updated: ReminderRecord = { ...target, enabled: !target.enabled };
    setWorkspace((prev) =>
      prev
        ? { ...prev, reminders: prev.reminders.map((r) => (r.id === id ? updated : r)) }
        : prev
    );
    persistReminder(storageMode, workspace.profile.id, updated).catch((err) => {
      setFeedbackError(toFriendlySaveError(err, "We couldn't update this reminder. Please try again."));
    });
  }

  function handleDeleteReminder(id: string) {
    if (!workspace) return;
    setWorkspace((prev) =>
      prev ? { ...prev, reminders: prev.reminders.filter((r) => r.id !== id) } : prev
    );
    deleteReminderRemote(storageMode, id).catch((err) => {
      setFeedbackError(toFriendlySaveError(err, "We couldn't delete this reminder. Please try again."));
    });
    notifySuccess('Reminder removed.');
  }

  function handleUpdatePrimeTime(hhmm: string) {
    if (!workspace) return;
    const nextPrefs = { ...workspace.preferences, dailyReminderTime: hhmm };
    setWorkspace((prev) => (prev ? { ...prev, preferences: nextPrefs } : prev));
    persistPreferences(storageMode, workspace.profile.id, nextPrefs).catch((err) => {
      setFeedbackError(toFriendlySaveError(err, "We couldn't save your reminder time. Please try again."));
    });
  }

  function handleUpdateReminderSettings(patch: {
    reminderTimezone?: string;
    quietHoursStart?: string;
    quietHoursEnd?: string;
    reminderTone?: ReminderTone;
  }) {
    if (!workspace) return;
    const nextPrefs = { ...workspace.preferences, ...patch };
    setWorkspace((prev) => (prev ? { ...prev, preferences: nextPrefs } : prev));
    persistPreferences(storageMode, workspace.profile.id, nextPrefs).catch((err) => {
      setFeedbackError(toFriendlySaveError(err, "We couldn't save your reminder settings. Please try again."));
    });
  }

  async function handleToggleBrowserNotifications() {
    if (!workspace) return;
    const enabling = !workspace.preferences.browserNotificationsEnabled;
    let enabled = enabling;
    if (enabling) {
      const result = await subscribeToWebPush(workspace.profile.id);
      enabled = result.ok;
      if (result.reason) {
        if (result.ok) notifySuccess(result.reason);
        else setFeedbackError(result.reason);
      }
    } else {
      await unsubscribeFromWebPush();
      notifySuccess('Device alerts turned off.');
    }
    const nextPrefs = { ...workspace.preferences, browserNotificationsEnabled: enabled };
    setWorkspace((prev) => (prev ? { ...prev, preferences: nextPrefs } : prev));
    persistPreferences(storageMode, workspace.profile.id, nextPrefs).catch((err) => {
      setFeedbackError(toFriendlySaveError(err, "We couldn't save your notification preference. Please try again."));
    });
  }

  async function handleSaveGameScore(payload: {
    gameKey: GameKey;
    score: number;
    durationSeconds: number;
  }) {
    if (!workspace) return;
    const record: GameScoreRecord = {
      id: makeId(),
      gameKey: payload.gameKey,
      score: payload.score,
      durationSeconds: payload.durationSeconds,
      playedAt: new Date().toISOString(),
    };
    setWorkspace((prev) =>
      prev ? { ...prev, gameScores: [record, ...prev.gameScores] } : prev
    );
    trackEvent('game_played', { game_key: payload.gameKey });
    await persistGameScore(storageMode, workspace.profile.id, record).catch((err) => {
      setFeedbackError(toFriendlySaveError(err, "We couldn't save your game score. Please try again."));
    });
  }

  function handleChangeRange(range: GraphRange) {
    if (!workspace) return;
    const nextPrefs = { ...workspace.preferences, activeGraphRange: range };
    setWorkspace((prev) => (prev ? { ...prev, preferences: nextPrefs } : prev));
    persistPreferences(storageMode, workspace.profile.id, nextPrefs).catch((err) => {
      setFeedbackError(toFriendlySaveError(err, "We couldn't save your graph preference. Please try again."));
    });
  }

  function handleChangeLayoutStyle(style: DashboardPreference) {
    if (!workspace) return;
    const nextPrefs = { ...workspace.preferences, layoutStyle: style };
    const nextOnboarding = { ...workspace.onboarding, dashboardPreference: style };
    setWorkspace((prev) =>
      prev ? { ...prev, preferences: nextPrefs, onboarding: nextOnboarding } : prev
    );
    persistPreferences(storageMode, workspace.profile.id, nextPrefs).catch((err) => {
      setFeedbackError(toFriendlySaveError(err, "We couldn't save your layout preference. Please try again."));
    });
    persistOnboarding(storageMode, workspace.profile.id, nextOnboarding).catch((err) => {
      setFeedbackError(toFriendlySaveError(err, "We couldn't save your layout preference. Please try again."));
    });
  }

  function handleToggleBenchmarking() {
    if (!workspace) return;
    const nextPrefs = {
      ...workspace.preferences,
      benchmarkingOptIn: !workspace.preferences.benchmarkingOptIn,
    };
    setWorkspace((prev) => (prev ? { ...prev, preferences: nextPrefs } : prev));
    persistPreferences(storageMode, workspace.profile.id, nextPrefs).catch((err) => {
      setFeedbackError(toFriendlySaveError(err, "We couldn't save your benchmarking preference. Please try again."));
    });
    notifySuccess(
      nextPrefs.benchmarkingOptIn
        ? 'Anonymous benchmarking opt-in saved.'
        : 'Anonymous benchmarking turned off.'
    );
  }

  function handleToggleAnalyticsConsent() {
    if (!workspace) return;
    const nextConsent = !workspace.preferences.analyticsConsent;
    const nextPrefs = { ...workspace.preferences, analyticsConsent: nextConsent };
    setWorkspace((prev) => (prev ? { ...prev, preferences: nextPrefs } : prev));
    setAnalyticsConsent(nextConsent);
    persistPreferences(storageMode, workspace.profile.id, nextPrefs).catch((err) => {
      setFeedbackError(toFriendlySaveError(err, "We couldn't save your privacy preference. Please try again."));
    });
    notifySuccess(
      nextConsent ? 'Anonymous usage insights enabled.' : 'Anonymous usage insights turned off.'
    );
  }

  function handleUpdateCompanion(nextCompanion: CompanionProfile) {
    if (!workspace) return;
    const nextPrefs = {
      ...workspace.preferences,
      petName: nextCompanion.name,
      companion: nextCompanion,
    };
    setWorkspace((prev) => (prev ? { ...prev, preferences: nextPrefs } : prev));
    persistCompanionProfile(storageMode, workspace.profile.id, nextCompanion, nextPrefs).catch(
      (err) => {
        setFeedbackError(
          toFriendlySaveError(err, "We couldn't save your companion changes. Please try again.")
        );
      }
    );
  }

  function handleRenamePet(name: string) {
    if (!workspace) return;
    const clean = name.trim().slice(0, 20) || 'Mochi';
    const currentCompanion =
      workspace.preferences.companion ?? createDefaultCompanion(workspace.preferences.petName);
    handleUpdateCompanion({ ...currentCompanion, name: clean });
    notifySuccess(`Companion renamed to ${clean}.`);
  }

  function handleCompanionInteract() {
    if (!workspace) return;
    const currentCompanion =
      workspace.preferences.companion ?? createDefaultCompanion(workspace.preferences.petName);
    const nextBonus = Math.min(100, (currentCompanion.interactionBonusXp || 0) + 2);
    if (nextBonus !== currentCompanion.interactionBonusXp) {
      handleUpdateCompanion({ ...currentCompanion, interactionBonusXp: nextBonus });
    }
  }

  function handleFeedCompanion() {
    if (!workspace) return;
    const currentCompanion =
      workspace.preferences.companion ?? createDefaultCompanion(workspace.preferences.petName);
    const pantry = Math.max(0, currentCompanion.foodInventory ?? 0);
    if (pantry <= 0) return;
    const nextCompanion: CompanionProfile = {
      ...currentCompanion,
      foodInventory: pantry - 1,
      totalMealsFed: (currentCompanion.totalMealsFed ?? 0) + 1,
      interactionBonusXp: Math.min(100, (currentCompanion.interactionBonusXp || 0) + 8),
      recentEvents: [
        {
          id: makeId(),
          label: `Fed ${currentCompanion.name} a snack`,
          xpEarned: 8,
          createdAt: new Date().toISOString(),
        },
        ...currentCompanion.recentEvents,
      ].slice(0, 12),
    };
    handleUpdateCompanion(nextCompanion);
    setCelebrationMessage('yum! happy crunch +8 XP');
    setCelebrateTrigger((n) => n + 1);
    notifySuccess(`${currentCompanion.name} loved the snack!`);
  }

  function patchPreferences(patch: Partial<WorkspaceData['preferences']>) {
    if (!workspace) return;
    const nextPrefs = { ...workspace.preferences, ...patch };
    setWorkspace((prev) => (prev ? { ...prev, preferences: nextPrefs } : prev));
    persistPreferences(storageMode, workspace.profile.id, nextPrefs).catch(() => {
      // Errors surfaced gently only when remote write fails
    });
  }

  function handleChangeVisualMode(mode: VisualExperienceMode) {
    patchPreferences({ visualMode: mode });
  }

  function handleChangeFounderProfile(profile: FounderProfileType, customLabel?: string) {
    patchPreferences({
      founderProfile: profile,
      ...(typeof customLabel === 'string' ? { customProfileLabel: customLabel } : {}),
    });
  }

  function handleSelectLayout(layoutId: string) {
    patchPreferences({ activeLayoutId: layoutId });
  }

  function handleSaveLayouts(layouts: DashboardLayoutPreset[], activeId: string) {
    patchPreferences({ savedLayouts: layouts, activeLayoutId: activeId });
  }

  function handleUpdateSpecializedSections(sections: SpecializedSection[]) {
    patchPreferences({ specializedSections: sections });
  }

  function handleSaveTimerPresets(presets: TimerPreset[]) {
    patchPreferences({ timerPresets: presets });
  }

  function handleRecordFocusSession(session: FocusSessionRecord) {
    if (!workspace) return;
    const nextSessions = [session, ...(workspace.preferences.focusSessions ?? [])].slice(0, 200);
    patchPreferences({ focusSessions: nextSessions });
    triggerCompanionCelebration(`Focus session: ${session.presetName}`, 15, 'Deep work done!');
  }

  function handleSaveNotificationRules(rules: NotificationRule[]) {
    patchPreferences({ notificationRules: rules });
  }

  function handleSaveRandomSettings(settings: RandomReminderSettings) {
    patchPreferences({ randomReminderSettings: settings });
  }

  function handleSaveTone(tone: ReminderTone, customMessage: string) {
    patchPreferences({ reminderTone: tone, customToneMessage: customMessage });
  }

  function handleToggleFavoriteTool(id: string) {
    if (!workspace) return;
    const cur = workspace.preferences.favoriteToolIds ?? [];
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    patchPreferences({ favoriteToolIds: next });
  }

  function handleToggleFavoriteGuide(id: string) {
    if (!workspace) return;
    const cur = workspace.preferences.favoriteGuideIds ?? [];
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    patchPreferences({ favoriteGuideIds: next });
  }

  async function handleSignOut() {
    if (storageMode === 'supabase' && supabase) {
      await supabase.auth.signOut();
    } else {
      clearLocalWorkspace();
    }
    setWorkspace(null);
    setActiveTab('home');
    setMoreSection('hub');
    setEditingOnboarding(false);
    setActiveModal(null);
  }

  if (booting) {
    return (
      <div className="min-h-screen bg-[#F6F2EA] flex flex-col items-center justify-center gap-3 text-[#57544D]">
        <Loader2 className="w-5 h-5 animate-spin text-[#E8835A]" aria-hidden="true" />
        <p className="text-sm font-medium">Loading FOUNDER ARC.</p>
      </div>
    );
  }

  if (!workspace) {
    return (
      <AuthLanding
        authError={authError}
        onClearError={() => setAuthError(null)}
        onEnterLocalPreview={handleEnterLocalPreview}
      />
    );
  }

  if (!workspace.onboarding.completed || editingOnboarding) {
    return (
      <OnboardingSurvey
        initialAnswers={workspace.onboarding}
        mode={editingOnboarding ? 'edit' : 'onboarding'}
        isSaving={isSavingOnboarding}
        saveError={feedbackError}
        onSaveProgress={handleSaveOnboardingProgress}
        onComplete={handleCompleteOnboarding}
        onCancelEdit={editingOnboarding ? () => setEditingOnboarding(false) : undefined}
      />
    );
  }

  const activeCompanion =
    workspace.preferences.companion ?? createDefaultCompanion(workspace.preferences.petName);

  return (
    <MotionConfig reducedMotion={activeCompanion.reducedMotion ? 'always' : 'user'}>
      <AppShell
        activeTab={activeTab}
        visualMode={activeVisualMode}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          if (tab === 'more') setMoreSection('hub');
        }}
        onQuickAddActivity={() =>
          setActiveModal({ kind: 'activity', defaultDate: selectedDateKey })
        }
      >
        {feedbackError && (
          <div
            role="alert"
            className="mb-5 rounded-2xl bg-[#FBF2F0] border border-[#E7C6BF] px-4 py-3 text-sm text-[#7A2E20]"
          >
            {feedbackError}
          </div>
        )}

        {feedbackSuccess && (
          <div
            role="status"
            className="mb-5 rounded-2xl bg-[#E4F0E6] border border-[#C3DAC8] px-4 py-3 text-sm text-[#1F4229]"
          >
            {feedbackSuccess}
          </div>
        )}

        {inAppReminderToast && (
          <div
            role="status"
            className="mb-5 rounded-2xl bg-[#E4EEF7] border border-[#B4CCE4] px-4 py-3.5 flex items-start justify-between gap-4 text-sm text-[#181715]"
          >
            <div className="space-y-0.5">
              <p className="font-semibold">{inAppReminderToast.title}</p>
              <p className="text-xs text-[#284D74]">
                {inAppReminderToast.message ||
                  buildPersonalizedReminderMessage(workspace.onboarding, workspace.goals)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setInAppReminderToast(null)}
              className="text-xs font-medium text-[#284D74] hover:underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeTab === 'more' ? `more-${moreSection}` : activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            {activeTab === 'home' && (
              <HomeDashboard
                workspace={workspace}
                selectedDateKey={selectedDateKey}
                onSelectDateKey={setSelectedDateKey}
                onChangeRange={handleChangeRange}
                onOpenAddActivity={() =>
                  setActiveModal({ kind: 'activity', defaultDate: selectedDateKey })
                }
                onEditActivity={(act) =>
                  setActiveModal({ kind: 'activity', defaultDate: act.activityDate, editItem: act })
                }
                onOpenAddGoal={() => setActiveModal({ kind: 'goal' })}
                onEditGoal={(goal) => setActiveModal({ kind: 'goal', editItem: goal })}
                onOpenWriteMemo={() => setActiveTab('memo')}
                onOpenAddAchievement={() => setActiveModal({ kind: 'achievement' })}
                onOpenAddReminder={() => setActiveModal({ kind: 'reminder' })}
                onEditReminder={(rem) => setActiveModal({ kind: 'reminder', editItem: rem })}
                onNavigateMoreSection={(section) => {
                  if (section === 'tools') trackEvent('tool_directory_visited');
                  setMoreSection(section);
                  setActiveTab('more');
                }}
                onToggleActivity={handleToggleActivity}
                onDeleteActivity={handleDeleteActivity}
                onToggleGoal={handleToggleGoal}
                onDeleteGoal={handleDeleteGoal}
                onToggleReminder={handleToggleReminder}
                onRenamePet={handleRenamePet}
                onUpdateSpecializedSections={handleUpdateSpecializedSections}
              />
            )}

            {activeTab === 'memo' && (
              <MemoView
                memos={workspace.memos}
                onSaveMemo={handleSaveMemo}
                onToggleFavorite={handleToggleFavoriteMemo}
                onDeleteMemo={handleDeleteMemo}
                onOpenAddAchievement={() => setActiveModal({ kind: 'achievement' })}
              />
            )}

            {activeTab === 'dive' && (
              <DiveView
                storageMode={storageMode}
                currentUserId={workspace.profile.id}
                onOpenMyProfile={() => setActiveTab('profile')}
                initialUsername={diveInitialUsername}
                onClearInitialUsername={() => {
                  setDiveInitialUsername(null);
                  try {
                    const url = new URL(window.location.href);
                    if (url.searchParams.has('dive')) {
                      url.searchParams.delete('dive');
                      window.history.replaceState({}, document.title, url.pathname + url.search);
                    }
                  } catch {
                    // Ignore history API issues
                  }
                }}
              />
            )}

            {activeTab === 'leaderboard' && (
              <LeaderboardView
                storageMode={storageMode}
                workspace={workspace}
                onOpenMyProfile={() => setActiveTab('profile')}
                onNotify={notifySuccess}
              />
            )}

            {activeTab === 'profile' && (
              <MyProfileView
                storageMode={storageMode}
                user={workspace.profile}
                achievements={workspace.achievements}
                onNotify={notifySuccess}
              />
            )}

            {activeTab === 'more' && (
              <MoreView
                workspace={workspace}
                activeSection={moreSection}
                tools={toolsCatalog}
                guides={guidesCatalog}
                onSelectSection={(section) => {
                  if (section === 'tools') trackEvent('tool_directory_visited');
                  setMoreSection(section);
                }}
                onEditOnboarding={() => setEditingOnboarding(true)}
                onChangeLayoutStyle={handleChangeLayoutStyle}
                onUpdatePrimeTime={handleUpdatePrimeTime}
                onUpdateReminderSettings={handleUpdateReminderSettings}
                onUpdateCompanion={handleUpdateCompanion}
                onFeedCompanion={handleFeedCompanion}
                onChangeVisualMode={handleChangeVisualMode}
                onChangeFounderProfile={handleChangeFounderProfile}
                onSelectLayout={handleSelectLayout}
                onSaveLayouts={handleSaveLayouts}
                onUpdateSpecializedSections={handleUpdateSpecializedSections}
                onSaveTimerPresets={handleSaveTimerPresets}
                onRecordFocusSession={handleRecordFocusSession}
                onSaveNotificationRules={handleSaveNotificationRules}
                onSaveRandomSettings={handleSaveRandomSettings}
                onSaveTone={handleSaveTone}
                onToggleFavoriteTool={handleToggleFavoriteTool}
                onToggleFavoriteGuide={handleToggleFavoriteGuide}
                onToggleBrowserNotifications={handleToggleBrowserNotifications}
                onToggleBenchmarking={handleToggleBenchmarking}
                onToggleAnalyticsConsent={handleToggleAnalyticsConsent}
                onOpenAddReminder={() => setActiveModal({ kind: 'reminder' })}
                onEditReminder={(rem) => setActiveModal({ kind: 'reminder', editItem: rem })}
                onToggleReminder={handleToggleReminder}
                onDeleteReminder={handleDeleteReminder}
                onSaveGameScore={handleSaveGameScore}
                onSignOut={handleSignOut}
              />
            )}
          </motion.div>
        </AnimatePresence>

        <QuickActionModals
          activeModal={activeModal}
          goals={workspace.goals}
          onboarding={workspace.onboarding}
          onClose={() => setActiveModal(null)}
          onSaveActivity={handleSaveActivity}
          onSaveGoal={handleSaveGoal}
          onSaveAchievement={handleSaveAchievement}
          onSaveReminder={handleSaveReminder}
        />
      </AppShell>

      <FloatingCompanion
        profile={activeCompanion}
        activities={workspace.activities}
        goals={workspace.goals}
        memos={workspace.memos}
        achievements={workspace.achievements}
        celebrateTrigger={celebrateTrigger}
        celebrationMessage={celebrationMessage}
        onInteract={handleCompanionInteract}
        onFeed={handleFeedCompanion}
        onTogglePause={() =>
          handleUpdateCompanion({ ...activeCompanion, paused: !activeCompanion.paused })
        }
        onOpenCollection={() => {
          setActiveTab('more');
          setMoreSection('companion');
        }}
        onHideFloating={() =>
          handleUpdateCompanion({ ...activeCompanion, floatingEnabled: false })
        }
      />
    </MotionConfig>
  );
}
