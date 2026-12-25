import {
  AchievementRecord,
  ActivityRecord,
  DiscoverResource,
  GraphRange,
  InterestOption,
  OnboardingAnswers,
} from '../types/founder';

export const TOTAL_ONBOARDING_STEPS = 10;

export interface StepValidationResult {
  valid: boolean;
  error?: string;
}

export interface ProgressBucket {
  date: string; // YYYY-MM-DD
  label: string;
  shortWeekday: string;
  dayNumber: string;
  completedCount: number;
  plannedCount: number;
  totalMinutes: number;
}

export interface DailySummaryMetrics {
  completedToday: number;
  pendingToday: number;
  totalCompletedAllTime: number;
  achievementsCount: number;
  completionRateToday: number; // 0..100
  activeStreakDays: number;
}

/**
 * Formats a Date into a local YYYY-MM-DD key so day buckets match the user's calendar.
 */
export function formatLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function extractFirstName(fullName: string, email?: string): string {
  const trimmed = fullName.trim();
  if (trimmed.length > 0) {
    return trimmed.split(/\s+/)[0];
  }
  if (email && email.includes('@')) {
    const local = email.split('@')[0].replace(/[._-]+/g, ' ').trim();
    if (local.length > 0) {
      const first = local.split(/\s+/)[0];
      return first.charAt(0).toUpperCase() + first.slice(1);
    }
  }
  return 'Builder';
}

