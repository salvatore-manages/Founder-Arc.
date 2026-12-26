import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Bell,
  BookOpen,
  CalendarDays,
  Check,
  Clock,
  Download,
  Gamepad2,
  History,
  Layers,
  LogOut,
  Moon,
  Palette,
  Scale,
  SlidersHorizontal,
  Sparkles,
  Timer,
  Trash2,
  Wrench,
} from 'lucide-react';
import { DEFAULT_LAYOUT_PRESETS, DEFAULT_TIMER_PRESETS } from '../constants/ecosystem';
import { DASHBOARD_PREFERENCE_OPTIONS, REMINDER_TONE_MESSAGES } from '../constants/founder';
import {
  AutomationGuideItem,
  CompanionProfile,
  DashboardLayoutPreset,
  DashboardPreference,
  FocusSessionRecord,
  FounderProfileType,
  FounderToolItem,
  GameKey,
  MoreSectionId,
  NotificationRule,
  RandomReminderSettings,
  ReminderRecord,
  ReminderTone,
  SpecializedSection,
  TimerPreset,
  VisualExperienceMode,
  WorkspaceData,
} from '../types/founder';
import { normalizeVisualMode } from '../utils/ecosystemLogic';
import { formatTime12Hour } from '../utils/founderLogic';
import { createDefaultCompanion } from '../utils/petLogic';
import { AnalyticsDashboard } from './AnalyticsDashboard';
import { CompanionCollectionView } from './CompanionCollectionView';
import { DashboardStudio } from './DashboardStudio';
import { AutomationGuidesView, FounderToolsDirectory } from './DirectoryViews';
import { FreeAlternativesView } from './FreeAlternativesView';
import { GamesView } from './GamesView';
import { NotificationStudio } from './NotificationStudio';
import { PWAInstallButton } from './PWAInstallBanner';
import { ReportsSection } from './ReportsSection';
import { TimerStudio } from './TimerStudio';

interface MoreViewProps {
  workspace: WorkspaceData;
  activeSection: MoreSectionId;
  tools: FounderToolItem[];
  guides: AutomationGuideItem[];
  onSelectSection: (section: MoreSectionId) => void;
  onEditOnboarding: () => void;
  onChangeLayoutStyle: (style: DashboardPreference) => void;
  onUpdatePrimeTime: (hhmm: string) => void;
  onUpdateReminderSettings: (patch: {
    reminderTimezone?: string;
    quietHoursStart?: string;
    quietHoursEnd?: string;
    reminderTone?: ReminderTone;
  }) => void;
  onUpdateCompanion: (next: CompanionProfile) => void;
  onFeedCompanion?: () => void;
  onChangeVisualMode: (mode: VisualExperienceMode) => void;
  onChangeFounderProfile: (profile: FounderProfileType, customLabel?: string) => void;
  onSelectLayout: (layoutId: string) => void;
  onSaveLayouts: (layouts: DashboardLayoutPreset[], activeId: string) => void;
  onUpdateSpecializedSections: (sections: SpecializedSection[]) => void;
  onSaveTimerPresets: (presets: TimerPreset[]) => void;
  onRecordFocusSession: (session: FocusSessionRecord) => void;
  onSaveNotificationRules: (rules: NotificationRule[]) => void;
  onSaveRandomSettings: (settings: RandomReminderSettings) => void;
  onSaveTone: (tone: ReminderTone, customMessage: string) => void;
  onToggleFavoriteTool: (id: string) => void;
  onToggleFavoriteGuide: (id: string) => void;
  onToggleBrowserNotifications: () => Promise<void>;
  onToggleBenchmarking: () => void;
  onToggleAnalyticsConsent: () => void;
  onOpenAddReminder: () => void;
  onEditReminder: (rem: ReminderRecord) => void;
  onToggleReminder: (id: string) => void;
  onDeleteReminder: (id: string) => void;
  onSaveGameScore: (payload: {
    gameKey: GameKey;
    score: number;
    durationSeconds: number;
  }) => Promise<void>;
  onSignOut: () => void;
}

