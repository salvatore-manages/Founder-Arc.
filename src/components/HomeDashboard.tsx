import { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  Award,
  Bell,
  Check,
  Clock,
  Flag,
  Pencil,
  PenLine,
  Plus,
  Target,
  Trash2,
} from 'lucide-react';
import { APP_ASSETS, DISCOVER_RESOURCES } from '../constants/founder';
import {
  ActivityRecord,
  GraphRange,
  MoreSectionId,
  ReminderRecord,
  SpecializedSection,
  UserGoal,
  WorkspaceData,
} from '../types/founder';
import { getActiveLayoutPreset } from '../utils/ecosystemLogic';
import {
  buildWeekStrip,
  computeDailySummary,
  formatLocalDateKey,
  formatReadableDate,
  formatTime12Hour,
  getGreetingContextLine,
  isValidExternalUrl,
  personalizeResources,
} from '../utils/founderLogic';
import { ArcPetCard } from './ArcPetCard';
import { HeroProgressGraph } from './HeroProgressGraph';
import { SafeImage } from './SafeImage';

interface HomeDashboardProps {
  workspace: WorkspaceData;
  selectedDateKey: string;
  onSelectDateKey: (dateKey: string) => void;
  onChangeRange: (range: GraphRange) => void;
  onOpenAddActivity: () => void;
  onEditActivity: (act: ActivityRecord) => void;
  onOpenAddGoal: () => void;
  onEditGoal: (goal: UserGoal) => void;
  onOpenWriteMemo: () => void;
  onOpenAddAchievement: () => void;
  onOpenAddReminder: () => void;
  onEditReminder: (rem: ReminderRecord) => void;
  onNavigateMoreSection: (section: MoreSectionId) => void;
  onToggleActivity: (id: string) => void;
  onDeleteActivity: (id: string) => void;
  onToggleGoal: (id: string) => void;
  onDeleteGoal: (id: string) => void;
  onToggleReminder: (id: string) => void;
  onRenamePet: (name: string) => void;
  onUpdateSpecializedSections?: (sections: SpecializedSection[]) => void;
}

