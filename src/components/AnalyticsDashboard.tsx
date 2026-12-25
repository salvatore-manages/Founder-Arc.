import { useMemo } from 'react';
import { Award, BookOpen, CheckCircle2, Clock, Target, Trophy } from 'lucide-react';
import { WorkspaceData } from '../types/founder';
import { computeAnalyticsOverview } from '../utils/insightsLogic';

interface AnalyticsDashboardProps {
  workspace: WorkspaceData;
}

export function AnalyticsDashboard({ workspace }: AnalyticsDashboardProps) {
  const { activities, goals, achievements, gameScores } = workspace;

  const overview = useMemo(
    () => computeAnalyticsOverview(activities, goals, achievements, gameScores),
    [activities, goals, achievements, gameScores]
  );

  const maxWeekly = Math.max(1, ...overview.weeklySeries.map((w) => Math.max(w.completed, w.planned)));
  const maxMonthly = Math.max(
    1,
    ...overview.monthlySeries.map((m) => Math.max(m.completed, m.planned))
  );

  return (
    <div className="space-y-6">
      {/* Honest historical baseline note */}
      <div className="rounded-2xl bg-[#F4F1EA] px-4 py-3 text-xs text-[#575652]">
        {overview.hasHistoricalData ? (
          <span>
            Metrics calculated from your saved records starting{' '}
            <span className="font-mono font-medium text-[#1A1A1A]">
              {overview.earliestRecordDate}
            </span>
            . Quiet stretches show zero activity — missing earlier history is never estimated.
          </span>
        ) : (
          <span>
            No historical records have been saved yet. Complete activities, goals, or learning
            sessions to see personal analytics populate automatically.
          </span>
        )}
      </div>

      {/* Primary KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Core analytics">
        <div className="bg-white rounded-3xl border border-[#E6E2D9] p-5 space-y-2">
          <div className="flex items-center justify-between text-[#575652]">
            <span className="text-xs">Completed</span>
            <CheckCircle2 className="w-4 h-4 text-[#2D583A]" aria-hidden="true" />
          </div>
          <p className="font-mono text-3xl font-medium tabular-nums text-[#1A1A1A]">
            {overview.activitiesCompleted}
          </p>
          <p className="text-xs text-[#6E6D68] tabular-nums">
            {overview.totalActivities} total recorded
          </p>
        </div>

        <div className="bg-white rounded-3xl border border-[#E6E2D9] p-5 space-y-2">
          <div className="flex items-center justify-between text-[#575652]">
            <span className="text-xs">Pending</span>
            <Clock className="w-4 h-4 text-[#6E5329]" aria-hidden="true" />
          </div>
          <p className="font-mono text-3xl font-medium tabular-nums text-[#1A1A1A]">
            {overview.activitiesPending}
          </p>
          <p className="text-xs text-[#6E6D68]">Open planned activities</p>
        </div>

        <div className="bg-white rounded-3xl border border-[#E6E2D9] p-5 space-y-2">
          <div className="flex items-center justify-between text-[#575652]">
            <span className="text-xs">Goal completion</span>
            <Target className="w-4 h-4 text-[#4F4186]" aria-hidden="true" />
          </div>
          <p className="font-mono text-3xl font-medium tabular-nums text-[#1A1A1A]">
            {overview.goalCompletionRate !== null ? `${overview.goalCompletionRate}%` : '—'}
          </p>
          <p className="text-xs text-[#6E6D68] tabular-nums">
            {overview.totalGoals === 0
              ? 'No goals added yet'
              : `${overview.completedGoals} done · ${overview.activeGoals} active`}
          </p>
        </div>

        <div className="bg-white rounded-3xl border border-[#E6E2D9] p-5 space-y-2">
          <div className="flex items-center justify-between text-[#575652]">
            <span className="text-xs">Learning rhythm</span>
            <BookOpen className="w-4 h-4 text-[#2C5178]" aria-hidden="true" />
          </div>
          <p className="font-mono text-3xl font-medium tabular-nums text-[#1A1A1A]">
            {overview.learningConsistencyPct !== null ? `${overview.learningConsistencyPct}%` : '—'}
          </p>
          <p className="text-xs text-[#6E6D68] tabular-nums">
            {overview.learningActiveDaysLast30} learning days (last 30d)
          </p>
        </div>
      </section>

      {/* Weekly & Monthly Activity Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="bg-white rounded-3xl border border-[#E6E2D9] p-5 sm:p-6 space-y-5">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-[#1A1A1A]">Weekly activity</h2>
            <p className="text-xs text-[#6E6D68]">Last 8 weeks · Completed vs planned</p>
          </div>
          <div className="grid grid-cols-8 gap-2 items-end h-40 pt-2">
            {overview.weeklySeries.map((wk) => {
              const plannedPct = wk.planned > 0 ? Math.max(10, Math.round((wk.planned / maxWeekly) * 100)) : 4;
              const completedPct =
                wk.completed > 0 ? Math.max(10, Math.round((wk.completed / maxWeekly) * 100)) : 0;
              return (
                <div
                  key={wk.startDate}
                  title={`Week of ${wk.label}: ${wk.completed} completed / ${wk.planned} planned`}
                  className="flex flex-col items-center gap-1.5 h-full justify-end"
                >
                  <span className="font-mono text-[10px] text-[#575652] tabular-nums">
                    {wk.hasRecords ? wk.completed : ''}
                  </span>
                  <div className="relative w-full h-28 flex items-end justify-center">
                    <div
                      className={`w-full max-w-[26px] rounded-t-md transition-all duration-300 ${
                        wk.hasRecords ? 'bg-[#E6E2D9]' : 'bg-[#F4F1EA]'
                      }`}
                      style={{ height: `${plannedPct}%` }}
                    />
                    {completedPct > 0 && (
                      <div
                        className="absolute bottom-0 w-full max-w-[26px] rounded-t-md bg-[#4F4186] transition-all duration-300"
                        style={{ height: `${completedPct}%` }}
                      />
                    )}
                  </div>
                  <span className="font-mono text-[10px] text-[#6E6D68] whitespace-nowrap">
                    {wk.label.split(' ')[1] ?? wk.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="bg-white rounded-3xl border border-[#E6E2D9] p-5 sm:p-6 space-y-5">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-[#1A1A1A]">Monthly activity</h2>
            <p className="text-xs text-[#6E6D68]">Rolling 12 months · Completed totals</p>
          </div>
          <div className="grid grid-cols-12 gap-1.5 items-end h-40 pt-2">
            {overview.monthlySeries.map((mo) => {
              const plannedPct = mo.planned > 0 ? Math.max(10, Math.round((mo.planned / maxMonthly) * 100)) : 4;
              const completedPct =
                mo.completed > 0 ? Math.max(10, Math.round((mo.completed / maxMonthly) * 100)) : 0;
              return (
                <div
                  key={mo.monthKey}
                  title={`${mo.label}: ${mo.completed} completed / ${mo.planned} planned`}
                  className="flex flex-col items-center gap-1.5 h-full justify-end"
                >
                  <span className="font-mono text-[10px] text-[#575652] tabular-nums">
                    {mo.completed > 0 ? mo.completed : ''}
                  </span>
                  <div className="relative w-full h-28 flex items-end justify-center">
                    <div
                      className={`w-full rounded-t-md transition-all duration-300 ${
                        mo.hasRecords ? 'bg-[#E6E2D9]' : 'bg-[#F4F1EA]'
                      }`}
                      style={{ height: `${plannedPct}%` }}
                    />
                    {completedPct > 0 && (
                      <div
                        className="absolute bottom-0 w-full rounded-t-md bg-[#2C5178] transition-all duration-300"
                        style={{ height: `${completedPct}%` }}
                      />
                    )}
                  </div>
                  <span className="font-mono text-[10px] text-[#6E6D68]">
                    {mo.label.slice(0, 1)}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Personal Best Records & Achievement History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-5 bg-white rounded-3xl border border-[#E6E2D9] p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-[#6E5329]" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-[#1A1A1A]">Personal bests</h2>
          </div>

          <dl className="divide-y divide-[#EFECE4] text-sm">
            <div className="py-3 flex items-center justify-between gap-3">
              <dt className="text-[#575652]">Longest active streak</dt>
              <dd className="font-mono font-medium text-[#1A1A1A] tabular-nums">
                {overview.longestStreakDays} {overview.longestStreakDays === 1 ? 'day' : 'days'}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-3">
              <dt className="text-[#575652]">Most completed in a day</dt>
              <dd className="text-right font-mono font-medium text-[#1A1A1A] tabular-nums">
                {overview.bestDay ? (
                  <>
                    <span>{overview.bestDay.completed}</span>
                    <span className="block text-[11px] font-normal text-[#6E6D68]">
                      {overview.bestDay.date}
                    </span>
                  </>
                ) : (
                  <span className="text-[#6E6D68] font-normal">No data yet</span>
                )}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-3">
              <dt className="text-[#575652]">Most completed in a week</dt>
              <dd className="text-right font-mono font-medium text-[#1A1A1A] tabular-nums">
                {overview.bestWeek ? (
                  <>
                    <span>{overview.bestWeek.completed}</span>
                    <span className="block text-[11px] font-normal text-[#6E6D68]">
                      {overview.bestWeek.label}
                    </span>
                  </>
                ) : (
                  <span className="text-[#6E6D68] font-normal">No data yet</span>
                )}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-3">
              <dt className="text-[#575652]">Memory Match high score</dt>
              <dd className="font-mono font-medium text-[#1A1A1A] tabular-nums">
                {overview.bestGameScores.memory_match ?? (
                  <span className="text-[#6E6D68] font-normal">Not played</span>
                )}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-3">
              <dt className="text-[#575652]">Pattern Recognition high score</dt>
              <dd className="font-mono font-medium text-[#1A1A1A] tabular-nums">
                {overview.bestGameScores.pattern_recognition ?? (
                  <span className="text-[#6E6D68] font-normal">Not played</span>
                )}
              </dd>
            </div>
          </dl>
        </section>

        <section className="lg:col-span-7 bg-white rounded-3xl border border-[#E6E2D9] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-[#1A1A1A] flex items-center gap-2">
              <Award className="w-4 h-4 text-[#6E5329]" aria-hidden="true" />
              <span>Achievement history</span>
            </h2>
            <span className="font-mono text-xs text-[#6E6D68] tabular-nums">
              {achievements.length} total
            </span>
          </div>

          {achievements.length === 0 ? (
            <p className="text-sm text-[#6E6D68] py-4">
              Your completed goals and recorded wins will appear chronologically here.
            </p>
          ) : (
            <ul className="divide-y divide-[#EFECE4]">
              {achievements.slice(0, 12).map((ach) => (
                <li key={ach.id} className="py-3 flex items-start justify-between gap-4">
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm font-medium text-[#1A1A1A]">{ach.title}</p>
                    {ach.description && (
                      <p className="text-xs text-[#6E6D68]">{ach.description}</p>
                    )}
                  </div>
                  <span className="font-mono text-xs text-[#6E6D68] tabular-nums shrink-0">
                    {ach.achievedOn}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
