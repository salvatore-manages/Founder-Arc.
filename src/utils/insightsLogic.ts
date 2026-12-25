import {
  AchievementRecord,
  ActivityRecord,
  OnboardingAnswers,
  UserGoal,
} from '../types/founder';
import { formatLocalDateKey } from './founderLogic';

const LINKS_MARKER = '\n\n---\nReferences:\n';
const META_PREFIX = '<!--FA_META:';
const META_SUFFIX = '-->';

/**
 * Serializes pasted external URLs cleanly inside memos.content so no schema alteration is needed.
 */
export function serializeMemoContent(body: string, externalUrls: string[]): string {
  const cleanBody = body.trimEnd();
  const validUrls = externalUrls.map((u) => u.trim()).filter(Boolean);
  if (validUrls.length === 0) return cleanBody;
  return `${cleanBody}${LINKS_MARKER}${validUrls.map((u) => `- ${u}`).join('\n')}`;
}

export function parseMemoContent(raw: string): { body: string; externalUrls: string[] } {
  const idx = raw.indexOf(LINKS_MARKER);
  if (idx === -1) {
    return { body: raw, externalUrls: [] };
  }
  const body = raw.slice(0, idx).trimEnd();
  const linkLines = raw
    .slice(idx + LINKS_MARKER.length)
    .split('\n')
    .map((line) => line.replace(/^-\s*/, '').trim())
    .filter((u) => /^https?:\/\//i.test(u));
  return { body, externalUrls: linkLines };
}

/**
 * Stores lightweight duration/milestone metadata inside activities.description
 * while preserving human-readable notes.
 */
export function serializeActivityDescription(
  notes: string | undefined,
  durationMinutes: number | undefined,
  isMilestone: boolean | undefined
): string {
  const cleanNotes = (notes ?? '').trim();
  const meta: { durationMinutes?: number; isMilestone?: boolean } = {};
  if (typeof durationMinutes === 'number' && durationMinutes > 0) {
    meta.durationMinutes = Math.round(durationMinutes);
  }
  if (isMilestone) {
    meta.isMilestone = true;
  }
  if (Object.keys(meta).length === 0) return cleanNotes;
  return `${META_PREFIX}${JSON.stringify(meta)}${META_SUFFIX}${cleanNotes ? `\n${cleanNotes}` : ''}`;
}

export function parseActivityDescription(raw: string | null | undefined): {
  notes: string;
  durationMinutes?: number;
  isMilestone: boolean;
} {
  if (!raw) return { notes: '', isMilestone: false };
  if (raw.startsWith(META_PREFIX)) {
    const endIdx = raw.indexOf(META_SUFFIX);
    if (endIdx > META_PREFIX.length) {
      try {
        const jsonPart = raw.slice(META_PREFIX.length, endIdx);
        const parsed = JSON.parse(jsonPart) as {
          durationMinutes?: number;
          isMilestone?: boolean;
        };
        const rest = raw.slice(endIdx + META_SUFFIX.length).replace(/^\n/, '');
        return {
          notes: rest,
          durationMinutes:
            typeof parsed.durationMinutes === 'number' ? parsed.durationMinutes : undefined,
          isMilestone: Boolean(parsed.isMilestone),
        };
      } catch {
        return { notes: raw, isMilestone: false };
      }
    }
  }
  return { notes: raw, isMilestone: false };
}

export function encodeRecurrence(
  cadence: 'daily' | 'weekdays' | 'once',
  recurringDays: string[]
): string {
  if (cadence === 'once') return 'once';
  if (cadence === 'weekdays') return 'weekdays:Mon,Tue,Wed,Thu,Fri';
  if (recurringDays.length > 0 && recurringDays.length < 7) {
    return `custom:${recurringDays.join(',')}`;
  }
  return 'daily';
}

export function decodeRecurrence(raw: string | null | undefined): {
  cadence: 'daily' | 'weekdays' | 'once';
  recurringDays: string[];
} {
  if (!raw) return { cadence: 'daily', recurringDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] };
  if (raw === 'once') return { cadence: 'once', recurringDays: [] };
  if (raw.startsWith('weekdays')) {
    return { cadence: 'weekdays', recurringDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] };
  }
  if (raw.startsWith('custom:')) {
    const days = raw
      .slice('custom:'.length)
      .split(',')
      .map((d) => d.trim())
      .filter(Boolean);
    return { cadence: 'daily', recurringDays: days };
  }
  return { cadence: 'daily', recurringDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] };
}