const SECTION_CARDS: {
  id: MoreSectionId;
  title: string;
  description: string;
  icon: typeof History;
  tint: string;
}[] = [
  {
    id: 'studio',
    title: 'Dashboard Studio',
    description: '4 visual modes, 14 founder profiles, layouts & custom sections.',
    icon: Palette,
    tint: 'bg-[#ECE7F8]',
  },
  {
    id: 'timers',
    title: 'Timer Studio',
    description: 'Pomodoro, countdown, interval, stopwatch & focus history.',
    icon: Timer,
    tint: 'bg-[#E4EEF7]',
  },
  {
    id: 'notifications',
    title: 'Notification Studio',
    description: '10 reminder tones, custom rules, quiet hours & random nudges.',
    icon: Bell,
    tint: 'bg-[#FBF1CF]',
  },
  {
    id: 'alternatives',
    title: 'Free Alternatives',
    description: '13 categories of free & open-source software replacements.',
    icon: Layers,
    tint: 'bg-[#E4F0E6]',
  },
  {
    id: 'companion',
    title: 'Companion',
    description: 'Species, pantry feeding, animations, worlds & break mode.',
    icon: Sparkles,
    tint: 'bg-[#FBE8DA]',
  },
  {
    id: 'analytics',
    title: 'Analytics',
    description: 'Consistency, goals, personal bests, and trends.',
    icon: BarChart3,
    tint: 'bg-[#ECE7F8]',
  },
  {
    id: 'tools',
    title: 'Founder Tools',
    description: '24 curated resources across 12 builder categories.',
    icon: Wrench,
    tint: 'bg-[#E4F0E6]',
  },
  {
    id: 'guides',
    title: 'Automation Guides',
    description: 'Verified Zorcha, WhatsApp, Gemini UGC & AI video guides.',
    icon: BookOpen,
    tint: 'bg-[#E4EEF7]',
  },
  {
    id: 'reminders',
    title: 'Reminders',
    description: 'Daily prime time, quiet hours, timezone, and tone.',
    icon: Bell,
    tint: 'bg-[#FBF1CF]',
  },
  {
    id: 'games',
    title: 'Focus Arcade',
    description: '10 thinking, memory, typing & strategy brain breaks.',
    icon: Gamepad2,
    tint: 'bg-[#FBE8DA]',
  },
  {
    id: 'history',
    title: 'Activity History',
    description: 'Every recorded task, date, and completion status.',
    icon: History,
    tint: 'bg-[#EFECE4]',
  },
  {
    id: 'weekly',
    title: 'Weekly Recap',
    description: 'Progress, categories, and week-over-week view.',
    icon: CalendarDays,
    tint: 'bg-[#E4F0E6]',
  },
  {
    id: 'monthly',
    title: 'Monthly Report',
    description: 'Activity, milestones, and goal momentum.',
    icon: BarChart3,
    tint: 'bg-[#ECE7F8]',
  },
  {
    id: 'yearly',
    title: 'Yearly Recap',
    description: 'Full-year summary from your saved records.',
    icon: BarChart3,
    tint: 'bg-[#FBF1CF]',
  },
  {
    id: 'comparison',
    title: 'Personal Comparison',
    description: 'Compare your own day, week, month, and year.',
    icon: Scale,
    tint: 'bg-[#E4EEF7]',
  },
  {
    id: 'settings',
    title: 'Profile & Preferences',
    description: 'Survey answers, privacy, install app, and export.',
    icon: SlidersHorizontal,
    tint: 'bg-[#EFECE4]',
  },
];

const COMMON_TIMEZONES = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Berlin',
  'Europe/Paris',
  'Asia/Kolkata',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
];

const TONE_OPTIONS: { id: ReminderTone; label: string; note: string }[] = [
  { id: 'playful', label: 'Playful', note: 'Warm Gen-Z founder nudges' },
  { id: 'gentle', label: 'Gentle', note: 'Calm, low-pressure check-ins' },
  { id: 'direct', label: 'Direct', note: 'Crisp and straight to the point' },
];

