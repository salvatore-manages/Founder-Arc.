import { ActivityRecord, UserGoal } from '../types/founder';
import { formatLocalDateKey } from './founderLogic';

export type PetMood = 'thriving' | 'alive' | 'sleepy' | 'fading' | 'deceased';

export const PET_INACTIVITY_DEATH_DAYS = 14;
export const DEFAULT_PET_NAME = 'Mochi';

export interface PetStatus {
  mood: PetMood;
  vitality: number; // 0..100
  isAlive: boolean;
  isNewUser: boolean;
  daysSinceLastActivity: number | null;
  daysUntilFadingOut: number | null;
  completedLast7Days: number;
  completedPrev7Days: number;
  completedGoalsCount: number;
  statusLabel: string;
  message: string;
  stageLabel: string;
}

function startOfLocalDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function parseDateKey(key: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

function diffDays(from: Date, to: Date): number {
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.max(0, Math.round((startOfLocalDay(to).getTime() - startOfLocalDay(from).getTime()) / msPerDay));
}

function pickEarliestWorkspaceDate(activities: ActivityRecord[], goals: UserGoal[]): Date | null {
  const timestamps: number[] = [];
  for (const act of activities) {
    const dt = parseDateKey(act.activityDate);
    if (dt) timestamps.push(dt.getTime());
    const created = new Date(act.createdAt);
    if (!Number.isNaN(created.getTime())) timestamps.push(startOfLocalDay(created).getTime());
  }
  for (const g of goals) {
    const created = new Date(g.createdAt);
    if (!Number.isNaN(created.getTime())) timestamps.push(startOfLocalDay(created).getTime());
  }
  if (timestamps.length === 0) return null;
  return new Date(Math.min(...timestamps));
}

/**
 * Computes the live companion pet's mood and vitality strictly from real
 * recorded activities and completed goals.
 *
 * Rules:
 * - Grows healthier and "thriving" when activity and goals are moving up.
 * - Gradually becomes sleepy (5-9d) and fading (10-13d) when quiet.
 * - Dies ("deceased") when completed activity is zero for 14+ days (two weeks).
 * - Comes right back to life as soon as a new activity is completed.
 */
export function computePetStatus(
  activities: ActivityRecord[],
  goals: UserGoal[],
  referenceDate: Date = new Date(),
  petName: string = DEFAULT_PET_NAME
): PetStatus {
  const name = petName.trim() || DEFAULT_PET_NAME;
  const today = startOfLocalDay(referenceDate);
  const completedActivities = activities.filter((a) => a.completed);
  const completedGoalsCount = goals.filter((g) => g.status === 'completed').length;

  // Rolling 7-day vs previous 7-day momentum
  const last7Start = new Date(today);
  last7Start.setDate(last7Start.getDate() - 6);
  const prev7End = new Date(last7Start);
  prev7End.setDate(prev7End.getDate() - 1);
  const prev7Start = new Date(prev7End);
  prev7Start.setDate(prev7Start.getDate() - 6);

  const last7StartKey = formatLocalDateKey(last7Start);
  const todayKey = formatLocalDateKey(today);
  const prev7StartKey = formatLocalDateKey(prev7Start);
  const prev7EndKey = formatLocalDateKey(prev7End);

  const completedLast7Days = completedActivities.filter(
    (a) => a.activityDate >= last7StartKey && a.activityDate <= todayKey
  ).length;
  const completedPrev7Days = completedActivities.filter(
    (a) => a.activityDate >= prev7StartKey && a.activityDate <= prev7EndKey
  ).length;

  // Determine most recent completed activity date
  let latestCompletedDate: Date | null = null;
  for (const act of completedActivities) {
    const dt = parseDateKey(act.activityDate);
    if (!dt) continue;
    if (!latestCompletedDate || dt.getTime() > latestCompletedDate.getTime()) {
      latestCompletedDate = dt;
    }
  }

  // Brand-new account with zero recorded activities ever
  if (!latestCompletedDate) {
    const earliest = pickEarliestWorkspaceDate(activities, goals);
    const daysWaiting = earliest ? diffDays(earliest, today) : 0;

    // If an existing workspace has been sitting with zero completed activity for 14+ days -> deceased
    if (earliest && daysWaiting >= PET_INACTIVITY_DEATH_DAYS) {
      return {
        mood: 'deceased',
        vitality: 0,
        isAlive: false,
        isNewUser: false,
        daysSinceLastActivity: daysWaiting,
        daysUntilFadingOut: 0,
        completedLast7Days: 0,
        completedPrev7Days: 0,
        completedGoalsCount,
        statusLabel: 'Gone quiet',
        message: `${name} has faded after ${daysWaiting} days without completed activity. Complete one activity to revive ${name}.`,
        stageLabel: 'Resting spirit',
      };
    }

    if (daysWaiting >= 10) {
      const remaining = Math.max(1, PET_INACTIVITY_DEATH_DAYS - daysWaiting);
      return {
        mood: 'fading',
        vitality: Math.max(10, 30 - (daysWaiting - 10) * 6),
        isAlive: true,
        isNewUser: true,
        daysSinceLastActivity: daysWaiting,
        daysUntilFadingOut: remaining,
        completedLast7Days: 0,
        completedPrev7Days: 0,
        completedGoalsCount,
        statusLabel: 'Fading',
        message: `${name} needs a spark — ${remaining} ${remaining === 1 ? 'day' : 'days'} left before fading out.`,
        stageLabel: 'Seedling',
      };
    }

    if (daysWaiting >= 5) {
      return {
        mood: 'sleepy',
        vitality: 44,
        isAlive: true,
        isNewUser: true,
        daysSinceLastActivity: daysWaiting,
        daysUntilFadingOut: PET_INACTIVITY_DEATH_DAYS - daysWaiting,
        completedLast7Days: 0,
        completedPrev7Days: 0,
        completedGoalsCount,
        statusLabel: 'Sleepy',
        message: `${name} is waiting quietly. Complete your first activity to wake it up.`,
        stageLabel: 'Seedling',
      };
    }

    return {
      mood: 'alive',
      vitality: completedGoalsCount > 0 ? 78 : 65,
      isAlive: true,
      isNewUser: true,
      daysSinceLastActivity: null,
      daysUntilFadingOut: PET_INACTIVITY_DEATH_DAYS - daysWaiting,
      completedLast7Days: 0,
      completedPrev7Days: 0,
      completedGoalsCount,
      statusLabel: 'Awake & ready',
      message: `${name} lives on your momentum. Complete activities and goals to help it thrive.`,
      stageLabel: 'Hatchling',
    };
  }

  const daysSince = diffDays(latestCompletedDate, today);
  const daysUntilFadingOut = Math.max(0, PET_INACTIVITY_DEATH_DAYS - daysSince);
  const momentumUp =
    completedLast7Days > completedPrev7Days || completedLast7Days >= 3 || completedGoalsCount >= 1;

  // Stage grows smoothly with total completed activities
  const totalDone = completedActivities.length + completedGoalsCount * 2;
  const stageLabel =
    totalDone >= 25
      ? 'Full bloom'
      : totalDone >= 10
        ? 'Growing arc'
        : totalDone >= 3
          ? 'Sprout'
          : 'Hatchling';

  // Rule: Zero completed activity for 14+ days (two full weeks) => dead
  if (daysSince >= PET_INACTIVITY_DEATH_DAYS) {
    return {
      mood: 'deceased',
      vitality: 0,
      isAlive: false,
      isNewUser: false,
      daysSinceLastActivity: daysSince,
      daysUntilFadingOut: 0,
      completedLast7Days,
      completedPrev7Days,
      completedGoalsCount,
      statusLabel: 'Deceased',
      message: `${name} faded after ${daysSince} days of zero activity. Complete one activity to bring ${name} back to life.`,
      stageLabel: 'Resting spirit',
    };
  }

  if (daysSince >= 10) {
    const vitality = Math.max(8, Math.round(28 - (daysSince - 10) * 6));
    return {
      mood: 'fading',
      vitality,
      isAlive: true,
      isNewUser: false,
      daysSinceLastActivity: daysSince,
      daysUntilFadingOut,
      completedLast7Days,
      completedPrev7Days,
      completedGoalsCount,
      statusLabel: 'Fading',
      message: `${daysUntilFadingOut} ${daysUntilFadingOut === 1 ? 'day' : 'days'} left before ${name} fades out. One small step brings energy right back.`,
      stageLabel,
    };
  }

  if (daysSince >= 5) {
    const vitality = Math.max(30, Math.round(54 - (daysSince - 5) * 5));
    return {
      mood: 'sleepy',
      vitality,
      isAlive: true,
      isNewUser: false,
      daysSinceLastActivity: daysSince,
      daysUntilFadingOut,
      completedLast7Days,
      completedPrev7Days,
      completedGoalsCount,
      statusLabel: 'Sleepy',
      message: `${name} has been resting for ${daysSince} days. Log a quick win to perk ${name} up.`,
      stageLabel,
    };
  }

  if (daysSince <= 1 && (momentumUp || completedLast7Days >= 2)) {
    const boost = Math.min(20, completedLast7Days * 3 + completedGoalsCount * 4);
    const vitality = Math.min(100, 80 + boost);
    return {
      mood: 'thriving',
      vitality,
      isAlive: true,
      isNewUser: false,
      daysSinceLastActivity: daysSince,
      daysUntilFadingOut,
      completedLast7Days,
      completedPrev7Days,
      completedGoalsCount,
      statusLabel: 'Thriving',
      message: `${name} is beaming! Your recent activity and goals keep its energy climbing.`,
      stageLabel,
    };
  }

  const vitality = Math.max(56, Math.min(79, 76 - daysSince * 4 + Math.min(8, completedLast7Days * 2)));
  return {
    mood: 'alive',
    vitality,
    isAlive: true,
    isNewUser: false,
    daysSinceLastActivity: daysSince,
    daysUntilFadingOut,
    completedLast7Days,
    completedPrev7Days,
    completedGoalsCount,
    statusLabel: 'Alive & steady',
    message:
      daysSince === 0
        ? `${name} loved today's progress. Keep the steady pace going.`
        : `${name} is doing well (${daysSince}d since last completion).`,
    stageLabel,
  };
}