export function buildPersonalizedReminderMessage(
  onboarding: OnboardingAnswers,
  goals: UserGoal[]
): string {
  const firstGoal = goals.find((g) => g.status === 'active')?.title;
  if (firstGoal && onboarding.biggestChallenge) {
    return `A quiet check-in on "${firstGoal}". Stay focused on ${onboarding.biggestChallenge.toLowerCase()} with one meaningful step today.`;
  }
  if (firstGoal) {
    return `Take a moment to move "${firstGoal}" forward today.`;
  }
  if (onboarding.currentlyBuilding) {
    return `Check in on your current focus: ${onboarding.currentlyBuilding}.`;
  }
  return 'Set one clear priority for today and record a quick note when you wrap up.';
}

export interface PeriodMetrics {
  label: string;
  startDate: string;
  endDate: string;
  planned: number;
  completed: number;
  milestonesCompleted: number;
  totalMinutes: number;
  achievementsCount: number;
  activeDays: number;
  hasRecords: boolean;
  topCategory: string | null;
}

export interface ComparisonSummary {
  title: string;
  current: PeriodMetrics;
  previous: PeriodMetrics;
  completedDelta: number | null; // null when previous has zero baseline records
  minutesDelta: number | null;
  explanation: string;
}

function summarizeRange(
  label: string,
  startDate: Date,
  endDate: Date,
  activities: ActivityRecord[],
  achievements: AchievementRecord[]
): PeriodMetrics {
  const startKey = formatLocalDateKey(startDate);
  const endKey = formatLocalDateKey(endDate);
  const inRange = activities.filter((a) => a.activityDate >= startKey && a.activityDate <= endKey);
  const completedItems = inRange.filter((a) => a.completed);
  const achInRange = achievements.filter((a) => a.achievedOn >= startKey && a.achievedOn <= endKey);

  const activeDateSet = new Set(completedItems.map((a) => a.activityDate));
  const categoryCounts = new Map<string, number>();
  for (const act of completedItems) {
    categoryCounts.set(act.category, (categoryCounts.get(act.category) ?? 0) + 1);
  }
  let topCategory: string | null = null;
  let topCount = 0;
  for (const [cat, count] of categoryCounts.entries()) {
    if (count > topCount) {
      topCategory = cat;
      topCount = count;
    }
  }

  return {
    label,
    startDate: startKey,
    endDate: endKey,
    planned: inRange.length,
    completed: completedItems.length,
    milestonesCompleted: completedItems.filter((a) => a.isMilestone).length,
    totalMinutes: completedItems.reduce((sum, a) => sum + (a.durationMinutes ?? 0), 0),
    achievementsCount: achInRange.length,
    activeDays: activeDateSet.size,
    hasRecords: inRange.length > 0 || achInRange.length > 0,
    topCategory,
  };
}

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function startOfIsoWeek(d: Date): Date {
  const base = startOfDay(d);
  const day = base.getDay(); // 0=Sun..6=Sat
  const diff = day === 0 ? -6 : 1 - day;
  base.setDate(base.getDate() + diff);
  return base;
}

