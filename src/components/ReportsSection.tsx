import { useMemo, useState } from 'react';
import { Award, Check, Clock, Flag, Users } from 'lucide-react';
import { WorkspaceData } from '../types/founder';
import { formatTime12Hour } from '../utils/founderLogic';
import {
  buildAllComparisons,
  buildWeeklyRecap,
  buildYearlyRecap,
} from '../utils/insightsLogic';

interface ReportsSectionProps {
  section: 'history' | 'weekly' | 'monthly' | 'yearly' | 'comparison';
  workspace: WorkspaceData;
  onToggleBenchmarking?: () => void;
}

function DeltaLabel({ delta, unit }: { delta: number | null; unit: string }) {
  if (delta === null) {
    return <span className="text-xs text-[#6E6D68]">No prior baseline yet</span>;
  }
  if (delta === 0) {
    return <span className="text-xs text-[#575652] tabular-nums">Same as prior period</span>;
  }
  const labelUnit = unit === 'items' && Math.abs(delta) === 1 ? 'item' : unit;
  return (
    <span className="text-xs text-[#4F4186] font-medium tabular-nums">
      {delta > 0 ? `+${delta}` : delta} {labelUnit} vs prior
    </span>
  );
}

export function ReportsSection({
  section,
  workspace,
  onToggleBenchmarking,
}: ReportsSectionProps) {
  const { activities, goals, achievements, preferences } = workspace;
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'open'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const comparisons = useMemo(
    () => buildAllComparisons(activities, achievements),
    [activities, achievements]
  );

  const weeklyRecap = useMemo(
    () => buildWeeklyRecap(activities, goals, achievements),
    [activities, goals, achievements]
  );

  const currentYear = new Date().getFullYear();
  const yearlyRecap = useMemo(
    () => buildYearlyRecap(activities, goals, achievements, currentYear),
    [activities, goals, achievements, currentYear]
  );

  const categories = useMemo(() => {
    const s = new Set<string>();
    activities.forEach((a) => s.add(a.category));
    return Array.from(s).sort();
  }, [activities]);

  const filteredHistory = useMemo(
    () =>
      activities
        .filter((a) => {
          if (statusFilter === 'completed' && !a.completed) return false;
          if (statusFilter === 'open' && a.completed) return false;
          if (categoryFilter !== 'all' && a.category !== categoryFilter) return false;
          return true;
        })
        .sort(
          (a, b) =>
            b.activityDate.localeCompare(a.activityDate) ||
            (b.activityTime ?? '').localeCompare(a.activityTime ?? '')
        ),
    [activities, statusFilter, categoryFilter]
  );

  if (section === 'history') {
    return (
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="inline-flex p-1 rounded-xl bg-[#EFECE4] self-start">
            {(['all', 'completed', 'open'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-medium capitalize ${
                  statusFilter === st ? 'bg-white text-[#1A1A1A]' : 'text-[#575652]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
          {categories.length > 0 && (
            <select
              aria-label="Filter history by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="min-h-[40px] px-3 rounded-xl border border-[#DDD8CE] bg-white text-xs text-[#1A1A1A]"
            >
              <option value="all">All categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="bg-white rounded-3xl border border-[#E6E2D9] overflow-hidden">
          {filteredHistory.length === 0 ? (
            <p className="p-8 text-sm text-[#6E6D68] text-center">
              No recorded activities match this filter yet.
            </p>
          ) : (
            <ul className="divide-y divide-[#EFECE4]">
              {filteredHistory.map((act) => (
                <li
                  key={act.id}
                  className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                        act.completed
                          ? 'bg-[#2D583A] border-[#2D583A] text-white'
                          : 'bg-[#FAF8F4] border-[#CBC5B8]'
                      }`}
                    >
                      {act.completed && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#1A1A1A] truncate">{act.title}</p>
                      <p className="text-xs text-[#6E6D68]">
                        {act.category} · {act.completed ? 'Completed' : 'Open'}
                        {act.priority === 'high' ? ' · High priority' : ''}
                        {act.isMilestone ? ' · Milestone' : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-[#575652] font-mono tabular-nums pl-8 sm:pl-0 shrink-0">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{act.activityDate}</span>
                    {act.activityTime && <span>· {formatTime12Hour(act.activityTime)}</span>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    );
  }

  if (section === 'weekly') {
    return (
      <section className="space-y-5">
        <div className="bg-white rounded-3xl border border-[#E6E2D9] p-6 space-y-5">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-semibold text-[#1A1A1A]">Weekly Recap</h2>
            <p className="text-xs text-[#6E6D68] font-mono tabular-nums">
              {weeklyRecap.startDate} to {weeklyRecap.endDate}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 pt-3 border-t border-[#EFECE4]">
            <div>
              <p className="text-xs text-[#6E6D68]">Completed</p>
              <p className="font-mono text-2xl font-medium tabular-nums mt-1">
                {weeklyRecap.activitiesCompleted}
              </p>
              <DeltaLabel delta={weeklyRecap.completedDelta} unit="items" />
            </div>
            <div>
              <p className="text-xs text-[#6E6D68]">Outstanding</p>
              <p className="font-mono text-2xl font-medium tabular-nums mt-1">
                {weeklyRecap.outstandingActivities}
              </p>
              <p className="text-xs text-[#6E6D68]">Still open this week</p>
            </div>
            <div>
              <p className="text-xs text-[#6E6D68]">Goals progressed</p>
              <p className="font-mono text-2xl font-medium tabular-nums mt-1">
                {weeklyRecap.goalsProgressed}
              </p>
              <p className="text-xs text-[#6E6D68]">Linked or completed</p>
            </div>
            <div>
              <p className="text-xs text-[#6E6D68]">Achievements</p>
              <p className="font-mono text-2xl font-medium tabular-nums mt-1">
                {weeklyRecap.achievements.length}
              </p>
              <p className="text-xs text-[#6E6D68]">Logged this week</p>
            </div>
            <div>
              <p className="text-xs text-[#6E6D68]">Active days</p>
              <p className="font-mono text-2xl font-medium tabular-nums mt-1">
                {weeklyRecap.activeDays}
              </p>
              <p className="text-xs text-[#6E6D68]">Out of 7 days</p>
            </div>
            <div>
              <p className="text-xs text-[#6E6D68]">Focus minutes</p>
              <p className="font-mono text-2xl font-medium tabular-nums mt-1">
                {weeklyRecap.totalMinutes}
              </p>
              <p className="text-xs text-[#6E6D68]">Recorded duration</p>
            </div>
          </div>

          <div className="pt-4 border-t border-[#EFECE4] grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2.5">
              <h3 className="font-display text-sm font-semibold text-[#1A1A1A]">
                Most active categories
              </h3>
              {weeklyRecap.mostActiveCategories.length === 0 ? (
                <p className="text-xs text-[#6E6D68]">
                  Complete an activity this week to see your top categories here.
                </p>
              ) : (
                <ul className="space-y-2">
                  {weeklyRecap.mostActiveCategories.map((cat) => (
                    <li
                      key={cat.category}
                      className="flex items-center justify-between text-sm py-1.5 border-b border-[#F4F1EA] last:border-0"
                    >
                      <span className="text-[#1A1A1A]">{cat.category}</span>
                      <span className="font-mono text-xs text-[#4F4186] tabular-nums">
                        {cat.count} completed
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="space-y-2.5">
              <h3 className="font-display text-sm font-semibold text-[#1A1A1A]">
                Weekly achievements
              </h3>
              {weeklyRecap.achievements.length === 0 ? (
                <p className="text-xs text-[#6E6D68]">
                  No achievements recorded yet this week.
                </p>
              ) : (
                <ul className="space-y-2">
                  {weeklyRecap.achievements.map((ach) => (
                    <li key={ach.id} className="flex items-start justify-between gap-3 text-sm">
                      <span className="text-[#1A1A1A]">{ach.title}</span>
                      <span className="font-mono text-xs text-[#6E6D68] shrink-0">
                        {ach.achievedOn}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {!weeklyRecap.previousWeekHasRecords && (
            <p className="text-xs text-[#6E6D68] pt-2 border-t border-[#EFECE4]">
              No saved records exist for last week yet, so no comparison delta is shown.
            </p>
          )}
        </div>
      </section>
    );
  }

  if (section === 'monthly') {
    const mo = comparisons.month;
    const completedGoals = goals.filter((g) => g.status === 'completed').length;
    return (
      <section className="space-y-5">
        <div className="bg-white rounded-3xl border border-[#E6E2D9] p-6 space-y-5">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-semibold text-[#1A1A1A]">Monthly Report</h2>
            <p className="text-xs text-[#6E6D68]">{mo.explanation}</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 border-t border-[#EFECE4]">
            <div>
              <p className="text-xs text-[#6E6D68]">Activities completed</p>
              <p className="font-mono text-2xl font-medium tabular-nums mt-1">
                {mo.current.completed}
              </p>
              <DeltaLabel delta={mo.completedDelta} unit="items" />
            </div>
            <div>
              <p className="text-xs text-[#6E6D68]">Milestones reached</p>
              <p className="font-mono text-2xl font-medium tabular-nums mt-1">
                {mo.current.milestonesCompleted}
              </p>
              <p className="text-xs text-[#6E6D68]">This month</p>
            </div>
            <div>
              <p className="text-xs text-[#6E6D68]">Goals completed</p>
              <p className="font-mono text-2xl font-medium tabular-nums mt-1">
                {completedGoals}/{goals.length}
              </p>
              <p className="text-xs text-[#6E6D68]">All tracked goals</p>
            </div>
            <div>
              <p className="text-xs text-[#6E6D68]">Top focus area</p>
              <p className="font-display text-lg font-semibold mt-1">
                {mo.current.topCategory ?? 'No data yet'}
              </p>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (section === 'yearly') {
    const yr = comparisons.year;
    const maxCompleted = Math.max(1, ...yearlyRecap.monthHighlights.map((m) => m.completed));
    const activeMonths = yearlyRecap.monthHighlights.filter((m) => m.hasRecords);

    return (
      <section className="space-y-5">
        <div className="bg-white rounded-3xl border border-[#E6E2D9] p-6 space-y-6">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-semibold text-[#1A1A1A]">
              {currentYear} Yearly Recap
            </h2>
            <p className="text-xs text-[#6E6D68]">{yr.explanation}</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 border-t border-[#EFECE4]">
            <div>
              <p className="text-xs text-[#6E6D68]">Total activities</p>
              <p className="font-mono text-2xl font-medium tabular-nums mt-1">
                {yearlyRecap.totalActivities}
              </p>
              <p className="text-xs text-[#6E6D68] tabular-nums">
                {yearlyRecap.totalCompleted} completed
              </p>
            </div>
            <div>
              <p className="text-xs text-[#6E6D68]">Goals completed</p>
              <p className="font-mono text-2xl font-medium tabular-nums mt-1">
                {yearlyRecap.goalsCompleted}
              </p>
              <p className="text-xs text-[#6E6D68]">All tracked goals</p>
            </div>
            <div>
              <p className="text-xs text-[#6E6D68]">Major achievements</p>
              <p className="font-mono text-2xl font-medium tabular-nums mt-1">
                {yearlyRecap.majorAchievements.length}
              </p>
              <p className="text-xs text-[#6E6D68]">Recorded in {currentYear}</p>
            </div>
            <div>
              <p className="text-xs text-[#6E6D68]">Active days</p>
              <p className="font-mono text-2xl font-medium tabular-nums mt-1">
                {yr.current.activeDays}
              </p>
              <p className="text-xs text-[#6E6D68]">Unique days with completions</p>
            </div>
          </div>

          {!yearlyRecap.hasRecords ? (
            <p className="text-sm text-[#6E6D68] py-4">
              Your {currentYear} timeline will populate automatically as you record activities and
              achievements. No sample data is shown.
            </p>
          ) : (
            <>
              <div className="space-y-2">
                <h3 className="font-display text-sm font-semibold text-[#1A1A1A]">
                  Monthly activity overview
                </h3>
                <div className="grid grid-cols-12 gap-1.5 sm:gap-2 items-end h-36 pt-2">
                  {yearlyRecap.monthHighlights.map((m) => {
                    const heightPct =
                      m.completed > 0 ? Math.max(12, Math.round((m.completed / maxCompleted) * 100)) : 4;
                    return (
                      <div
                        key={m.label}
                        className="flex flex-col items-center gap-1.5 h-full justify-end"
                      >
                        <div
                          title={`${m.label}: ${m.completed} completed / ${m.planned} planned`}
                          className={`w-full rounded-t-md transition-all duration-300 ${
                            m.completed > 0 ? 'bg-[#7C6FB5]' : 'bg-[#EFECE4]'
                          }`}
                          style={{ height: `${heightPct}%` }}
                        />
                        <span className="text-[10px] font-mono text-[#6E6D68]">
                          {m.label.slice(0, 1)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-[#EFECE4]">
                <div className="space-y-2.5">
                  <h3 className="font-display text-sm font-semibold text-[#1A1A1A]">
                    Most explored interests
                  </h3>
                  {yearlyRecap.mostExploredInterests.length === 0 ? (
                    <p className="text-xs text-[#6E6D68]">No completed categories recorded yet.</p>
                  ) : (
                    <ul className="space-y-2">
                      {yearlyRecap.mostExploredInterests.map((item) => (
                        <li
                          key={item.label}
                          className="flex items-center justify-between text-sm py-1.5 border-b border-[#F4F1EA] last:border-0"
                        >
                          <span className="text-[#1A1A1A]">{item.label}</span>
                          <span className="font-mono text-xs text-[#4F4186] tabular-nums">
                            {item.count} completed
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="space-y-2.5">
                  <h3 className="font-display text-sm font-semibold text-[#1A1A1A]">
                    Personal milestones & achievements
                  </h3>
                  {yearlyRecap.personalMilestones.length === 0 ? (
                    <p className="text-xs text-[#6E6D68]">
                      Milestones and achievements recorded in {currentYear} appear here.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {yearlyRecap.personalMilestones.slice(0, 8).map((item) => (
                        <li key={item.id} className="flex items-start justify-between gap-3 text-sm">
                          <span className="flex items-center gap-2 min-w-0">
                            {item.kind === 'achievement' ? (
                              <Award className="w-3.5 h-3.5 text-[#6E5329] shrink-0" aria-hidden="true" />
                            ) : (
                              <Flag className="w-3.5 h-3.5 text-[#4F4186] shrink-0" aria-hidden="true" />
                            )}
                            <span className="truncate text-[#1A1A1A]">{item.title}</span>
                          </span>
                          <span className="font-mono text-xs text-[#6E6D68] shrink-0">
                            {item.date}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              {activeMonths.length > 0 && (
                <div className="pt-4 border-t border-[#EFECE4] space-y-3">
                  <h3 className="font-display text-sm font-semibold text-[#1A1A1A]">
                    Month-by-month highlights
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {activeMonths.map((m) => (
                      <div
                        key={m.label}
                        className="rounded-2xl bg-[#FAF8F4] border border-[#E6E2D9] p-4 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-sm font-semibold text-[#1A1A1A]">
                            {m.label} {currentYear}
                          </span>
                          <span className="font-mono text-xs text-[#4F4186] tabular-nums">
                            {m.completed} done
                          </span>
                        </div>
                        <p className="text-xs text-[#575652]">
                          {m.topCategory ? `Top: ${m.topCategory}` : `${m.planned} planned`}
                          {m.achievementsCount > 0
                            ? ` · ${m.achievementsCount} ${m.achievementsCount === 1 ? 'win' : 'wins'}`
                            : ''}
                          {m.milestones > 0
                            ? ` · ${m.milestones} ${m.milestones === 1 ? 'milestone' : 'milestones'}`
                            : ''}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    );
  }

  // Personal Comparison (4 personal pairs + optional anonymous community benchmarking)
  const items = [comparisons.day, comparisons.week, comparisons.month, comparisons.year];
  return (
    <div className="space-y-6">
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((comp) => (
          <div
            key={comp.title}
            className="bg-white rounded-3xl border border-[#E6E2D9] p-5 sm:p-6 space-y-4"
          >
            <div className="space-y-1">
              <h2 className="font-display text-lg font-semibold text-[#1A1A1A]">{comp.title}</h2>
              <p className="text-xs text-[#6E6D68] leading-relaxed">{comp.explanation}</p>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#EFECE4]">
              <div>
                <p className="text-xs text-[#6E6D68]">{comp.current.label}</p>
                <p className="font-mono text-2xl font-medium tabular-nums mt-0.5">
                  {comp.current.completed}
                </p>
                <p className="text-xs text-[#6E6D68] tabular-nums">{comp.current.totalMinutes} min</p>
              </div>
              <div>
                <p className="text-xs text-[#6E6D68]">{comp.previous.label}</p>
                <p className="font-mono text-2xl font-medium tabular-nums mt-0.5">
                  {comp.previous.hasRecords ? comp.previous.completed : '—'}
                </p>
                <p className="text-xs text-[#6E6D68] tabular-nums">
                  {comp.previous.hasRecords ? `${comp.previous.totalMinutes} min` : 'No data yet'}
                </p>
              </div>
            </div>
            <DeltaLabel delta={comp.completedDelta} unit="completed" />
          </div>
        ))}
      </section>

      {/* Optional Anonymous Community Comparison (off by default, no fabricated averages) */}
      <section className="bg-white rounded-3xl border border-[#E6E2D9] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1 max-w-xl">
            <h2 className="font-display text-lg font-semibold text-[#1A1A1A] flex items-center gap-2">
              <Users className="w-4 h-4 text-[#2C5178]" aria-hidden="true" />
              <span>Optional anonymous benchmarks</span>
            </h2>
            <p className="text-xs text-[#575652] leading-relaxed">
              Off by default with no public rankings. If enabled, only anonymized aggregate counts
              would ever be considered — your private goals, memos, activities, and personal details
              are never shared.
            </p>
          </div>
          {onToggleBenchmarking && (
            <button
              type="button"
              role="switch"
              aria-checked={preferences.benchmarkingOptIn}
              aria-label="Toggle optional anonymous benchmarking"
              onClick={onToggleBenchmarking}
              className={`w-12 h-7 rounded-full p-0.5 transition-colors shrink-0 self-start ${
                preferences.benchmarkingOptIn ? 'bg-[#2C5178]' : 'bg-[#D6D1C7]'
              }`}
            >
              <span
                className={`block w-6 h-6 rounded-full bg-white shadow-sm transition-transform ${
                  preferences.benchmarkingOptIn ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          )}
        </div>
        <div className="rounded-2xl bg-[#FAF8F4] border border-[#E6E2D9] p-4 text-xs text-[#6E6D68]">
          {preferences.benchmarkingOptIn
            ? 'Opt-in preference saved. Anonymous community benchmarks appear only after enough opted-in builders contribute aggregate totals — no estimated figures are displayed.'
            : 'Community benchmarking is currently off. Your comparisons focus exclusively on your own historical timeline.'}
        </div>
      </section>
    </div>
  );
}
