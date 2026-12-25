import { useState } from 'react';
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
  LogOut,
  Scale,
  SlidersHorizontal,
  Trash2,
  Wrench,
} from 'lucide-react';
import { DASHBOARD_PREFERENCE_OPTIONS } from '../constants/founder';
import {
  AutomationGuideItem,
  DashboardPreference,
  FounderToolItem,
  GameKey,
  MoreSectionId,
  ReminderRecord,
  WorkspaceData,
} from '../types/founder';
import { formatTime12Hour } from '../utils/founderLogic';
import { AnalyticsDashboard } from './AnalyticsDashboard';
import { AutomationGuidesView, FounderToolsDirectory } from './DirectoryViews';
import { GamesView } from './GamesView';
import { ReportsSection } from './ReportsSection';

interface MoreViewProps {
  workspace: WorkspaceData;
  activeSection: MoreSectionId;
  tools: FounderToolItem[];
  guides: AutomationGuideItem[];
  onSelectSection: (section: MoreSectionId) => void;
  onEditOnboarding: () => void;
  onChangeLayoutStyle: (style: DashboardPreference) => void;
  onUpdatePrimeTime: (hhmm: string) => void;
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
}[] = [
  { id: 'analytics', title: 'Analytics', description: 'Consistency, goals, personal bests, and trends.', icon: BarChart3 },
  { id: 'history', title: 'Activity History', description: 'Every recorded task, date, and status.', icon: History },
  { id: 'weekly', title: 'Weekly Recap', description: 'Progress, categories, and week-over-week view.', icon: CalendarDays },
  { id: 'monthly', title: 'Monthly Report', description: 'Activity, milestones, and goal progress.', icon: BarChart3 },
  { id: 'yearly', title: 'Yearly Recap', description: 'Full-year summary from saved records.', icon: BarChart3 },
  { id: 'comparison', title: 'Personal Comparison', description: 'Day, week, month, and year views.', icon: Scale },
  { id: 'games', title: 'Games', description: 'Memory Match and Pattern Recognition.', icon: Gamepad2 },
  { id: 'tools', title: 'Founder Tools', description: 'Curated resources across 12 categories.', icon: Wrench },
  { id: 'guides', title: 'Automation Guides', description: 'Step-by-step workflows for builders.', icon: BookOpen },
  { id: 'reminders', title: 'Reminders', description: 'Daily prime time and schedules.', icon: Bell },
  { id: 'settings', title: 'Profile & Preferences', description: 'Survey answers, privacy, layout, export.', icon: SlidersHorizontal },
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
      <div className="space-y-6 animate-fade-slide">
        <header className="space-y-2">
          <button
            type="button"
            onClick={() => onSelectSection('hub')}
            className="min-h-[38px] px-2 -ml-2 rounded-lg text-sm font-medium text-[#575652] hover:text-[#1A1A1A] hover:bg-[#EFECE4] inline-flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to More</span>
          </button>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#1A1A1A]">
            {currentMeta?.title}
          </h1>
          <p className="text-sm text-[#575652]">{currentMeta?.description}</p>
        </header>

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

        {activeSection === 'tools' && <FounderToolsDirectory tools={tools} />}

        {activeSection === 'guides' && <AutomationGuidesView guides={guides} />}

        {activeSection === 'reminders' && (
          <div className="space-y-5 max-w-2xl">
            <section className="bg-white rounded-3xl border border-[#E6E2D9] p-6 space-y-5">
              <div className="space-y-1">
                <h2 className="font-display text-lg font-semibold text-[#1A1A1A]">
                  Daily prime time
                </h2>
                <p className="text-xs text-[#6E6D68]">
                  Choose the calm window each day when you like to plan or reflect.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#DDD8CE] bg-[#FAF8F4]">
                  <Clock className="w-4 h-4 text-[#4F4186]" aria-hidden="true" />
                  <label htmlFor="prime-time-input" className="sr-only">
                    Preferred daily prime time
                  </label>
                  <input
                    id="prime-time-input"
                    type="time"
                    value={preferences.dailyReminderTime}
                    onChange={(e) => onUpdatePrimeTime(e.target.value)}
                    className="bg-transparent font-mono text-sm font-medium text-[#1A1A1A] focus:outline-none tabular-nums"
                  />
                </div>

                <button
                  type="button"
                  onClick={onToggleBrowserNotifications}
                  className={`min-h-[42px] px-4 rounded-xl border text-xs font-medium transition-colors ${
                    preferences.browserNotificationsEnabled
                      ? 'bg-[#E6F0E8] border-[#9EC0A7] text-[#2D583A]'
                      : 'bg-white border-[#DDD8CE] text-[#1A1A1A] hover:bg-[#FAF8F4]'
                  }`}
                >
                  {!notificationSupported
                    ? 'In-app reminders active'
                    : preferences.browserNotificationsEnabled
                      ? 'Browser alerts enabled'
                      : 'Enable browser alerts'}
                </button>
              </div>
              <p className="text-xs text-[#6E6D68] leading-relaxed">
                Reminders always appear inside the app while open. Background delivery when your
                browser is closed requires push permissions on your device.
              </p>
            </section>

            <section className="bg-white rounded-3xl border border-[#E6E2D9] p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-[#1A1A1A]">
                  Scheduled reminders
                </h2>
                <button
                  type="button"
                  onClick={onOpenAddReminder}
                  className="min-h-[38px] px-3.5 rounded-xl bg-[#1A1A1A] text-white text-xs font-medium"
                >
                  + Add reminder
                </button>
              </div>

              {reminders.length === 0 ? (
                <p className="text-sm text-[#6E6D68]">No reminders scheduled yet.</p>
              ) : (
                <ul className="divide-y divide-[#EFECE4]">
                  {reminders.map((rem) => (
                    <li key={rem.id} className="py-3.5 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onEditReminder(rem)}
                        className="min-w-0 flex-1 text-left space-y-0.5"
                      >
                        <p className="text-sm font-medium text-[#1A1A1A] truncate">{rem.title}</p>
                        <p className="text-xs text-[#6E6D68] tabular-nums">
                          {formatTime12Hour(rem.timeOfDay)} ·{' '}
                          {rem.recurringDays.length > 0 && rem.recurringDays.length < 7
                            ? rem.recurringDays.join(', ')
                            : rem.cadence}
                        </p>
                        {rem.message && (
                          <p className="text-xs text-[#575652] line-clamp-1 pt-0.5">{rem.message}</p>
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
                            rem.enabled ? 'bg-[#2C5178]' : 'bg-[#D6D1C7]'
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
                          className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#8C8A82] hover:text-[#7A2E20] hover:bg-[#FBF2F0]"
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
            <section className="lg:col-span-6 bg-white rounded-3xl border border-[#E6E2D9] p-6 space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <h2 className="font-display text-xl font-semibold text-[#1A1A1A] truncate">
                    {profile.fullName || profile.firstName}
                  </h2>
                  <p className="text-xs text-[#6E6D68] truncate">
                    {onboarding.roleDescription || 'Builder'}
                    {profile.email ? ` · ${profile.email}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="min-h-[40px] px-3.5 rounded-xl border border-[#DDD8CE] hover:bg-[#FAF8F4] text-sm font-medium text-[#4B4B48] flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              </div>

              <div className="pt-4 border-t border-[#EFECE4] space-y-3 text-sm text-[#4B4B48]">
                <div>
                  <p className="text-xs text-[#6E6D68]">Currently building or learning</p>
                  <p className="mt-0.5">{onboarding.currentlyBuilding || 'Not set yet'}</p>
                </div>
                <div>
                  <p className="text-xs text-[#6E6D68]">Primary interests</p>
                  <p className="mt-0.5">
                    {onboarding.primaryInterests.length > 0
                      ? onboarding.primaryInterests.join(' · ')
                      : 'None selected'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#6E6D68]">Tracking focus</p>
                  <p className="mt-0.5">
                    {onboarding.trackingFocus.length > 0
                      ? onboarding.trackingFocus.join(' · ')
                      : 'None selected'}
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={onEditOnboarding}
                  className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#ECE8F8] hover:bg-[#E0D9F4] text-[#4F4186] text-sm font-medium flex items-center justify-center gap-2 transition-colors"
                >
                  <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                  <span>Edit onboarding</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="min-h-[44px] px-4 rounded-xl border border-[#DDD8CE] hover:bg-[#FAF8F4] text-sm font-medium text-[#1A1A1A] flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Export copy</span>
                </button>
              </div>
              {exportMessage && (
                <p role="status" className="text-xs text-[#2D583A]">
                  {exportMessage}
                </p>
              )}
            </section>

            <section className="lg:col-span-6 bg-white rounded-3xl border border-[#E6E2D9] p-6 space-y-4">
              <div className="space-y-1">
                <h2 className="font-display text-lg font-semibold text-[#1A1A1A]">
                  Dashboard style
                </h2>
                <p className="text-xs text-[#6E6D68]">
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
                          ? 'bg-[#E6EFF8] border-[#8FAFD0] text-[#1A1A1A]'
                          : 'bg-[#FAF8F4] border-[#E6E2D9] text-[#4B4B48] hover:bg-white hover:border-[#CBC5B8]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#1A1A1A]">{opt.value}</span>
                        {selected && <Check className="w-4 h-4 text-[#2C5178] shrink-0" aria-hidden="true" />}
                      </div>
                      <span className="text-xs text-[#575652] leading-snug">{opt.accentNote}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="lg:col-span-12 bg-white rounded-3xl border border-[#E6E2D9] p-6 space-y-5">
              <div className="space-y-1">
                <h2 className="font-display text-lg font-semibold text-[#1A1A1A]">
                  Privacy choices
                </h2>
                <p className="text-xs text-[#6E6D68]">
                  Both options are off by default. Your memos, goals, activities, and personal notes
                  always stay private.
                </p>
              </div>
              <div className="divide-y divide-[#EFECE4]">
                <div className="py-4 flex items-start justify-between gap-4">
                  <div className="space-y-0.5 max-w-xl">
                    <p className="text-sm font-medium text-[#1A1A1A]">
                      Anonymous community benchmarks
                    </p>
                    <p className="text-xs text-[#6E6D68] leading-relaxed">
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
                      preferences.benchmarkingOptIn ? 'bg-[#2C5178]' : 'bg-[#D6D1C7]'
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
                    <p className="text-sm font-medium text-[#1A1A1A]">
                      Help improve FOUNDER ARC.
                    </p>
                    <p className="text-xs text-[#6E6D68] leading-relaxed">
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
                      preferences.analyticsConsent ? 'bg-[#2D583A]' : 'bg-[#D6D1C7]'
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
    <div className="space-y-6 animate-fade-slide">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#1A1A1A]">
            More
          </h1>
          <p className="text-sm text-[#575652]">
            Reports, personal comparisons, quick games, tools, and guides.
          </p>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="min-h-[40px] px-3.5 rounded-xl border border-[#DDD8CE] bg-white hover:bg-[#FAF8F4] text-sm font-medium text-[#4B4B48] flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap"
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
              className="bg-white rounded-3xl border border-[#E6E2D9] hover:border-[#CBC5B8] p-5 sm:p-6 text-left transition-all flex flex-col gap-3 shadow-[0_1px_4px_rgba(26,26,26,0.02)] hover:shadow-[0_4px_12px_rgba(26,26,26,0.04)]"
            >
              <div className="w-10 h-10 rounded-2xl bg-[#F4F1EA] flex items-center justify-center text-[#1A1A1A]">
                <Icon className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h2 className="font-display text-base font-semibold text-[#1A1A1A]">
                  {card.title}
                </h2>
                <p className="text-xs text-[#6E6D68] leading-relaxed">{card.description}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