export function buildAllComparisons(
  activities: ActivityRecord[],
  achievements: AchievementRecord[],
  ref: Date = new Date()
): {
  day: ComparisonSummary;
  week: ComparisonSummary;
  month: ComparisonSummary;
  year: ComparisonSummary;
} {
  // Day
  const today = startOfDay(ref);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const currentDay = summarizeRange('Today', today, today, activities, achievements);
  const previousDay = summarizeRange('Yesterday', yesterday, yesterday, activities, achievements);

  // Week (Mon-Sun)
  const thisWeekStart = startOfIsoWeek(ref);
  const thisWeekEnd = new Date(thisWeekStart);
  thisWeekEnd.setDate(thisWeekEnd.getDate() + 6);
  const lastWeekStart = new Date(thisWeekStart);
  lastWeekStart.setDate(lastWeekStart.getDate() - 7);
  const lastWeekEnd = new Date(thisWeekStart);
  lastWeekEnd.setDate(lastWeekEnd.getDate() - 1);

  const currentWeek = summarizeRange('This week', thisWeekStart, thisWeekEnd, activities, achievements);
  const previousWeek = summarizeRange('Last week', lastWeekStart, lastWeekEnd, activities, achievements);

  // Month
  const thisMonthStart = new Date(ref.getFullYear(), ref.getMonth(), 1);
  const thisMonthEnd = new Date(ref.getFullYear(), ref.getMonth() + 1, 0);
  const lastMonthStart = new Date(ref.getFullYear(), ref.getMonth() - 1, 1);
  const lastMonthEnd = new Date(ref.getFullYear(), ref.getMonth(), 0);

  const currentMonth = summarizeRange('This month', thisMonthStart, thisMonthEnd, activities, achievements);
  const previousMonth = summarizeRange('Last month', lastMonthStart, lastMonthEnd, activities, achievements);

  // Year
  const thisYearStart = new Date(ref.getFullYear(), 0, 1);
  const thisYearEnd = new Date(ref.getFullYear(), 11, 31);
  const lastYearStart = new Date(ref.getFullYear() - 1, 0, 1);
  const lastYearEnd = new Date(ref.getFullYear() - 1, 11, 31);

  const currentYear = summarizeRange(
    String(ref.getFullYear()),
    thisYearStart,
    thisYearEnd,
    activities,
    achievements
  );
  const previousYear = summarizeRange(
    String(ref.getFullYear() - 1),
    lastYearStart,
    lastYearEnd,
    activities,
    achievements
  );

  const toComparison = (
    title: string,
    current: PeriodMetrics,
    previous: PeriodMetrics,
    unitLabel: string
  ): ComparisonSummary => ({
    title,
    current,
    previous,
    completedDelta: previous.hasRecords ? current.completed - previous.completed : null,
    minutesDelta: previous.hasRecords ? current.totalMinutes - previous.totalMinutes : null,
    explanation: previous.hasRecords
      ? `Compares completed activities, focus minutes, active days, and achievements between ${current.label.toLowerCase()} and ${previous.label.toLowerCase()}.`
      : `No saved records exist for ${previous.label.toLowerCase()} yet, so no baseline delta is fabricated for this ${unitLabel}.`,
  });

  return {
    day: toComparison('Today vs yesterday', currentDay, previousDay, 'day'),
    week: toComparison('This week vs last week', currentWeek, previousWeek, 'week'),
    month: toComparison('This month vs last month', currentMonth, previousMonth, 'month'),
    year: toComparison('This year vs previous year', currentYear, previousYear, 'year'),
  };
}

export function buildMonthlyBreakdown(
  activities: ActivityRecord[],
  year: number
): { monthIndex: number; label: string; completed: number; planned: number }[] {
  const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const result = names.map((label, monthIndex) => ({
    monthIndex,
    label,
    completed: 0,
    planned: 0,
  }));
  const prefix = `${year}-`;
  for (const act of activities) {
    if (!act.activityDate.startsWith(prefix)) continue;
    const m = Number(act.activityDate.slice(5, 7)) - 1;
    if (m >= 0 && m < 12) {
      result[m].planned += 1;
      if (act.completed) result[m].completed += 1;
    }
  }
  return result;
}

export interface AnalyticsOverview {
  activitiesCompleted: number;
  activitiesPending: number;
  totalActivities: number;
  activeGoals: number;
  completedGoals: number;
  totalGoals: number;
  goalCompletionRate: number | null; // null when zero goals exist
  learningActivitiesCompleted: number;
  learningActiveDaysLast30: number;
  learningConsistencyPct: number | null; // null when no historical data
  longestStreakDays: number;
  bestDay: { date: string; completed: number } | null;
  bestWeek: { label: string; completed: number } | null;
  bestGameScores: { memory_match: number | null; pattern_recognition: number | null };
  earliestRecordDate: string | null;
  hasHistoricalData: boolean;
  weeklySeries: { label: string; startDate: string; completed: number; planned: number; hasRecords: boolean }[];
  monthlySeries: { label: string; monthKey: string; completed: number; planned: number; hasRecords: boolean }[];
}

export interface WeeklyRecapSummary {
  startDate: string;
  endDate: string;
  activitiesCompleted: number;
  outstandingActivities: number;
  goalsProgressed: number;
  achievements: AchievementRecord[];
  mostActiveCategories: { category: string; count: number }[];
  previousWeekCompleted: number;
  previousWeekHasRecords: boolean;
  completedDelta: number | null;
  totalMinutes: number;
  activeDays: number;
  hasRecords: boolean;
}

export interface YearlyMonthHighlight {
  monthIndex: number;
  label: string;
  completed: number;
  planned: number;
  milestones: number;
  achievementsCount: number;
  topCategory: string | null;
  hasRecords: boolean;
}