export function formatReadableDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatTime12Hour(hhmm: string): string {
  const match = /^(\d{2}):(\d{2})$/.exec(hhmm.trim());
  if (!match) return hhmm;
  const hour24 = Number(match[1]);
  const minutes = match[2];
  if (Number.isNaN(hour24) || hour24 < 0 || hour24 > 23) return hhmm;
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${minutes} ${period}`;
}

/**
 * Validates a single step (1..10) of the onboarding survey.
 */
export function validateOnboardingStep(
  step: number,
  answers: OnboardingAnswers
): StepValidationResult {
  switch (step) {
    case 1:
      if (!answers.roleDescription) {
        return { valid: false, error: 'Please select the option that best describes you.' };
      }
      return { valid: true };
    case 2:
      if (answers.primaryInterests.length === 0) {
        return { valid: false, error: 'Select at least one area of interest to continue.' };
      }
      return { valid: true };
    case 3:
      if (answers.currentlyBuilding.trim().length < 3) {
        return {
          valid: false,
          error: 'Share a short note about what you are currently building or learning.',
        };
      }
      return { valid: true };
    case 4: {
      const nonEmptyGoals = answers.biggestGoals.map((g) => g.trim()).filter(Boolean);
      if (nonEmptyGoals.length === 0) {
        return { valid: false, error: 'Enter at least one primary goal (up to three).' };
      }
      return { valid: true };
    }
    case 5:
      if (!answers.biggestChallenge) {
        return { valid: false, error: 'Select your biggest challenge right now.' };
      }
      return { valid: true };
    case 6:
      if (!answers.typicalDay) {
        return { valid: false, error: 'Select the rhythm that best matches your typical day.' };
      }
      return { valid: true };
    case 7:
      if (!/^\d{2}:\d{2}$/.test(answers.dailyReminderTime)) {
        return { valid: false, error: 'Choose a valid reminder time (HH:MM).' };
      }
      return { valid: true };
    case 8:
      if (answers.trackingFocus.length === 0) {
        return { valid: false, error: 'Pick at least one area you would like to track.' };
      }
      return { valid: true };
    case 9:
      if (!answers.dashboardPreference) {
        return { valid: false, error: 'Choose a dashboard layout preference.' };
      }
      return { valid: true };
    case 10:
      // Optional open feedback note
      return { valid: true };
    default:
      return { valid: false, error: 'Invalid onboarding step.' };
  }
}

export function validateAllOnboardingSteps(answers: OnboardingAnswers): {
  valid: boolean;
  firstInvalidStep?: number;
  error?: string;
} {
  for (let step = 1; step <= TOTAL_ONBOARDING_STEPS; step += 1) {
    const result = validateOnboardingStep(step, answers);
    if (!result.valid) {
      return { valid: false, firstInvalidStep: step, error: result.error };
    }
  }
  return { valid: true };
}

const VALID_GRAPH_RANGES: GraphRange[] = ['7d', '14d', '30d', '12w', '12m', 'yearly'];

export function normalizeGraphRange(raw: unknown): GraphRange {
  if (typeof raw === 'string' && VALID_GRAPH_RANGES.includes(raw as GraphRange)) {
    return raw as GraphRange;
  }
  return '14d';
}

export function getGraphGranularity(range: GraphRange): 'daily' | 'weekly' | 'monthly' | 'yearly' {
  switch (range) {
    case '12w':
      return 'weekly';
    case '12m':
      return 'monthly';
    case 'yearly':
      return 'yearly';
    default:
      return 'daily';
  }
}

export function getRangeUnitLabel(range: GraphRange): string {
  switch (range) {
    case '12w':
      return 'week';
    case '12m':
      return 'month';
    case 'yearly':
      return 'year';
    default:
      return 'day';
  }
}

export function getRangeDays(range: GraphRange): number {
  switch (range) {
    case '7d':
      return 7;
    case '14d':
      return 14;
    case '30d':
      return 30;
    case '12w':
      return 84;
    case '12m':
      return 365;
    case 'yearly':
      return 365 * 5;
  }
}

function getIsoWeekStart(d: Date): Date {
  const base = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = base.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  base.setDate(base.getDate() + diff);
  return base;
}

/**
 * Builds truthful calendar buckets (daily, weekly, monthly, or yearly)
 * from real ActivityRecord entries only. Never fabricates historical completions.
 */
export function buildProgressBuckets(
  activities: ActivityRecord[],
  range: GraphRange,
  referenceDate: Date = new Date()
): ProgressBucket[] {
  if (range === '12w') {
    const byWeek = new Map<string, { completed: number; planned: number; minutes: number }>();
    for (const act of activities) {
      const [y, m, d] = act.activityDate.split('-').map(Number);
      if (!y || !m || !d) continue;
      const ws = getIsoWeekStart(new Date(y, m - 1, d));
      const key = formatLocalDateKey(ws);
      const curr = byWeek.get(key) ?? { completed: 0, planned: 0, minutes: 0 };
      curr.planned += 1;
      if (act.completed) {
        curr.completed += 1;
        curr.minutes += act.durationMinutes ?? 0;
      }
      byWeek.set(key, curr);
    }

    const thisWeekStart = getIsoWeekStart(referenceDate);
    const buckets: ProgressBucket[] = [];
    for (let offset = 11; offset >= 0; offset -= 1) {
      const ws = new Date(thisWeekStart);
      ws.setDate(ws.getDate() - offset * 7);
      const key = formatLocalDateKey(ws);
      const entry = byWeek.get(key) ?? { completed: 0, planned: 0, minutes: 0 };
      buckets.push({
        date: key,
        label: ws.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        shortWeekday: 'W',
        dayNumber: String(ws.getDate()),
        completedCount: entry.completed,
        plannedCount: entry.planned,
        totalMinutes: entry.minutes,
      });
    }
    return buckets;
  }

  if (range === '12m') {
    const byMonth = new Map<string, { completed: number; planned: number; minutes: number }>();
    for (const act of activities) {
      const key = act.activityDate.slice(0, 7);
      if (!/^\d{4}-\d{2}$/.test(key)) continue;
      const curr = byMonth.get(key) ?? { completed: 0, planned: 0, minutes: 0 };
      curr.planned += 1;
      if (act.completed) {
        curr.completed += 1;
        curr.minutes += act.durationMinutes ?? 0;
      }
      byMonth.set(key, curr);
    }

    const buckets: ProgressBucket[] = [];
    for (let offset = 11; offset >= 0; offset -= 1) {
      const dt = new Date(referenceDate.getFullYear(), referenceDate.getMonth() - offset, 1);
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const entry = byMonth.get(key) ?? { completed: 0, planned: 0, minutes: 0 };
      buckets.push({
        date: `${key}-01`,
        label: dt.toLocaleDateString('en-US', { month: 'short' }),
        shortWeekday: 'M',
        dayNumber: String(dt.getMonth() + 1),
        completedCount: entry.completed,
        plannedCount: entry.planned,
        totalMinutes: entry.minutes,
      });
    }
    return buckets;
  }

  if (range === 'yearly') {
    const currentYear = referenceDate.getFullYear();
    const byYear = new Map<number, { completed: number; planned: number; minutes: number }>();
    let minYear = currentYear - 4;
    for (const act of activities) {
      const year = Number(act.activityDate.slice(0, 4));
      if (!year || Number.isNaN(year)) continue;
      if (year < minYear) minYear = year;
      const curr = byYear.get(year) ?? { completed: 0, planned: 0, minutes: 0 };
      curr.planned += 1;
      if (act.completed) {
        curr.completed += 1;
        curr.minutes += act.durationMinutes ?? 0;
      }
      byYear.set(year, curr);
    }
    const startYear = Math.max(currentYear - 4, minYear);
    const buckets: ProgressBucket[] = [];
    for (let y = startYear; y <= currentYear; y += 1) {
      const entry = byYear.get(y) ?? { completed: 0, planned: 0, minutes: 0 };
      buckets.push({
        date: `${y}-01-01`,
        label: String(y),
        shortWeekday: 'Y',
        dayNumber: String(y),
        completedCount: entry.completed,
        plannedCount: entry.planned,
        totalMinutes: entry.minutes,
      });
    }
    return buckets;
  }

  const days = getRangeDays(range);
  const byDate = new Map<string, { completed: number; planned: number; minutes: number }>();

  for (const act of activities) {
    const current = byDate.get(act.activityDate) ?? { completed: 0, planned: 0, minutes: 0 };
    current.planned += 1;
    if (act.completed) {
      current.completed += 1;
      current.minutes += act.durationMinutes ?? 0;
    }
    byDate.set(act.activityDate, current);
  }

  const buckets: ProgressBucket[] = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const d = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
    d.setDate(d.getDate() - offset);
    const key = formatLocalDateKey(d);
    const entry = byDate.get(key) ?? { completed: 0, planned: 0, minutes: 0 };
    buckets.push({
      date: key,
      label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      shortWeekday: d.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 1),
      dayNumber: String(d.getDate()),
      completedCount: entry.completed,
      plannedCount: entry.planned,
      totalMinutes: entry.minutes,
    });
  }

  return buckets;
}

export function computeActiveStreak(
  activities: ActivityRecord[],
  referenceDate: Date = new Date()
): number {
  const completedDates = new Set(
    activities.filter((a) => a.completed).map((a) => a.activityDate)
  );
  if (completedDates.size === 0) return 0;

  let streak = 0;
  const cursor = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );

  // If nothing completed today yet, start checking from yesterday so an ongoing streak stays visible.
  const todayKey = formatLocalDateKey(cursor);
  if (!completedDates.has(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (completedDates.has(formatLocalDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

export function computeDailySummary(
  activities: ActivityRecord[],
  achievements: AchievementRecord[],
  selectedDateKey: string,
  referenceDate: Date = new Date()
): DailySummaryMetrics {
  const forDay = activities.filter((a) => a.activityDate === selectedDateKey);
  const completedToday = forDay.filter((a) => a.completed).length;
  const pendingToday = forDay.filter((a) => !a.completed).length;
  const totalCompletedAllTime = activities.filter((a) => a.completed).length;
  const totalForDay = completedToday + pendingToday;
  const completionRateToday =
    totalForDay === 0 ? 0 : Math.round((completedToday / totalForDay) * 100);

  return {
    completedToday,
    pendingToday,
    totalCompletedAllTime,
    achievementsCount: achievements.length,
    completionRateToday,
    activeStreakDays: computeActiveStreak(activities, referenceDate),
  };
}

/**
 * Ranks discover resources by overlap with the user's selected primary interests.
 */
export function personalizeResources(
  resources: DiscoverResource[],
  userInterests: InterestOption[]
): DiscoverResource[] {
  if (userInterests.length === 0) return resources;
  const interestSet = new Set(userInterests);
  return [...resources].sort((a, b) => {
    const scoreA = a.interests.reduce((acc, item) => acc + (interestSet.has(item) ? 1 : 0), 0);
    const scoreB = b.interests.reduce((acc, item) => acc + (interestSet.has(item) ? 1 : 0), 0);
    return scoreB - scoreA;
  });
}

export function isValidExternalUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function buildWeekStrip(referenceDate: Date = new Date()): {
  dateKey: string;
  weekday: string;
  dayNumber: string;
  isToday: boolean;
}[] {
  const todayKey = formatLocalDateKey(referenceDate);
  const items: { dateKey: string; weekday: string; dayNumber: string; isToday: boolean }[] = [];
  for (let offset = -3; offset <= 3; offset += 1) {
    const d = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      referenceDate.getDate()
    );
    d.setDate(d.getDate() + offset);
    const dateKey = formatLocalDateKey(d);
    items.push({
      dateKey,
      weekday: d.toLocaleDateString('en-US', { weekday: 'short' }),
      dayNumber: String(d.getDate()),
      isToday: dateKey === todayKey,
    });
  }
  return items;
}

export function getGreetingContextLine(answers: OnboardingAnswers): string {
  const parts: string[] = [];
  if (answers.roleDescription) parts.push(answers.roleDescription);
  if (answers.typicalDay) parts.push(answers.typicalDay);
  if (answers.biggestChallenge) parts.push(`Focusing on ${answers.biggestChallenge.toLowerCase()}`);
  return parts.join(' · ');
}
