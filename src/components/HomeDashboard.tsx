import { useMemo } from 'react';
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
import { DISCOVER_RESOURCES } from '../constants/founder';
import {
  ActivityRecord,
  GraphRange,
  MoreSectionId,
  ReminderRecord,
  UserGoal,
  WorkspaceData,
} from '../types/founder';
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
}: HomeDashboardProps) {
  const { profile, onboarding, preferences, goals, activities, reminders, achievements } =
    workspace;
  const layoutStyle = preferences.layoutStyle;
  const isColorful = layoutStyle === 'Colorful and Organized';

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
    <div className="space-y-6 sm:space-y-7 animate-fade-slide">
      {/* Greeting + Quick Actions */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs sm:text-sm text-[#6E6D68]">{formatReadableDate(today)}</p>
          <h1
            className="font-display font-semibold tracking-[-0.025em] text-[#1A1A1A] leading-tight"
            style={{ fontSize: 'clamp(1.85rem, 3.2vw, 2.5rem)' }}
          >
            Hello, {profile.firstName}
          </h1>
          {contextLine && <p className="text-sm text-[#575652] max-w-2xl">{contextLine}</p>}
        </div>

        <div
          aria-label="Quick actions"
          className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-2"
        >
          <button
            type="button"
            onClick={onOpenAddActivity}
            className="min-h-[42px] px-2.5 sm:px-3.5 rounded-xl bg-white hover:bg-[#FAF8F4] border border-[#DFDBD2] text-xs sm:text-sm font-medium text-[#1A1A1A] flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4 text-[#4F4186] shrink-0" aria-hidden="true" />
            <span className="sm:hidden">Activity</span>
            <span className="hidden sm:inline">Add activity</span>
          </button>
          <button
            type="button"
            onClick={onOpenAddGoal}
            className="min-h-[42px] px-2.5 sm:px-3.5 rounded-xl bg-white hover:bg-[#FAF8F4] border border-[#DFDBD2] text-xs sm:text-sm font-medium text-[#1A1A1A] flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Target className="w-4 h-4 text-[#2D583A] shrink-0" aria-hidden="true" />
            <span className="sm:hidden">Goal</span>
            <span className="hidden sm:inline">Add goal</span>
          </button>
          <button
            type="button"
            onClick={onOpenWriteMemo}
            className="min-h-[42px] px-2.5 sm:px-3.5 rounded-xl bg-white hover:bg-[#FAF8F4] border border-[#DFDBD2] text-xs sm:text-sm font-medium text-[#1A1A1A] flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <PenLine className="w-4 h-4 text-[#2C5178] shrink-0" aria-hidden="true" />
            <span className="sm:hidden">Memo</span>
            <span className="hidden sm:inline">Write memo</span>
          </button>
        </div>
      </section>

      {/* Calendar-focused 7-day strip */}
      {layoutStyle === 'Calendar-focused' && (
        <section
          aria-label="Week selector"
          className="bg-white rounded-2xl border border-[#E6E2D9] p-2.5 grid grid-cols-7 gap-1.5"
        >
          {weekStrip.map((day) => {
            const active = day.dateKey === selectedDateKey;
            return (
              <button
                key={day.dateKey}
                type="button"
                onClick={() => onSelectDateKey(day.dateKey)}
                aria-pressed={active}
                className={`min-h-[58px] rounded-xl flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  active
                    ? 'bg-[#1A1A1A] text-white'
                    : day.isToday
                      ? 'bg-[#ECE8F8] text-[#4F4186]'
                      : 'text-[#575652] hover:bg-[#F4F1EA]'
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

      {/* Hero Progress Graph */}
      <HeroProgressGraph
        activities={activities}
        range={preferences.activeGraphRange}
        layoutStyle={layoutStyle}
        activeStreakDays={summary.activeStreakDays}
        completionRateToday={summary.completionRateToday}
        onChangeRange={onChangeRange}
        onLogFirstActivity={onOpenAddActivity}
      />

      {/* Daily Summary Strip */}
      <section
        aria-label="Daily summary"
        className={`rounded-3xl border shadow-[0_1px_4px_rgba(26,26,26,0.025)] grid grid-cols-3 divide-x divide-[#E6E2D9] ${
          isColorful ? 'bg-[#EEF5F0] border-[#D3E3D8]' : 'bg-white border-[#E6E2D9]'
        }`}
      >
        <div className="p-4 sm:p-6 space-y-1">
          <p className="text-xs text-[#575652]">Completed</p>
          <p className="font-mono text-2xl sm:text-3xl font-medium text-[#1A1A1A] tabular-nums">
            {summary.completedToday}
          </p>
          <p className="text-[11px] sm:text-xs text-[#6E6D68]">
            {summary.totalCompletedAllTime} total recorded
          </p>
        </div>
        <div className="p-4 sm:p-6 space-y-1">
          <p className="text-xs text-[#575652]">Open today</p>
          <p className="font-mono text-2xl sm:text-3xl font-medium text-[#1A1A1A] tabular-nums">
            {summary.pendingToday}
          </p>
          <p className="text-[11px] sm:text-xs text-[#6E6D68] tabular-nums">
            {summary.completionRateToday}% wrapped up
          </p>
        </div>
        <div className="p-4 sm:p-6 space-y-1">
          <p className="text-xs text-[#575652]">Achievements</p>
          <p className="font-mono text-2xl sm:text-3xl font-medium text-[#1A1A1A] tabular-nums">
            {summary.achievementsCount}
          </p>
          <p className="text-[11px] sm:text-xs text-[#6E6D68] tabular-nums">
            {summary.activeStreakDays}d active streak
          </p>
        </div>
      </section>

      {/* Main 2-column Command Center */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Today's Focus + Goals */}
          <section
            aria-label="Today's focus"
            className="bg-white rounded-3xl border border-[#E6E2D9] shadow-[0_1px_6px_rgba(26,26,26,0.025)] p-5 sm:p-7 space-y-7"
          >
            {/* Planned Activities */}
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#1A1A1A]">
                    {selectedDateLabel}
                  </h2>
                  {onboarding.currentlyBuilding && (
                    <p className="text-xs text-[#6E6D68] mt-0.5 line-clamp-1">
                      {onboarding.currentlyBuilding}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onOpenAddActivity}
                  className="min-h-[38px] px-3 rounded-lg text-xs font-medium text-[#4F4186] hover:bg-[#ECE8F8] transition-colors whitespace-nowrap"
                >
                  + Activity
                </button>
              </div>

              {dayActivities.length === 0 ? (
                <div className="py-6 border-t border-b border-[#EFECE4] text-sm text-[#6E6D68] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <span>Nothing scheduled for this day yet.</span>
                  <button
                    type="button"
                    onClick={onOpenAddActivity}
                    className="text-sm font-medium text-[#1A1A1A] underline underline-offset-4 hover:text-[#4F4186] self-start sm:self-auto whitespace-nowrap"
                  >
                    Plan your first step
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-[#EFECE4] border-t border-b border-[#EFECE4]">
                  {dayActivities.map((act) => (
                    <li key={act.id} className="py-3.5 flex items-center justify-between gap-2 group">
                      <button
                        type="button"
                        onClick={() => onToggleActivity(act.id)}
                        aria-label={`${act.completed ? 'Mark open' : 'Mark complete'}: ${act.title}`}
                        className="flex-1 flex items-start gap-3 text-left min-h-[40px] min-w-0"
                      >
                        <span
                          className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                            act.completed
                              ? 'bg-[#2D583A] border-[#2D583A] text-white'
                              : 'bg-white border-[#CBC5B8] group-hover:border-[#4F4186]'
                          }`}
                        >
                          {act.completed && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                        </span>
                        <span className="min-w-0 space-y-0.5">
                          <span
                            className={`block text-sm font-medium leading-snug ${
                              act.completed ? 'line-through text-[#8C8A82]' : 'text-[#1A1A1A]'
                            }`}
                          >
                            {act.title}
                          </span>
                          <span className="block text-xs text-[#6E6D68] tabular-nums">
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
                          className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#8C8A82] hover:text-[#1A1A1A] hover:bg-[#F4F1EA] transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteActivity(act.id)}
                          aria-label={`Delete activity '${act.title}'`}
                          className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#8C8A82] hover:text-[#7A2E20] hover:bg-[#FBF2F0] transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              {/* Neutral, non-judgmental carry-over items from earlier days */}
              {carryOverActivities.length > 0 && (
                <div className="pt-2 space-y-2">
                  <p className="text-xs font-medium text-[#6E6D68]">
                    Still open from earlier ({carryOverActivities.length}) — pick up whenever ready
                  </p>
                  <ul className="divide-y divide-[#EFECE4]">
                    {carryOverActivities.slice(0, 3).map((act) => (
                      <li key={act.id} className="py-2 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleActivity(act.id)}
                          className="flex items-center gap-2.5 text-left min-w-0 flex-1"
                        >
                          <span className="w-4 h-4 rounded border border-[#CBC5B8] shrink-0" />
                          <span className="text-xs text-[#4B4B48] truncate">{act.title}</span>
                          <span className="text-[11px] text-[#8C8A82] font-mono shrink-0">
                            {act.activityDate}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditActivity(act)}
                          className="text-xs font-medium text-[#4F4186] hover:underline shrink-0"
                        >
                          Reschedule
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Active Goals */}
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-display text-base font-semibold text-[#1A1A1A]">
                  Active goals
                </h3>
                <button
                  type="button"
                  onClick={onOpenAddGoal}
                  className="min-h-[38px] px-3 rounded-lg text-xs font-medium text-[#2D583A] hover:bg-[#E6F0E8] transition-colors whitespace-nowrap"
                >
                  + Goal
                </button>
              </div>

              {activeGoals.length === 0 ? (
                <p className="text-sm text-[#6E6D68] py-2">
                  Set clear goals to keep your daily activities aligned with what matters.
                </p>
              ) : (
                <ul className="divide-y divide-[#EFECE4] border-t border-[#EFECE4]">
                  {activeGoals.map((goal) => {
                    const done = goal.status === 'completed';
                    return (
                      <li key={goal.id} className="py-3.5 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleGoal(goal.id)}
                          aria-label={`${done ? 'Reopen goal' : 'Complete goal'}: ${goal.title}`}
                          className="flex-1 flex items-center gap-3 text-left min-h-[38px] min-w-0"
                        >
                          <span
                            className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                              done
                                ? 'bg-[#4F4186] border-[#4F4186] text-white'
                                : 'border-[#CBC5B8] bg-white'
                            }`}
                          >
                            {done && <Check className="w-3 h-3" aria-hidden="true" />}
                          </span>
                          <span className="min-w-0">
                            <span
                              className={`block text-sm font-medium ${
                                done ? 'line-through text-[#8C8A82]' : 'text-[#1A1A1A]'
                              }`}
                            >
                              {goal.title}
                            </span>
                            <span className="block text-xs text-[#6E6D68]">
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
                            className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#8C8A82] hover:text-[#1A1A1A] hover:bg-[#F4F1EA]"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteGoal(goal.id)}
                            aria-label={`Delete goal '${goal.title}'`}
                            className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#8C8A82] hover:text-[#7A2E20] hover:bg-[#FBF2F0]"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>

          {/* Milestones & Recent Achievements */}
          <section className="bg-white rounded-3xl border border-[#E6E2D9] p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-[#1A1A1A] flex items-center gap-2">
                <Award className="w-4 h-4 text-[#6E5329]" aria-hidden="true" />
                <span>Achievements & milestones</span>
              </h2>
              <button
                type="button"
                onClick={onOpenAddAchievement}
                className="min-h-[36px] px-2.5 rounded-lg text-xs font-medium text-[#6E5329] hover:bg-[#F4ECDD] whitespace-nowrap"
              >
                + Record win
              </button>
            </div>

            {recentAchievements.length === 0 && milestones.length === 0 ? (
              <p className="text-sm text-[#6E6D68]">
                Completed goals, personal milestones, and logged wins appear here over time.
              </p>
            ) : (
              <ul className="divide-y divide-[#EFECE4]">
                {recentAchievements.map((ach) => (
                  <li key={ach.id} className="py-2.5 flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-sm font-medium text-[#1A1A1A]">{ach.title}</p>
                      {ach.description && (
                        <p className="text-xs text-[#6E6D68]">{ach.description}</p>
                      )}
                    </div>
                    <span className="font-mono text-xs text-[#6E6D68] shrink-0 tabular-nums">
                      {ach.achievedOn}
                    </span>
                  </li>
                ))}
                {milestones.map((m) => (
                  <li key={`ms-${m.id}`} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <Flag className="w-3.5 h-3.5 text-[#6E5329] shrink-0" aria-hidden="true" />
                      <span
                        className={`text-sm truncate ${
                          m.completed ? 'text-[#575652]' : 'text-[#1A1A1A] font-medium'
                        }`}
                      >
                        {m.title}
                      </span>
                    </div>
                    <span className="text-xs text-[#6E6D68] shrink-0">
                      {m.completed ? 'Reached' : m.activityDate}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Right Column — Live Companion Pet, Reminders, Discover, Quick Shortcuts */}
        <div className="lg:col-span-5 space-y-6">
          <ArcPetCard
            activities={activities}
            goals={goals}
            petName={preferences.petName}
            onRenamePet={onRenamePet}
            onLogActivity={onOpenAddActivity}
          />

          <section
            aria-label="Upcoming reminders"
            className={`rounded-3xl border shadow-[0_1px_6px_rgba(26,26,26,0.025)] p-5 sm:p-6 space-y-4 ${
              isColorful ? 'bg-[#EFF4FA] border-[#D4E1F0]' : 'bg-white border-[#E6E2D9]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-[#1A1A1A] flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#2C5178]" aria-hidden="true" />
                <span>Upcoming reminders</span>
              </h2>
              <button
                type="button"
                onClick={onOpenAddReminder}
                className="min-h-[36px] px-2.5 rounded-lg text-xs font-medium text-[#2C5178] hover:bg-[#E6EFF8] transition-colors whitespace-nowrap"
              >
                + Add
              </button>
            </div>

            {reminders.length === 0 ? (
              <p className="text-sm text-[#6E6D68]">No reminders scheduled yet.</p>
            ) : (
              <ul className="divide-y divide-[#E6E2D9]/80">
                {reminders.map((rem) => (
                  <li key={rem.id} className="py-3 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onEditReminder(rem)}
                      className="min-w-0 flex-1 text-left space-y-0.5 hover:opacity-80"
                    >
                      <p
                        className={`text-sm font-medium truncate ${
                          rem.enabled ? 'text-[#1A1A1A]' : 'text-[#8C8A82] line-through'
                        }`}
                      >
                        {rem.title}
                      </p>
                      <p className="text-xs text-[#6E6D68] flex items-center gap-1.5 tabular-nums">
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
                        rem.enabled ? 'bg-[#2C5178]' : 'bg-[#D6D1C7]'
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

          <section
            aria-label="Discover resources"
            className={`rounded-3xl border shadow-[0_1px_6px_rgba(26,26,26,0.025)] p-5 sm:p-6 space-y-4 ${
              isColorful ? 'bg-[#F8F3E9] border-[#E7DAC3]' : 'bg-white border-[#E6E2D9]'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-0.5">
                <h2 className="font-display text-base font-semibold text-[#1A1A1A]">Discover</h2>
                <p className="text-xs text-[#6E6D68]">
                  Selected around your interests
                  {onboarding.primaryInterests.length > 0
                    ? ` · ${onboarding.primaryInterests.slice(0, 2).join(', ')}`
                    : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateMoreSection('tools')}
                className="text-xs font-medium text-[#4F4186] hover:underline whitespace-nowrap shrink-0"
              >
                All tools
              </button>
            </div>

            <ul className="divide-y divide-[#E6E2D9]/80">
              {discoverList.map((item) => {
                const safeHref = isValidExternalUrl(item.url) ? item.url : '#';
                return (
                  <li key={item.id} className="py-3 first:pt-1 last:pb-1">
                    <a
                      href={safeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group block space-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4F4186] rounded-lg"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm font-medium text-[#1A1A1A] group-hover:text-[#4F4186] transition-colors">
                          {item.title}
                        </span>
                        <ArrowUpRight
                          className="w-4 h-4 text-[#8C8A82] group-hover:text-[#4F4186] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                      </div>
                      <p className="text-xs text-[#6E6D68]">
                        {item.source} · {item.readTime}
                      </p>
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>

          <section
            aria-label="Quick games"
            className="bg-white rounded-3xl border border-[#E6E2D9] shadow-[0_1px_6px_rgba(26,26,26,0.025)] p-5 sm:p-6 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="space-y-0.5">
                <h2 className="font-display text-base font-semibold text-[#1A1A1A]">
                  Quick reset games
                </h2>
                <p className="text-xs text-[#6E6D68]">Short focus resets with personal bests</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateMoreSection('games')}
                className="text-xs font-medium text-[#4F4186] hover:underline whitespace-nowrap"
              >
                Open arcade
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => onNavigateMoreSection('games')}
                className="p-3.5 rounded-2xl bg-[#ECE8F8]/70 hover:bg-[#ECE8F8] text-left transition-colors space-y-0.5"
              >
                <p className="text-sm font-semibold text-[#1A1A1A]">Memory Match</p>
                <p className="text-xs text-[#575652]">Visual recall</p>
              </button>
              <button
                type="button"
                onClick={() => onNavigateMoreSection('games')}
                className="p-3.5 rounded-2xl bg-[#E6EFF8]/80 hover:bg-[#E6EFF8] text-left transition-colors space-y-0.5"
              >
                <p className="text-sm font-semibold text-[#1A1A1A]">Pattern Recall</p>
                <p className="text-xs text-[#575652]">Sequence focus</p>
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