export interface YearlyRecapSummary {
  year: number;
  totalActivities: number;
  totalCompleted: number;
  goalsCompleted: number;
  majorAchievements: AchievementRecord[];
  mostExploredInterests: { label: string; count: number }[];
  personalMilestones: { id: string; title: string; date: string; kind: 'milestone' | 'achievement' }[];
  monthHighlights: YearlyMonthHighlight[];
  hasRecords: boolean;
}

function isLearningActivity(act: ActivityRecord): boolean {
  const cat = act.category.toLowerCase();
  return cat.includes('learn') || cat.includes('study') || cat.includes('research') || cat.includes('read');
}

export function computeLongestStreak(activities: ActivityRecord[]): number {
  const dates = Array.from(
    new Set(activities.filter((a) => a.completed).map((a) => a.activityDate))
  ).sort();
  if (dates.length === 0) return 0;

  let best = 1;
  let current = 1;
  for (let i = 1; i < dates.length; i += 1) {
    const prev = new Date(`${dates[i - 1]}T12:00:00`);
    const curr = new Date(`${dates[i]}T12:00:00`);
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) {
      current += 1;
      if (current > best) best = current;
    } else if (diffDays > 1) {
      current = 1;
    }
  }
  return best;
}

export function computeAnalyticsOverview(
  activities: ActivityRecord[],
  goals: UserGoal[],
  achievements: AchievementRecord[],
  gameScores: { gameKey: 'memory_match' | 'pattern_recognition'; score: number }[],
  ref: Date = new Date()
): AnalyticsOverview {
  const completedItems = activities.filter((a) => a.completed);
  const pendingItems = activities.filter((a) => !a.completed);
  const activeGoals = goals.filter((g) => g.status === 'active').length;
  const completedGoals = goals.filter((g) => g.status === 'completed').length;
  const totalGoals = goals.length;
  const goalCompletionRate = totalGoals === 0 ? null : Math.round((completedGoals / totalGoals) * 100);

  const allDates = [
    ...activities.map((a) => a.activityDate),
    ...achievements.map((a) => a.achievedOn),
  ]
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    .sort();
  const earliestRecordDate = allDates.length > 0 ? allDates[0] : null;
  const hasHistoricalData = earliestRecordDate !== null;

  // Learning consistency (last 30 days)
  const learningCompleted = completedItems.filter(isLearningActivity);
  const cutoff = startOfDay(ref);
  cutoff.setDate(cutoff.getDate() - 29);
  const cutoffKey = formatLocalDateKey(cutoff);
  const learningDates30 = new Set(
    learningCompleted.filter((a) => a.activityDate >= cutoffKey).map((a) => a.activityDate)
  );
  const learningActiveDaysLast30 = learningDates30.size;
  const learningConsistencyPct = !hasHistoricalData
    ? null
    : Math.round((learningActiveDaysLast30 / 30) * 100);

  // Best day
  const byDay = new Map<string, number>();
  for (const act of completedItems) {
    byDay.set(act.activityDate, (byDay.get(act.activityDate) ?? 0) + 1);
  }
  let bestDay: { date: string; completed: number } | null = null;
  for (const [date, completed] of byDay.entries()) {
    if (!bestDay || completed > bestDay.completed || (completed === bestDay.completed && date > bestDay.date)) {
      bestDay = { date, completed };
    }
  }

  // Best week
  const byWeek = new Map<string, number>();
  for (const act of completedItems) {
    const [y, m, d] = act.activityDate.split('-').map(Number);
    if (!y || !m || !d) continue;
    const ws = startOfIsoWeek(new Date(y, m - 1, d));
    const key = formatLocalDateKey(ws);
    byWeek.set(key, (byWeek.get(key) ?? 0) + 1);
  }
  let bestWeek: { label: string; completed: number } | null = null;
  for (const [key, completed] of byWeek.entries()) {
    if (!bestWeek || completed > bestWeek.completed) {
      const dt = new Date(`${key}T12:00:00`);
      const label = Number.isNaN(dt.getTime())
        ? key
        : dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      bestWeek = { label: `Week of ${label}`, completed };
    }
  }

  // Best game scores
  let memBest: number | null = null;
  let patBest: number | null = null;
  for (const s of gameScores) {
    if (s.gameKey === 'memory_match' && (memBest === null || s.score > memBest)) memBest = s.score;
    if (s.gameKey === 'pattern_recognition' && (patBest === null || s.score > patBest)) {
      patBest = s.score;
    }
  }

  // Last 8 weeks series
  const thisWeekStart = startOfIsoWeek(ref);
  const weeklySeries = [];
  for (let offset = 7; offset >= 0; offset -= 1) {
    const ws = new Date(thisWeekStart);
    ws.setDate(ws.getDate() - offset * 7);
    const we = new Date(ws);
    we.setDate(we.getDate() + 6);
    const startKey = formatLocalDateKey(ws);
    const endKey = formatLocalDateKey(we);
    const inRange = activities.filter((a) => a.activityDate >= startKey && a.activityDate <= endKey);
    weeklySeries.push({
      label: ws.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      startDate: startKey,
      completed: inRange.filter((a) => a.completed).length,
      planned: inRange.length,
      hasRecords: inRange.length > 0,
    });
  }

  // Last 12 months series
  const monthlySeries = [];
  for (let offset = 11; offset >= 0; offset -= 1) {
    const dt = new Date(ref.getFullYear(), ref.getMonth() - offset, 1);
    const monthKey = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    const inRange = activities.filter((a) => a.activityDate.startsWith(monthKey));
    monthlySeries.push({
      label: dt.toLocaleDateString('en-US', { month: 'short' }),
      monthKey,
      completed: inRange.filter((a) => a.completed).length,
      planned: inRange.length,
      hasRecords: inRange.length > 0,
    });
  }

  return {
    activitiesCompleted: completedItems.length,
    activitiesPending: pendingItems.length,
    totalActivities: activities.length,
    activeGoals,
    completedGoals,
    totalGoals,
    goalCompletionRate,
    learningActivitiesCompleted: learningCompleted.length,
    learningActiveDaysLast30,
    learningConsistencyPct,
    longestStreakDays: computeLongestStreak(activities),
    bestDay,
    bestWeek,
    bestGameScores: { memory_match: memBest, pattern_recognition: patBest },
    earliestRecordDate,
    hasHistoricalData,
    weeklySeries,
    monthlySeries,
  };
}