export function MoreView({
  workspace,
  activeSection,
  tools,
  guides,
  onSelectSection,
  onEditOnboarding,
  onChangeLayoutStyle,
  onUpdatePrimeTime,
  onUpdateReminderSettings,
  onUpdateCompanion,
  onFeedCompanion,
  onChangeVisualMode,
  onChangeFounderProfile,
  onSelectLayout,
  onSaveLayouts,
  onUpdateSpecializedSections,
  onSaveTimerPresets,
  onRecordFocusSession,
  onSaveNotificationRules,
  onSaveRandomSettings,
  onSaveTone,
  onToggleFavoriteTool,
  onToggleFavoriteGuide,
  onToggleBrowserNotifications,
  onToggleBenchmarking,
  onToggleAnalyticsConsent,
  onOpenAddReminder,
  onEditReminder,
  onToggleReminder,
  onDeleteReminder,
  onSaveGameScore,
  onSignOut,
}: MoreViewProps) {
  const [exportMessage, setExportMessage] = useState<string | null>(null);
  const { profile, onboarding, preferences, reminders, gameScores } = workspace;

  const detectedTz = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    } catch {
      return 'UTC';
    }
  }, []);

  const timezoneOptions = useMemo(() => {
    const set = new Set([detectedTz, ...COMMON_TIMEZONES]);
    return Array.from(set);
  }, [detectedTz]);

  const activeTimezone = preferences.reminderTimezone || detectedTz;
  const activeTone: ReminderTone = preferences.reminderTone || 'playful';
  const companionProfile = useMemo(
    () => preferences.companion ?? createDefaultCompanion(preferences.petName),
    [preferences.companion, preferences.petName]
  );

  function handleExportJson() {
    try {
      const payload = JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          profile: {
            fullName: profile.fullName,
            role: onboarding.roleDescription,
          },
          goals: workspace.goals,
          activities: workspace.activities,
          memos: workspace.memos.map((m) => ({
            id: m.id,
            title: m.title,
            body: m.body,
            memoDate: m.memoDate,
            tags: m.tags,
            externalUrls: m.externalUrls,
            isFavorite: m.isFavorite,
          })),
          achievements: workspace.achievements,
          reminders: workspace.reminders,
        },
        null,
        2
      );
      const blob = new Blob([payload], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `founder-arc-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setExportMessage('Your archive copy has been downloaded.');
    } catch {
      setExportMessage('Unable to export right now.');
    }
  }

  const currentMeta = SECTION_CARDS.find((c) => c.id === activeSection);
  const notificationSupported = typeof window !== 'undefined' && 'Notification' in window;

  if (activeSection !== 'hub') {
    return (
      <div className="space-y-6">
        <header className="space-y-2 pb-4 border-b border-[#181715]/12">
          <button
            type="button"
            onClick={() => onSelectSection('hub')}
            className="min-h-[36px] px-2 -ml-2 rounded-lg text-sm font-medium text-[#5D5A52] hover:text-[#181715] hover:bg-[#EFECE4] inline-flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to More</span>
          </button>
          <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-[#181715]">
            {currentMeta?.title}
          </h1>
          <p className="text-sm text-[#4B4842]">{currentMeta?.description}</p>
        </header>

        {activeSection === 'studio' && (
          <DashboardStudio
            visualMode={normalizeVisualMode(preferences.visualMode, preferences.layoutStyle)}
            founderProfile={preferences.founderProfile ?? 'Generalist Founder'}
            customProfileLabel={preferences.customProfileLabel ?? ''}
            savedLayouts={preferences.savedLayouts ?? DEFAULT_LAYOUT_PRESETS}
            activeLayoutId={preferences.activeLayoutId ?? DEFAULT_LAYOUT_PRESETS[0].id}
            specializedSections={preferences.specializedSections ?? []}
            onChangeVisualMode={onChangeVisualMode}
            onChangeFounderProfile={onChangeFounderProfile}
            onSelectLayout={onSelectLayout}
            onSaveLayouts={onSaveLayouts}
            onUpdateSpecializedSections={onUpdateSpecializedSections}
          />
        )}

        {activeSection === 'timers' && (
          <TimerStudio
            presets={preferences.timerPresets ?? DEFAULT_TIMER_PRESETS}
            sessions={preferences.focusSessions ?? []}
            goals={workspace.goals}
            onSavePresets={onSaveTimerPresets}
            onRecordSession={onRecordFocusSession}
          />
        )}

        {activeSection === 'notifications' && (
          <NotificationStudio
            rules={preferences.notificationRules ?? []}
            randomSettings={
              preferences.randomReminderSettings ?? {
                enabled: false,
                eligibleDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
                startTime: '09:30',
                endTime: '18:30',
                maxPerDay: 2,
                style: 'friendly',
              }
            }
            reminderTone={activeTone}
            customToneMessage={preferences.customToneMessage ?? ''}
            quietHoursStart={preferences.quietHoursStart || '22:00'}
            quietHoursEnd={preferences.quietHoursEnd || '07:00'}
            timezone={activeTimezone}
            petRemindersEnabled={Boolean(companionProfile.petRemindersEnabled)}
            browserNotificationsEnabled={preferences.browserNotificationsEnabled}
            goals={workspace.goals}
            onSaveRules={onSaveNotificationRules}
            onSaveRandomSettings={onSaveRandomSettings}
            onSaveTone={onSaveTone}
            onSaveQuietHours={(start, end, tz) =>
              onUpdateReminderSettings({
                quietHoursStart: start,
                quietHoursEnd: end,
                reminderTimezone: tz,
              })
            }
            onTogglePetReminders={(enabled) =>
              onUpdateCompanion({ ...companionProfile, petRemindersEnabled: enabled })
            }
            onToggleBrowserPush={() => {
              onToggleBrowserNotifications();
            }}
          />
        )}

        {activeSection === 'alternatives' && (
          <FreeAlternativesView
            favoriteIds={preferences.favoriteToolIds ?? []}
            onToggleFavorite={onToggleFavoriteTool}
          />
        )}

        {activeSection === 'companion' && (
          <CompanionCollectionView
            profile={companionProfile}
            activities={workspace.activities}
            goals={workspace.goals}
            memos={workspace.memos}
            achievements={workspace.achievements}
            onUpdateProfile={onUpdateCompanion}
            onFeed={onFeedCompanion}
          />
        )}

        {activeSection === 'analytics' && <AnalyticsDashboard workspace={workspace} />}

        {(activeSection === 'history' ||
          activeSection === 'weekly' ||
          activeSection === 'monthly' ||
          activeSection === 'yearly' ||
          activeSection === 'comparison') && (
          <ReportsSection
            section={activeSection}
            workspace={workspace}
            onToggleBenchmarking={onToggleBenchmarking}
          />
        )}

        {activeSection === 'games' && (
          <GamesView scores={gameScores} onSaveScore={onSaveGameScore} />
        )}

        {activeSection === 'tools' && (
          <FounderToolsDirectory
            tools={tools}
            favoriteIds={preferences.favoriteToolIds ?? []}
            onToggleFavorite={onToggleFavoriteTool}
          />
        )}

        {activeSection === 'guides' && (
          <AutomationGuidesView
            guides={guides}
            favoriteIds={preferences.favoriteGuideIds ?? []}
            onToggleFavorite={onToggleFavoriteGuide}
          />
        )}

        {activeSection === 'reminders' && (
          <div className="space-y-6 max-w-2xl">
            <section className="bg-[#FBF8F1] rounded-[28px] border border-[#181715]/10 p-6 space-y-6">
              <div className="space-y-1">
                <h2 className="font-display text-lg font-bold text-[#181715]">
                  Daily prime time & alerts
                </h2>
                <p className="text-xs text-[#66625A]">
                  Pick your daily check-in window, quiet hours, timezone, and reminder voice.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#181715]/14 bg-white">
                  <Clock className="w-4 h-4 text-[#4B3E7F]" aria-hidden="true" />
                  <label htmlFor="prime-time-input" className="sr-only">
                    Preferred daily prime time
                  </label>
                  <input
                    id="prime-time-input"
                    type="time"
                    value={preferences.dailyReminderTime}
                    onChange={(e) => onUpdatePrimeTime(e.target.value)}
                    className="bg-transparent font-mono text-sm font-medium text-[#181715] focus:outline-none tabular-nums"
                  />
                </div>

                <button
                  type="button"
                  onClick={onToggleBrowserNotifications}
                  className={`min-h-[42px] px-4 rounded-xl border text-xs font-semibold transition-colors ${
                    preferences.browserNotificationsEnabled
                      ? 'bg-[#E4F0E6] border-[#9EC0A7] text-[#1F4229]'
                      : 'bg-white border-[#181715]/16 text-[#181715] hover:bg-[#EFECE4]'
                  }`}
                >
                  {!notificationSupported
                    ? 'In-app reminders active'
                    : preferences.browserNotificationsEnabled
                      ? 'Device alerts enabled'
                      : 'Enable device alerts'}
                </button>
              </div>

              {/* Timezone & Quiet Hours */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#181715]/10">
                <div className="space-y-1">
                  <label
                    htmlFor="reminder-timezone"
                    className="text-xs font-medium text-[#57544D]"
                  >
                    Timezone
                  </label>
                  <select
                    id="reminder-timezone"
                    value={activeTimezone}
                    onChange={(e) => onUpdateReminderSettings({ reminderTimezone: e.target.value })}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-[#181715]/14 bg-white text-xs text-[#181715]"
                  >
                    {timezoneOptions.map((tz) => (
                      <option key={tz} value={tz}>
                        {tz}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="quiet-hours-start"
                    className="text-xs font-medium text-[#57544D] flex items-center gap-1"
                  >
                    <Moon className="w-3 h-3" aria-hidden="true" />
                    <span>Quiet from</span>
                  </label>
                  <input
                    id="quiet-hours-start"
                    type="time"
                    value={preferences.quietHoursStart || '22:00'}
                    onChange={(e) => onUpdateReminderSettings({ quietHoursStart: e.target.value })}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-[#181715]/14 bg-white font-mono text-xs text-[#181715]"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="quiet-hours-end"
                    className="text-xs font-medium text-[#57544D]"
                  >
                    Quiet until
                  </label>
                  <input
                    id="quiet-hours-end"
                    type="time"
                    value={preferences.quietHoursEnd || '07:00'}
                    onChange={(e) => onUpdateReminderSettings({ quietHoursEnd: e.target.value })}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-[#181715]/14 bg-white font-mono text-xs text-[#181715]"
                  />
                </div>
              </div>

              {/* Reminder Tone Selector */}
              <div className="space-y-3 pt-2 border-t border-[#181715]/10">
                <p className="text-xs font-medium text-[#57544D]">Reminder voice</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {TONE_OPTIONS.map((opt) => {
                    const selected = activeTone === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => onUpdateReminderSettings({ reminderTone: opt.id })}
                        className={`p-3 rounded-2xl border text-left transition-colors space-y-0.5 ${
                          selected
                            ? 'bg-[#FBF1CF] border-[#181715]/25 text-[#181715]'
                            : 'bg-white border-[#181715]/12 text-[#57544D] hover:border-[#181715]/24'
                        }`}
                      >
                        <p className="text-sm font-semibold text-[#181715]">{opt.label}</p>
                        <p className="text-[11px] text-[#5D5A52]">{opt.note}</p>
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs italic text-[#57544D] bg-white/70 rounded-xl px-3.5 py-2.5 border border-[#181715]/8">
                  Preview: “{REMINDER_TONE_MESSAGES[activeTone][0]}”
                </p>
              </div>
            </section>

            <section className="bg-[#FBF8F1] rounded-[28px] border border-[#181715]/10 p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-[#181715]">
                  Scheduled reminders
                </h2>
                <button
                  type="button"
                  onClick={onOpenAddReminder}
                  className="min-h-[38px] px-3.5 rounded-xl bg-[#181715] text-[#FBF8F1] text-xs font-medium"
                >
                  + Add reminder
                </button>
              </div>

              {reminders.length === 0 ? (
                <p className="text-sm text-[#66625A]">No reminders scheduled yet.</p>
              ) : (
                <ul className="divide-y divide-[#181715]/10">
                  {reminders.map((rem) => (
                    <li key={rem.id} className="py-3.5 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onEditReminder(rem)}
                        className="min-w-0 flex-1 text-left space-y-0.5"
                      >
                        <p className="text-sm font-medium text-[#181715] truncate">{rem.title}</p>
                        <p className="text-xs text-[#66625A] tabular-nums">
                          {formatTime12Hour(rem.timeOfDay)} ·{' '}
                          {rem.recurringDays.length > 0 && rem.recurringDays.length < 7
                            ? rem.recurringDays.join(', ')
                            : rem.cadence}
                        </p>
                        {rem.message && (
                          <p className="text-xs text-[#57544D] line-clamp-1 pt-0.5">
                            {rem.message}
                          </p>
                        )}
                      </button>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={rem.enabled}
                          aria-label={`Toggle reminder '${rem.title}'`}
                          onClick={() => onToggleReminder(rem.id)}
                          className={`w-11 h-6 rounded-full p-0.5 transition-colors ${
                            rem.enabled ? 'bg-[#284D74]' : 'bg-[#C9C4BA]'
                          }`}
                        >
                          <span
                            className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                              rem.enabled ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteReminder(rem.id)}
                          aria-label={`Delete reminder '${rem.title}'`}
                          className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#78746B] hover:text-[#963626] hover:bg-[#FBF2F0]"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}

        {activeSection === 'settings' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section className="lg:col-span-6 bg-[#FBF8F1] rounded-[28px] border border-[#181715]/10 p-6 space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <h2 className="font-display text-xl font-bold text-[#181715] truncate">
                    {profile.fullName || profile.firstName}
                  </h2>
                  <p className="text-xs text-[#66625A] truncate">
                    {onboarding.roleDescription || 'Builder'}
                    {profile.email ? ` · ${profile.email}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="min-h-[40px] px-3.5 rounded-xl border border-[#181715]/14 bg-white hover:bg-[#EFECE4] text-sm font-medium text-[#3F3D37] flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              </div>

              <div className="pt-4 border-t border-[#181715]/10 space-y-3 text-sm text-[#3F3D37]">
                <div>
                  <p className="text-xs text-[#66625A]">Currently building or learning</p>
                  <p className="mt-0.5">{onboarding.currentlyBuilding || 'Not set yet'}</p>
                </div>
                <div>
                  <p className="text-xs text-[#66625A]">Primary interests</p>
                  <p className="mt-0.5">
                    {onboarding.primaryInterests.length > 0
                      ? onboarding.primaryInterests.join(' · ')
                      : 'None selected'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#66625A]">Tracking focus</p>
                  <p className="mt-0.5">
                    {onboarding.trackingFocus.length > 0
                      ? onboarding.trackingFocus.join(' · ')
                      : 'None selected'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={onEditOnboarding}
                  className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#ECE7F8] hover:bg-[#DFD7F4] text-[#4B3E7F] text-sm font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                  <span>Edit onboarding</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="min-h-[44px] px-4 rounded-xl border border-[#181715]/14 bg-white hover:bg-[#EFECE4] text-sm font-medium text-[#181715] flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Export copy</span>
                </button>
              </div>
              {exportMessage && (
                <p role="status" className="text-xs text-[#1F4229]">
                  {exportMessage}
                </p>
              )}

              <div className="pt-3 border-t border-[#181715]/10 space-y-2">
                <p className="text-xs font-medium text-[#57544D]">App install</p>
                <PWAInstallButton />
              </div>
            </section>

            <section className="lg:col-span-6 bg-[#FBF8F1] rounded-[28px] border border-[#181715]/10 p-6 space-y-4">
              <div className="space-y-1">
                <h2 className="font-display text-lg font-bold text-[#181715]">Dashboard style</h2>
                <p className="text-xs text-[#66625A]">
                  Choose how your Home view organizes cards and metrics.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {DASHBOARD_PREFERENCE_OPTIONS.map((opt) => {
                  const selected = preferences.layoutStyle === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onChangeLayoutStyle(opt.value)}
                      aria-pressed={selected}
                      className={`min-h-[80px] p-3.5 rounded-2xl border text-left transition-colors flex flex-col justify-between gap-1.5 ${
                        selected
                          ? 'bg-[#E4EEF7] border-[#8FAFD0] text-[#181715]'
                          : 'bg-white border-[#181715]/10 text-[#3F3D37] hover:border-[#181715]/24'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#181715]">{opt.value}</span>
                        {selected && (
                          <Check className="w-4 h-4 text-[#284D74] shrink-0" aria-hidden="true" />
                        )}
                      </div>
                      <span className="text-xs text-[#57544D] leading-snug">{opt.accentNote}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="lg:col-span-12 bg-[#FBF8F1] rounded-[28px] border border-[#181715]/10 p-6 space-y-5">
              <div className="space-y-1">
                <h2 className="font-display text-lg font-bold text-[#181715]">Privacy choices</h2>
                <p className="text-xs text-[#66625A]">
                  Both options are off by default. Your memos, goals, activities, and personal notes
                  always stay private.
                </p>
              </div>
              <div className="divide-y divide-[#181715]/10">
                <div className="py-4 flex items-start justify-between gap-4">
                  <div className="space-y-0.5 max-w-xl">
                    <p className="text-sm font-medium text-[#181715]">
                      Anonymous community benchmarks
                    </p>
                    <p className="text-xs text-[#66625A] leading-relaxed">
                      Opt in to aggregated, anonymous comparison when enough builders participate.
                      No public rankings or private entries are ever shared.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={preferences.benchmarkingOptIn}
                    aria-label="Toggle anonymous community benchmarks"
                    onClick={onToggleBenchmarking}
                    className={`w-12 h-7 rounded-full p-0.5 transition-colors shrink-0 ${
                      preferences.benchmarkingOptIn ? 'bg-[#284D74]' : 'bg-[#C9C4BA]'
                    }`}
                  >
                    <span
                      className={`block w-6 h-6 rounded-full bg-white shadow-sm transition-transform ${
                        preferences.benchmarkingOptIn ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <div className="py-4 flex items-start justify-between gap-4">
                  <div className="space-y-0.5 max-w-xl">
                    <p className="text-sm font-medium text-[#181715]">
                      Help improve FOUNDER ARC.
                    </p>
                    <p className="text-xs text-[#66625A] leading-relaxed">
                      Share anonymous usage counts (like finishing onboarding or completing a task).
                      Never includes your text, titles, links, photos, or email.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={preferences.analyticsConsent}
                    aria-label="Toggle anonymous product improvement insights"
                    onClick={onToggleAnalyticsConsent}
                    className={`w-12 h-7 rounded-full p-0.5 transition-colors shrink-0 ${
                      preferences.analyticsConsent ? 'bg-[#2B5939]' : 'bg-[#C9C4BA]'
                    }`}
                  >
                    <span
                      className={`block w-6 h-6 rounded-full bg-white shadow-sm transition-transform ${
                        preferences.analyticsConsent ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#181715]/12">
        <div className="space-y-1">
          <p className="font-mono text-xs uppercase tracking-[0.1em] text-[#6D6960]">
            Toolkit & archive
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#181715]">
            More
          </h1>
          <p className="text-sm text-[#4B4842]">
            Your companion studio, curated tools, guides, reminders, reports, and settings.
          </p>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="min-h-[40px] px-3.5 rounded-xl border border-[#181715]/14 bg-[#FBF8F1] hover:bg-white text-sm font-medium text-[#3F3D37] flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span>Sign out</span>
        </button>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {SECTION_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onSelectSection(card.id)}
              className="group bg-[#FBF8F1] rounded-[26px] border border-[#181715]/10 hover:border-[#181715]/26 p-5 sm:p-6 text-left transition-all flex flex-col gap-3.5 hover:-translate-y-0.5"
            >
              <div
                className={`w-11 h-11 rounded-2xl ${card.tint} flex items-center justify-center text-[#181715] border border-[#181715]/8`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h2 className="font-display text-base font-bold text-[#181715] group-hover:text-[#4B3E7F] transition-colors">
                  {card.title}
                </h2>
                <p className="text-xs text-[#5D5A52] leading-relaxed">{card.description}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