export function HomeDashboard({
  workspace,
  selectedDateKey,
  onSelectDateKey,
  onChangeRange,
  onOpenAddActivity,
  onEditActivity,
  onOpenAddGoal,
  onEditGoal,
  onOpenWriteMemo,
  onOpenAddAchievement,
  onOpenAddReminder,
  onEditReminder,
  onNavigateMoreSection,
  onToggleActivity,
  onDeleteActivity,
  onToggleGoal,
  onDeleteGoal,
  onToggleReminder,
  onRenamePet,
  onUpdateSpecializedSections,
}: HomeDashboardProps) {
  const { profile, onboarding, preferences, goals, activities, memos, reminders, achievements } =
    workspace;
  const layoutStyle = preferences.layoutStyle;
  const activeLayout = useMemo(
    () => getActiveLayoutPreset(preferences.savedLayouts, preferences.activeLayoutId),
    [preferences.savedLayouts, preferences.activeLayoutId]
  );
  const isWidgetVisible = (id: string) => {
    const found = activeLayout.widgets.find((w) => w.id === id);
    return found ? found.visible : true;
  };
  const specializedSections = preferences.specializedSections ?? [];

  const today = useMemo(() => new Date(), []);
  const todayKey = formatLocalDateKey(today);
  const weekStrip = useMemo(() => buildWeekStrip(today), [today]);

  const summary = useMemo(
    () => computeDailySummary(activities, achievements, selectedDateKey, today),
    [activities, achievements, selectedDateKey, today]
  );

  const dayActivities = useMemo(
    () =>
      activities
        .filter((a) => a.activityDate === selectedDateKey)
        .sort((a, b) => (a.activityTime ?? '23:59').localeCompare(b.activityTime ?? '23:59')),
    [activities, selectedDateKey]
  );

  const carryOverActivities = useMemo(
    () =>
      activities.filter(
        (a) => !a.completed && a.activityDate < todayKey && selectedDateKey === todayKey
      ),
    [activities, todayKey, selectedDateKey]
  );

  const activeGoals = useMemo(
    () => goals.filter((g) => g.status !== 'archived'),
    [goals]
  );

  const milestones = useMemo(
    () => activities.filter((a) => a.isMilestone).slice(0, 4),
    [activities]
  );

  const recentAchievements = useMemo(
    () => achievements.slice(0, 4),
    [achievements]
  );

  const discoverList = useMemo(
    () => personalizeResources(DISCOVER_RESOURCES, onboarding.primaryInterests).slice(0, 3),
    [onboarding.primaryInterests]
  );

  const contextLine = getGreetingContextLine(onboarding);
  const selectedDateLabel =
    selectedDateKey === todayKey ? "Today's focus" : `Plan for ${selectedDateKey}`;

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* Editorial Studio Hero — warm human illustration beside greeting & quick actions */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
        <div className="lg:col-span-7 space-y-5">
          <div className="space-y-2">
            <p className="font-mono text-xs uppercase tracking-[0.1em] text-[#6D6960]">
              {formatReadableDate(today)}
            </p>
            <h1
              className="font-display font-bold tracking-[-0.035em] text-[#181715] leading-[1.03]"
              style={{ fontSize: 'clamp(2.25rem, 4.4vw, 3.5rem)' }}
            >
              Hello, {profile.firstName}.
            </h1>
            <p className="text-sm sm:text-base text-[#4B4842] max-w-xl leading-relaxed">
              {contextLine || 'Build your days. Remember your journey.'}
            </p>
          </div>

          <div
            aria-label="Quick actions"
            className="flex flex-wrap items-center gap-2 pt-1"
          >
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={onOpenAddActivity}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#181715] hover:bg-[#2F2D29] text-[#FBF8F1] text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4 text-[#FBE8DA]" aria-hidden="true" />
              <span>Add activity</span>
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={onOpenAddGoal}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#E4F0E6] hover:bg-[#D5E8D8] border border-[#181715]/10 text-xs sm:text-sm font-medium text-[#1F4229] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Target className="w-4 h-4" aria-hidden="true" />
              <span>Add goal</span>
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={onOpenWriteMemo}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#FBF8F1] hover:bg-white border border-[#181715]/14 text-xs sm:text-sm font-medium text-[#181715] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <PenLine className="w-4 h-4 text-[#4B3E7F]" aria-hidden="true" />
              <span>Write memo</span>
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => onNavigateMoreSection('studio')}
              className="min-h-[40px] px-3.5 rounded-xl fa-accent-soft text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <span>Customize</span>
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => onNavigateMoreSection('timers')}
              className="min-h-[40px] px-3.5 rounded-xl border border-[#181715]/14 bg-white/80 hover:bg-white text-xs sm:text-sm font-medium text-[#181715] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Focus timer</span>
            </motion.button>
          </div>
        </div>

        {/* Expressive Studio Illustration */}
        <div className="lg:col-span-5">
          <div className="relative rounded-[28px] overflow-hidden border border-[#181715]/10 bg-[#FBE8DA] shadow-[0_12px_30px_rgba(24,23,21,0.06)]">
            <SafeImage
              src={APP_ASSETS.studioHero}
              alt="Sunlit maker studio terrace with sketchbooks, coffee, and builders working together"
              className="w-full h-auto aspect-[16/10] object-cover"
              fallbackLabel="Founder Arc studio"
            />
          </div>
        </div>
      </section>

      {/* Calendar-focused 7-day strip */}
      {layoutStyle === 'Calendar-focused' && (
        <section
          aria-label="Week selector"
          className="bg-[#FBF8F1] rounded-2xl border border-[#181715]/10 p-2 grid grid-cols-7 gap-1"
        >
          {weekStrip.map((day) => {
            const active = day.dateKey === selectedDateKey;
            return (
              <button
                key={day.dateKey}
                type="button"
                onClick={() => onSelectDateKey(day.dateKey)}
                aria-pressed={active}
                className={`min-h-[56px] rounded-xl flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  active
                    ? 'bg-[#181715] text-[#FBF8F1]'
                    : day.isToday
                      ? 'bg-[#ECE7F8] text-[#4B3E7F]'
                      : 'text-[#5D5A52] hover:bg-[#EFECE4]'
                }`}
              >
                <span className="text-[11px] font-medium">{day.weekday}</span>
                <span className="font-mono text-sm font-semibold tabular-nums">
                  {day.dayNumber}
                </span>
              </button>
            );
          })}
        </section>
      )}

      {/* Unboxed Editorial Stats Strip — ink hairline rhythm */}
      <section
        aria-label="Daily summary"
        className="border-t border-b border-[#181715]/12 py-5 grid grid-cols-3 gap-4 sm:gap-8"
      >
        <div className="space-y-1">
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#6D6960] whitespace-nowrap">
            Completed
          </p>
          <p className="font-display text-3xl sm:text-4xl font-bold text-[#181715] tabular-nums leading-none">
            {summary.completedToday}
          </p>
          <p className="text-xs text-[#66625A]">{summary.totalCompletedAllTime} total recorded</p>
        </div>
        <div className="space-y-1 border-l border-[#181715]/10 pl-4 sm:pl-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#6D6960] whitespace-nowrap">
            Open today
          </p>
          <p className="font-display text-3xl sm:text-4xl font-bold text-[#181715] tabular-nums leading-none">
            {summary.pendingToday}
          </p>
          <p className="text-xs text-[#66625A] tabular-nums">
            {summary.completionRateToday}% wrapped up
          </p>
        </div>
        <div className="space-y-1 border-l border-[#181715]/10 pl-4 sm:pl-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#6D6960] whitespace-nowrap">
            Streak
          </p>
          <p className="font-display text-3xl sm:text-4xl font-bold text-[#181715] tabular-nums leading-none">
            {summary.activeStreakDays}d
          </p>
          <p className="text-xs text-[#66625A] tabular-nums">
            {summary.achievementsCount} achievements
          </p>
        </div>
      </section>

      {/* Hero Progress Graph */}
      {isWidgetVisible('progress_graph') && (
        <HeroProgressGraph
          activities={activities}
          range={preferences.activeGraphRange}
          layoutStyle={layoutStyle}
          chartStyle={activeLayout.chartStyle}
          accentColor={activeLayout.accentColor}
          activeStreakDays={summary.activeStreakDays}
          completionRateToday={summary.completionRateToday}
          onChangeRange={onChangeRange}
          onLogFirstActivity={onOpenAddActivity}
        />
      )}

      {/* Specialized Personal Sections (when added in Dashboard Studio) */}
      {isWidgetVisible('specialized_sections') && specializedSections.length > 0 && (
        <section aria-label="Specialized founder sections" className="grid sm:grid-cols-2 gap-4">
          {specializedSections.map((sec) => (
            <div key={sec.id} className="fa-surface border p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6D6961]">
                    {sec.category}
                  </span>
                  <h3 className="font-display text-base font-bold">{sec.title}</h3>
                  <p className="text-xs text-[#524F49]">{sec.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateMoreSection('studio')}
                  className="text-[11px] font-semibold text-[#4B3E7F] hover:underline shrink-0"
                >
                  Edit
                </button>
              </div>
              {onUpdateSpecializedSections && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const fd = new FormData(e.currentTarget);
                    const text = String(fd.get('entry') ?? '').trim();
                    if (!text) return;
                    const updated = specializedSections.map((s) =>
                      s.id === sec.id
                        ? {
                            ...s,
                            entries: [
                              { id: `e-${Date.now()}`, text, done: false, createdAt: new Date().toISOString() },
                              ...s.entries,
                            ],
                          }
                        : s
                    );
                    onUpdateSpecializedSections(updated);
                    e.currentTarget.reset();
                  }}
                  className="flex gap-2"
                >
                  <input
                    name="entry"
                    type="text"
                    placeholder={`Add item to ${sec.title}...`}
                    className="flex-1 min-w-0 px-3 py-1.5 text-xs rounded-lg border border-[#CFC6B6] bg-white"
                  />
                  <button type="submit" className="px-3 py-1.5 rounded-lg bg-[#181715] text-white text-xs font-semibold cursor-pointer">
                    Add
                  </button>
                </form>
              )}
              {sec.entries.length > 0 && (
                <ul className="space-y-1.5">
                  {sec.entries.slice(0, 5).map((entry) => (
                    <li key={entry.id} className="flex items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          if (!onUpdateSpecializedSections) return;
                          onUpdateSpecializedSections(
                            specializedSections.map((s) =>
                              s.id === sec.id
                                ? {
                                    ...s,
                                    entries: s.entries.map((en) =>
                                      en.id === entry.id ? { ...en, done: !en.done } : en
                                    ),
                                  }
                                : s
                            )
                          );
                        }}
                        className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 cursor-pointer ${
                          entry.done ? 'bg-[#2B5939] border-[#2B5939] text-white' : 'border-[#CFC6B6] bg-white'
                        }`}
                      >
                        {entry.done && <Check className="w-2.5 h-2.5" />}
                      </button>
                      <span className={entry.done ? 'line-through text-[#858077]' : 'text-[#181715]'}>
                        {entry.text}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </section>
      )}

      {/* Asymmetric Editorial Command Center */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* Left — Open Hairline Daily Notebook */}
        <div className="lg:col-span-7 space-y-10">
          {/* Planned Activities */}
          <section aria-label="Today's focus" className="space-y-4">
            <div className="flex items-end justify-between gap-3 pb-3 border-b-2 border-[#181715]">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold tracking-[-0.025em] text-[#181715]">
                  {selectedDateLabel}
                </h2>
                {onboarding.currentlyBuilding && (
                  <p className="text-xs text-[#66625A] mt-0.5 line-clamp-1">
                    {onboarding.currentlyBuilding}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={onOpenAddActivity}
                className="min-h-[34px] px-2.5 rounded-lg text-xs font-semibold text-[#181715] hover:bg-[#FBE8DA] transition-colors whitespace-nowrap"
              >
                + Activity
              </button>
            </div>

            {dayActivities.length === 0 ? (
              <div className="py-8 text-sm text-[#5D5A52] flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#181715]/10">
                <span>A quiet page waiting for your first step today.</span>
                <button
                  type="button"
                  onClick={onOpenAddActivity}
                  className="text-sm font-semibold text-[#181715] underline decoration-[#E8835A] decoration-2 underline-offset-4 hover:text-[#4B3E7F] self-start sm:self-auto whitespace-nowrap"
                >
                  Plan your first step
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-[#181715]/10 border-b border-[#181715]/10">
                {dayActivities.map((act) => (
                  <li
                    key={act.id}
                    className="py-3.5 flex items-center justify-between gap-2 group"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleActivity(act.id)}
                      aria-label={`${act.completed ? 'Mark open' : 'Mark complete'}: ${act.title}`}
                      className="flex-1 flex items-start gap-3.5 text-left min-h-[40px] min-w-0"
                    >
                      <span
                        className={`mt-0.5 w-5 h-5 rounded-md border-[1.5px] flex items-center justify-center shrink-0 transition-all ${
                          act.completed
                            ? 'bg-[#2B5939] border-[#2B5939] text-white scale-105'
                            : 'bg-[#FBF8F1] border-[#181715]/30 group-hover:border-[#E8835A]'
                        }`}
                      >
                        {act.completed && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                      </span>
                      <span className="min-w-0 space-y-0.5">
                        <span
                          className={`block text-[15px] font-medium leading-snug ${
                            act.completed ? 'line-through text-[#858077]' : 'text-[#181715]'
                          }`}
                        >
                          {act.title}
                        </span>
                        <span className="block text-xs text-[#66625A] tabular-nums">
                          {act.category}
                          {act.activityTime ? ` · ${formatTime12Hour(act.activityTime)}` : ''}
                          {act.durationMinutes ? ` · ${act.durationMinutes} min` : ''}
                          {act.priority === 'high' ? ' · High priority' : ''}
                          {act.isMilestone ? ' · Milestone' : ''}
                        </span>
                      </span>
                    </button>

                    <div className="flex items-center shrink-0">
                      <button
                        type="button"
                        onClick={() => onEditActivity(act)}
                        aria-label={`Edit activity '${act.title}'`}
                        className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#78746B] hover:text-[#181715] hover:bg-white/70 transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteActivity(act.id)}
                        aria-label={`Delete activity '${act.title}'`}
                        className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#78746B] hover:text-[#963626] hover:bg-[#FBF2F0] transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {/* Carry-over list */}
            {carryOverActivities.length > 0 && (
              <div className="pt-2 space-y-2">
                <p className="text-xs font-medium text-[#66625A]">
                  Still open from earlier ({carryOverActivities.length}) — pick up whenever ready
                </p>
                <ul className="divide-y divide-[#181715]/8">
                  {carryOverActivities.slice(0, 3).map((act) => (
                    <li key={act.id} className="py-2 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onToggleActivity(act.id)}
                        className="flex items-center gap-2.5 text-left min-w-0 flex-1"
                      >
                        <span className="w-4 h-4 rounded border border-[#181715]/25 bg-[#FBF8F1] shrink-0" />
                        <span className="text-xs text-[#47453F] truncate">{act.title}</span>
                        <span className="text-[11px] text-[#7D796F] font-mono shrink-0">
                          {act.activityDate}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditActivity(act)}
                        className="text-xs font-medium text-[#4B3E7F] hover:underline shrink-0"
                      >
                        Reschedule
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* Active Goals */}
          <section aria-label="Active goals" className="space-y-4">
            <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-[#181715]/15">
              <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-[#181715]">
                Active goals
              </h2>
              <button
                type="button"
                onClick={onOpenAddGoal}
                className="min-h-[34px] px-2.5 rounded-lg text-xs font-semibold text-[#1F4229] hover:bg-[#E4F0E6] transition-colors whitespace-nowrap"
              >
                + Goal
              </button>
            </div>

            {activeGoals.length === 0 ? (
              <p className="text-sm text-[#66625A] py-2">
                Set a clear direction to link your daily steps to something bigger.
              </p>
            ) : (
              <ul className="divide-y divide-[#181715]/10">
                {activeGoals.map((goal) => {
                  const done = goal.status === 'completed';
                  return (
                    <li key={goal.id} className="py-3 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onToggleGoal(goal.id)}
                        aria-label={`${done ? 'Reopen goal' : 'Complete goal'}: ${goal.title}`}
                        className="flex-1 flex items-center gap-3 text-left min-h-[38px] min-w-0"
                      >
                        <span
                          className={`w-5 h-5 rounded-full border-[1.5px] flex items-center justify-center shrink-0 transition-colors ${
                            done
                              ? 'bg-[#4B3E7F] border-[#4B3E7F] text-white'
                              : 'border-[#181715]/30 bg-[#FBF8F1]'
                          }`}
                        >
                          {done && <Check className="w-3 h-3" aria-hidden="true" />}
                        </span>
                        <span className="min-w-0">
                          <span
                            className={`block text-sm font-medium ${
                              done ? 'line-through text-[#858077]' : 'text-[#181715]'
                            }`}
                          >
                            {goal.title}
                          </span>
                          <span className="block text-xs text-[#66625A]">
                            {goal.category}
                            {goal.priority === 'high' ? ' · High priority' : ''}
                            {goal.targetDate ? ` · Target ${goal.targetDate}` : ''}
                          </span>
                        </span>
                      </button>
                      <div className="flex items-center shrink-0">
                        <button
                          type="button"
                          onClick={() => onEditGoal(goal)}
                          aria-label={`Edit goal '${goal.title}'`}
                          className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#78746B] hover:text-[#181715] hover:bg-white/70"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteGoal(goal.id)}
                          aria-label={`Delete goal '${goal.title}'`}
                          className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#78746B] hover:text-[#963626] hover:bg-[#FBF2F0]"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Milestones & Recent Achievements in butter-yellow highlight strip */}
          <section className="rounded-[26px] bg-[#FBF1CF]/80 border border-[#181715]/10 p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-[#181715] flex items-center gap-2">
                <Award className="w-4 h-4 text-[#876219]" aria-hidden="true" />
                <span>Achievements & milestones</span>
              </h2>
              <button
                type="button"
                onClick={onOpenAddAchievement}
                className="min-h-[32px] px-2.5 rounded-lg text-xs font-semibold text-[#664A12] hover:bg-white/70 whitespace-nowrap"
              >
                + Record win
              </button>
            </div>

            {recentAchievements.length === 0 && milestones.length === 0 ? (
              <p className="text-sm text-[#57492A]">
                Completed goals, personal milestones, and small wins collect here as you build.
              </p>
            ) : (
              <ul className="divide-y divide-[#181715]/10">
                {recentAchievements.map((ach) => (
                  <li key={ach.id} className="py-2.5 flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-sm font-semibold text-[#181715]">{ach.title}</p>
                      {ach.description && (
                        <p className="text-xs text-[#57492A]">{ach.description}</p>
                      )}
                    </div>
                    <span className="font-mono text-xs text-[#57492A] shrink-0 tabular-nums">
                      {ach.achievedOn}
                    </span>
                  </li>
                ))}
                {milestones.map((m) => (
                  <li key={`ms-${m.id}`} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <Flag className="w-3.5 h-3.5 text-[#876219] shrink-0" aria-hidden="true" />
                      <span
                        className={`text-sm truncate ${
                          m.completed ? 'text-[#57492A]' : 'text-[#181715] font-medium'
                        }`}
                      >
                        {m.title}
                      </span>
                    </div>
                    <span className="text-xs text-[#57492A] shrink-0">
                      {m.completed ? 'Reached' : m.activityDate}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Right — Living Companion, Reminders, Discover, Arcade */}
        <div className="lg:col-span-5 space-y-6">
          <ArcPetCard
            activities={activities}
            goals={goals}
            memos={memos}
            achievements={achievements}
            companion={preferences.companion}
            petName={preferences.petName}
            onRenamePet={onRenamePet}
            onLogActivity={onOpenAddActivity}
            onOpenCollection={() => onNavigateMoreSection('companion')}
          />

          <section
            aria-label="Upcoming reminders"
            className="rounded-[26px] bg-[#E4EEF7]/75 border border-[#181715]/10 p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-[#181715] flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#284D74]" aria-hidden="true" />
                <span>Upcoming reminders</span>
              </h2>
              <button
                type="button"
                onClick={onOpenAddReminder}
                className="min-h-[32px] px-2.5 rounded-lg text-xs font-semibold text-[#284D74] hover:bg-white/70 transition-colors whitespace-nowrap"
              >
                + Add
              </button>
            </div>

            {reminders.length === 0 ? (
              <p className="text-sm text-[#425568]">No reminders scheduled yet.</p>
            ) : (
              <ul className="divide-y divide-[#181715]/10">
                {reminders.map((rem) => (
                  <li key={rem.id} className="py-2.5 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onEditReminder(rem)}
                      className="min-w-0 flex-1 text-left space-y-0.5 hover:opacity-80"
                    >
                      <p
                        className={`text-sm font-medium truncate ${
                          rem.enabled ? 'text-[#181715]' : 'text-[#6D7780] line-through'
                        }`}
                      >
                        {rem.title}
                      </p>
                      <p className="text-xs text-[#425568] flex items-center gap-1.5 tabular-nums">
                        <Clock className="w-3 h-3" aria-hidden="true" />
                        <span>{formatTime12Hour(rem.timeOfDay)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{rem.cadence}</span>
                      </p>
                    </button>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={rem.enabled}
                      aria-label={`Toggle reminder '${rem.title}'`}
                      onClick={() => onToggleReminder(rem.id)}
                      className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                        rem.enabled ? 'bg-[#284D74]' : 'bg-[#C4C9CE]'
                      }`}
                    >
                      <span
                        className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                          rem.enabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-label="Discover resources" className="space-y-3 pt-1">
            <div className="flex items-end justify-between gap-2 pb-2 border-b border-[#181715]/15">
              <div>
                <h2 className="font-display text-base font-bold text-[#181715]">Reading shelf</h2>
                <p className="text-xs text-[#66625A]">
                  {onboarding.primaryInterests.length > 0
                    ? `Picked for ${onboarding.primaryInterests.slice(0, 2).join(' & ')}`
                    : 'Hand-picked builder guides'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateMoreSection('tools')}
                className="text-xs font-semibold text-[#4B3E7F] hover:underline whitespace-nowrap shrink-0"
              >
                All tools
              </button>
            </div>

            <ul className="divide-y divide-[#181715]/10">
              {discoverList.map((item) => {
                const safeHref = isValidExternalUrl(item.url) ? item.url : '#';
                return (
                  <li key={item.id} className="py-3">
                    <a
                      href={safeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group block space-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4B3E7F] rounded"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm font-medium text-[#181715] group-hover:text-[#4B3E7F] transition-colors">
                          {item.title}
                        </span>
                        <ArrowUpRight
                          className="w-4 h-4 text-[#78746B] group-hover:text-[#4B3E7F] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                      </div>
                      <p className="text-xs text-[#66625A]">
                        {item.source} · {item.readTime}
                      </p>
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Playful Mini-Arcade strip */}
          <section
            aria-label="Quick games"
            className="rounded-[26px] bg-[#FBF8F1] border border-[#181715]/10 p-5 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="space-y-0.5">
                <h2 className="font-display text-base font-bold text-[#181715]">
                  Focus break arcade
                </h2>
                <p className="text-xs text-[#66625A]">10 calm thinking &amp; strategy games</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateMoreSection('games')}
                className="text-xs font-semibold text-[#181715] underline decoration-[#E8835A] underline-offset-4 hover:text-[#4B3E7F] whitespace-nowrap"
              >
                All 10 games
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => onNavigateMoreSection('games')}
                className="p-3.5 rounded-2xl bg-[#ECE7F8] hover:bg-[#E1DAF4] text-left transition-colors space-y-0.5"
              >
                <p className="text-sm font-semibold text-[#181715]">Memory Matrix</p>
                <p className="text-xs text-[#4B3E7F]">Visual recall</p>
              </button>
              <button
                type="button"
                onClick={() => onNavigateMoreSection('games')}
                className="p-3.5 rounded-2xl bg-[#FBE8DA] hover:bg-[#F7DCC8] text-left transition-colors space-y-0.5"
              >
                <p className="text-sm font-semibold text-[#181715]">Code Breaker</p>
                <p className="text-xs text-[#8D4927]">Logic signals</p>
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