export function buildWeeklyRecap(
  activities: ActivityRecord[],
  goals: UserGoal[],
  achievements: AchievementRecord[],
  ref: Date = new Date()
): WeeklyRecapSummary {
  const thisWeekStart = startOfIsoWeek(ref);
  const thisWeekEnd = new Date(thisWeekStart);
  thisWeekEnd.setDate(thisWeekEnd.getDate() + 6);
  const lastWeekStart = new Date(thisWeekStart);
  lastWeekStart.setDate(lastWeekStart.getDate() - 7);
  const lastWeekEnd = new Date(thisWeekStart);
  lastWeekEnd.setDate(lastWeekEnd.getDate() - 1);

  const startKey = formatLocalDateKey(thisWeekStart);
  const endKey = formatLocalDateKey(thisWeekEnd);
  const prevStartKey = formatLocalDateKey(lastWeekStart);
  const prevEndKey = formatLocalDateKey(lastWeekEnd);

  const weekActivities = activities.filter(
    (a) => a.activityDate >= startKey && a.activityDate <= endKey
  );
  const completed = weekActivities.filter((a) => a.completed);
  const outstanding = weekActivities.filter((a) => !a.completed);
  const weekAchievements = achievements.filter(
    (a) => a.achievedOn >= startKey && a.achievedOn <= endKey
  );

  const progressedGoalIds = new Set<string>();
  for (const act of completed) {
    if (act.goalId) progressedGoalIds.add(act.goalId);
  }
  for (const g of goals) {
    if (
      g.status === 'completed' &&
      weekAchievements.some((a) => a.title.toLowerCase().includes(g.title.toLowerCase()))
    ) {
      progressedGoalIds.add(g.id);
    }
  }

  const categoryCounts = new Map<string, number>();
  for (const act of completed) {
    categoryCounts.set(act.category, (categoryCounts.get(act.category) ?? 0) + 1);
  }
  const mostActiveCategories = Array.from(categoryCounts.entries())
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);

  const prevWeekMetrics = summarizeRange(
    'Last week',
    lastWeekStart,
    lastWeekEnd,
    activities,
    achievements
  );
  const prevHasRecords = prevWeekMetrics.hasRecords || prevStartKey === prevEndKey;
  const activeDays = new Set(completed.map((a) => a.activityDate)).size;
  const totalMinutes = completed.reduce((sum, a) => sum + (a.durationMinutes ?? 0), 0);

  return {
    startDate: startKey,
    endDate: endKey,
    activitiesCompleted: completed.length,
    outstandingActivities: outstanding.length,
    goalsProgressed: progressedGoalIds.size,
    achievements: weekAchievements,
    mostActiveCategories,
    previousWeekCompleted: prevWeekMetrics.completed,
    previousWeekHasRecords: prevWeekMetrics.hasRecords && prevHasRecords,
    completedDelta: prevWeekMetrics.hasRecords ? completed.length - prevWeekMetrics.completed : null,
    totalMinutes,
    activeDays,
    hasRecords: weekActivities.length > 0 || weekAchievements.length > 0,
  };
}

export function buildYearlyRecap(
  activities: ActivityRecord[],
  goals: UserGoal[],
  achievements: AchievementRecord[],
  year: number
): YearlyRecapSummary {
  const prefix = `${year}-`;
  const yearActivities = activities.filter((a) => a.activityDate.startsWith(prefix));
  const yearCompleted = yearActivities.filter((a) => a.completed);
  const yearAchievements = achievements.filter((a) => a.achievedOn.startsWith(prefix));
  const goalsCompleted = goals.filter((g) => g.status === 'completed').length;

  const interestCounts = new Map<string, number>();
  for (const act of yearCompleted) {
    interestCounts.set(act.category, (interestCounts.get(act.category) ?? 0) + 1);
  }
  const mostExploredInterests = Array.from(interestCounts.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const personalMilestones = [
    ...yearCompleted
      .filter((a) => a.isMilestone)
      .map((a) => ({
        id: `ms-${a.id}`,
        title: a.title,
        date: a.activityDate,
        kind: 'milestone' as const,
      })),
    ...yearAchievements.map((a) => ({
      id: `ach-${a.id}`,
      title: a.title,
      date: a.achievedOn,
      kind: 'achievement' as const,
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthHighlights: YearlyMonthHighlight[] = names.map((label, monthIndex) => {
    const monthStr = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
    const inMonth = yearActivities.filter((a) => a.activityDate.startsWith(monthStr));
    const doneMonth = inMonth.filter((a) => a.completed);
    const achMonth = yearAchievements.filter((a) => a.achievedOn.startsWith(monthStr));
    const catMap = new Map<string, number>();
    for (const act of doneMonth) {
      catMap.set(act.category, (catMap.get(act.category) ?? 0) + 1);
    }
    let topCategory: string | null = null;
    let topCount = 0;
    for (const [cat, count] of catMap.entries()) {
      if (count > topCount) {
        topCategory = cat;
        topCount = count;
      }
    }
    return {
      monthIndex,
      label,
      completed: doneMonth.length,
      planned: inMonth.length,
      milestones: doneMonth.filter((a) => a.isMilestone).length,
      achievementsCount: achMonth.length,
      topCategory,
      hasRecords: inMonth.length > 0 || achMonth.length > 0,
    };
  });

  return {
    year,
    totalActivities: yearActivities.length,
    totalCompleted: yearCompleted.length,
    goalsCompleted,
    majorAchievements: yearAchievements,
    mostExploredInterests,
    personalMilestones,
    monthHighlights,
    hasRecords: yearActivities.length > 0 || yearAchievements.length > 0,
  };
}

export interface MemoryCard {
  id: string;
  pairKey: string;
  symbol: string;
  flipped: boolean;
  matched: boolean;
}

const MEMORY_SYMBOLS = ['Arc', 'Oak', 'Key', 'Pen', 'Sun', 'Map'];

export function createMemoryDeck(seed: number = Date.now()): MemoryCard[] {
  const items: MemoryCard[] = [];
  MEMORY_SYMBOLS.forEach((symbol) => {
    items.push({ id: `${symbol}-a`, pairKey: symbol, symbol, flipped: false, matched: false });
    items.push({ id: `${symbol}-b`, pairKey: symbol, symbol, flipped: false, matched: false });
  });
  // Deterministic Fisher-Yates shuffle using LCG
  let s = seed >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

export function scoreMemoryMatch(moves: number, durationSeconds: number): number {
  const base = 1000;
  const movePenalty = Math.max(0, moves - 6) * 40;
  const timePenalty = Math.max(0, durationSeconds - 15) * 3;
  return Math.max(100, base - movePenalty - timePenalty);
}

export function generatePatternSequence(length: number, seed: number = Date.now()): number[] {
  let s = seed >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const seq: number[] = [];
  for (let i = 0; i < length; i += 1) {
    seq.push(Math.floor(rand() * 4));
  }
  return seq;
}
