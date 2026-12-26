import {
  AchievementRecord,
  ActivityRecord,
  CompanionAccessoryId,
  CompanionBehaviorState,
  CompanionEnvironmentId,
  CompanionProfile,
  CompanionSpecies,
  MemoRecord,
  UserGoal,
} from '../types/founder';
import { formatLocalDateKey } from './founderLogic';

export const DEFAULT_PET_NAME = 'Mochi';

export interface SpeciesMeta {
  id: CompanionSpecies;
  label: string;
  tagline: string;
  personality: string;
  bodyColor: string;
  strokeColor: string;
  accentColor: string;
  cheekColor: string;
  softBg: string;
  greetings: string[];
}

export const COMPANION_SPECIES: SpeciesMeta[] = [
  {
    id: 'cat',
    label: 'Cat',
    tagline: 'Quiet observer, warm company',
    personality: 'Curled beside your memos, purring when you ship.',
    bodyColor: '#FFFDF8',
    strokeColor: '#2E2B38',
    accentColor: '#7C6FB0',
    cheekColor: '#F3CBD0',
    softBg: '#EEEAF8',
    greetings: ['mrrp. good time to build.', 'slow blink — you got this.', 'sitting right here while you focus.'],
  },
  {
    id: 'dog',
    label: 'Dog',
    tagline: 'Loyal cheerleader for small wins',
    personality: 'Tail wags extra fast whenever you check off a task.',
    bodyColor: '#FAF0DC',
    strokeColor: '#3B2D1F',
    accentColor: '#C87846',
    cheekColor: '#F1C5B0',
    softBg: '#F9ECE2',
    greetings: ['ready for today’s adventure!', 'one task at a time, founder!', 'big tail wag for showing up.'],
  },
  {
    id: 'bunny',
    label: 'Bunny',
    tagline: 'Soft energy, calm pacing',
    personality: 'Tiny hops across your arc when your streak grows.',
    bodyColor: '#FFF9FA',
    strokeColor: '#382C32',
    accentColor: '#699E76',
    cheekColor: '#F5CAD6',
    softBg: '#E7F2E9',
    greetings: ['hop! small steps count too.', 'take a breath, pick one thing.', 'ears up — curious what you build.'],
  },
  {
    id: 'fox',
    label: 'Fox',
    tagline: 'Clever maker, curious spirit',
    personality: 'Always peering at new links, ideas, and side projects.',
    bodyColor: '#FCE6D3',
    strokeColor: '#3B261C',
    accentColor: '#D46B3E',
    cheekColor: '#F2B8A2',
    softBg: '#FCEBE0',
    greetings: ['sharp ideas today.', 'let’s chase the interesting problem.', 'tiny fox approves this plan.'],
  },
  {
    id: 'penguin',
    label: 'Penguin',
    tagline: 'Steady waddle, zero panic',
    personality: 'Keeps cool during busy weeks and loves neat checklists.',
    bodyColor: '#303946',
    strokeColor: '#1B222C',
    accentColor: '#4E82AD',
    cheekColor: '#F4C6C6',
    softBg: '#E6EFF8',
    greetings: ['waddling steadily onward.', 'stay cool. ship one tiny thing.', 'happy flipper flap!'],
  },
];

export interface AccessoryMeta {
  id: CompanionAccessoryId;
  label: string;
  unlockRequirement: string;
  checkUnlocked: (stats: CompanionUnlockStats) => boolean;
}

export interface EnvironmentMeta {
  id: CompanionEnvironmentId;
  label: string;
  description: string;
  bgClass: string;
  unlockRequirement: string;
  checkUnlocked: (stats: CompanionUnlockStats) => boolean;
}

export interface CompanionUnlockStats {
  level: number;
  completedActivities: number;
  completedGoals: number;
  memosCount: number;
  achievementsCount: number;
  streakDays: number;
  totalMealsFed?: number;
}

export const COMPANION_ACCESSORIES: AccessoryMeta[] = [
  {
    id: 'sprout',
    label: 'Tiny Sprout',
    unlockRequirement: 'Complete 1 activity',
    checkUnlocked: (s) => s.completedActivities >= 1,
  },
  {
    id: 'scarf',
    label: 'Cozy Scarf',
    unlockRequirement: 'Write 1 memo or reach Level 2',
    checkUnlocked: (s) => s.memosCount >= 1 || s.level >= 2,
  },
  {
    id: 'glasses',
    label: 'Round Glasses',
    unlockRequirement: 'Complete 5 activities',
    checkUnlocked: (s) => s.completedActivities >= 5,
  },
  {
    id: 'beanie',
    label: 'Builder Beanie',
    unlockRequirement: 'Complete 1 goal or reach Level 4',
    checkUnlocked: (s) => s.completedGoals >= 1 || s.level >= 4,
  },
  {
    id: 'star_pin',
    label: 'Star Pin',
    unlockRequirement: 'Reach 2 achievements or Level 6',
    checkUnlocked: (s) => s.achievementsCount >= 2 || s.level >= 6,
  },
];

export const COMPANION_ENVIRONMENTS: EnvironmentMeta[] = [
  {
    id: 'cozy_desk',
    label: 'Cozy Desk',
    description: 'Warm paper desk where ideas start.',
    bgClass: 'bg-[#F8F3E8]',
    unlockRequirement: 'Unlocked by default',
    checkUnlocked: () => true,
  },
  {
    id: 'sunlit_garden',
    label: 'Sunlit Garden',
    description: 'Fresh sage terrace with quiet air.',
    bgClass: 'bg-[#E7F2E9]',
    unlockRequirement: '3 completed activities',
    checkUnlocked: (s) => s.completedActivities >= 3,
  },
  {
    id: 'night_studio',
    label: 'Late-Night Studio',
    description: 'Soft window light for deep focus.',
    bgClass: 'bg-[#E8ECF4]',
    unlockRequirement: '2 memos or Level 3',
    checkUnlocked: (s) => s.memosCount >= 2 || s.level >= 3,
  },
  {
    id: 'cloud_rooftop',
    label: 'Cloud Rooftop',
    description: 'Golden sky earned through steady arcs.',
    bgClass: 'bg-[#FAF0D7]',
    unlockRequirement: '7-day streak or Level 5',
    checkUnlocked: (s) => s.streakDays >= 7 || s.level >= 5,
  },
];

export interface AnimationMeta {
  id: string;
  label: string;
  unlockRequirement: string;
  checkUnlocked: (stats: CompanionUnlockStats) => boolean;
}

export const COMPANION_ANIMATIONS: AnimationMeta[] = [
  { id: 'idle_breathe', label: 'Calm Breathing', unlockRequirement: 'Unlocked by default', checkUnlocked: () => true },
  { id: 'happy_hop', label: 'Happy Hop', unlockRequirement: 'Complete 1 activity', checkUnlocked: (s) => s.completedActivities >= 1 },
  { id: 'treat_crunch', label: 'Treat Crunch', unlockRequirement: 'Feed your companion once', checkUnlocked: (s) => (s.totalMealsFed ?? 0) >= 1 },
  { id: 'tail_celebration', label: 'Victory Dance', unlockRequirement: 'Complete 3 activities or 1 goal', checkUnlocked: (s) => s.completedActivities >= 3 || s.completedGoals >= 1 },
  { id: 'sparkle_focus', label: 'Focus Glow', unlockRequirement: 'Reach Level 3 or 3-day streak', checkUnlocked: (s) => s.level >= 3 || s.streakDays >= 3 },
  { id: 'stargaze', label: 'Golden Stargaze', unlockRequirement: 'Reach Level 5 or 7-day streak', checkUnlocked: (s) => s.level >= 5 || s.streakDays >= 7 },
];

export function computeEarnedFood(params: {
  completedActivities: number;
  completedGoals: number;
  memosCount: number;
  achievementsCount: number;
  focusSessionsCount?: number;
}): number {
  const focus = params.focusSessionsCount ?? 0;
  // Starter welcome basket of 2 snacks + earned strictly from real actions
  return 2 + params.completedActivities + params.completedGoals * 3 + Math.floor(params.memosCount / 2) + params.achievementsCount * 2 + focus;
}

export function createDefaultCompanion(legacyName?: string): CompanionProfile {
  return {
    name: (legacyName ?? '').trim().slice(0, 20) || DEFAULT_PET_NAME,
    species: 'cat',
    equippedAccessory: null,
    activeEnvironment: 'cozy_desk',
    paused: false,
    floatingEnabled: true,
    reducedMotion: false,
    interactionBonusXp: 0,
    foodInventory: 2,
    totalMealsFed: 0,
    petRemindersEnabled: false,
    unlockedAnimations: ['idle_breathe'],
    recentEvents: [],
  };
}

export function getSpeciesMeta(species: CompanionSpecies): SpeciesMeta {
  return COMPANION_SPECIES.find((s) => s.id === species) ?? COMPANION_SPECIES[0];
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

function computeStreakDays(completed: ActivityRecord[], referenceDate: Date): number {
  const dateSet = new Set(completed.map((a) => a.activityDate));
  if (dateSet.size === 0) return 0;
  let streak = 0;
  const cursor = startOfLocalDay(referenceDate);
  if (!dateSet.has(formatLocalDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (dateSet.has(formatLocalDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export interface CompanionStatus {
  name: string;
  species: CompanionSpecies;
  level: number;
  totalXp: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  levelProgressPct: number;
  happiness: number; // 0..100
  energy: number; // 0..100
  state: CompanionBehaviorState;
  statusLabel: string;
  message: string;
  daysSinceLastActivity: number | null;
  completedLast7Days: number;
  completedGoalsCount: number;
  streakDays: number;
  unlockedAccessories: CompanionAccessoryId[];
  unlockedEnvironments: CompanionEnvironmentId[];
  unlockedAnimations: string[];
  foodInventory: number;
  totalMealsFed: number;
  petRemindersEnabled: boolean;
  speechBubbles: string[];
  stageLabel: string;
  isPaused: boolean;
}

/**
 * Pure deterministic companion engine.
 * Driven strictly by real recorded activities, goals, memos, and achievements.
 *
 * Key product guarantee:
 * - The companion NEVER dies permanently and NEVER uses guilt or distressing imagery.
 * - Quiet periods gently shift it into SLEEPING or RESTING until you return.
 * - Break/Pause mode freezes energy decay cleanly while you rest.
 */
export function computeCompanionStatus(params: {
  activities: ActivityRecord[];
  goals: UserGoal[];
  memos?: MemoRecord[];
  achievements?: AchievementRecord[];
  profile?: CompanionProfile;
  referenceDate?: Date;
}): CompanionStatus {
  const {
    activities,
    goals,
    memos = [],
    achievements = [],
    referenceDate = new Date(),
  } = params;
  const profile = params.profile ?? createDefaultCompanion();
  const species = getSpeciesMeta(profile.species);
  const name = profile.name.trim() || DEFAULT_PET_NAME;
  const today = startOfLocalDay(referenceDate);

  const completed = activities.filter((a) => a.completed);
  const milestoneCount = completed.filter((a) => a.isMilestone).length;
  const completedGoalsCount = goals.filter((g) => g.status === 'completed').length;
  const streakDays = computeStreakDays(completed, today);

  // XP strictly derived from real actions (plus tiny capped pet interaction bonus)
  const totalXp =
    completed.length * 20 +
    milestoneCount * 25 +
    memos.length * 12 +
    completedGoalsCount * 60 +
    achievements.length * 35 +
    Math.min(100, Math.max(0, profile.interactionBonusXp || 0));

  // Progressive level curve: each level needs 100 + (level-1)*40 XP
  let level = 1;
  let remaining = totalXp;
  let needed = 100;
  while (remaining >= needed && level < 50) {
    remaining -= needed;
    level += 1;
    needed = 100 + (level - 1) * 40;
  }
  const levelProgressPct = Math.min(100, Math.round((remaining / needed) * 100));

  // Rolling 7-day completions
  const last7Start = new Date(today);
  last7Start.setDate(last7Start.getDate() - 6);
  const last7Key = formatLocalDateKey(last7Start);
  const todayKey = formatLocalDateKey(today);
  const completedLast7Days = completed.filter(
    (a) => a.activityDate >= last7Key && a.activityDate <= todayKey
  ).length;

  // Most recent completed activity
  let latestCompletedDate: Date | null = null;
  for (const act of completed) {
    const dt = parseDateKey(act.activityDate);
    if (!dt) continue;
    if (!latestCompletedDate || dt.getTime() > latestCompletedDate.getTime()) {
      latestCompletedDate = dt;
    }
  }

  const daysSince = latestCompletedDate ? diffDays(latestCompletedDate, today) : null;

  const totalMealsFed = Math.max(0, profile.totalMealsFed ?? 0);
  const foodInventory = Math.max(
    0,
    typeof profile.foodInventory === 'number'
      ? profile.foodInventory
      : Math.max(0, computeEarnedFood({
          completedActivities: completed.length,
          completedGoals: completedGoalsCount,
          memosCount: memos.length,
          achievementsCount: achievements.length,
        }) - totalMealsFed)
  );
  const petRemindersEnabled = Boolean(profile.petRemindersEnabled);

  const unlockStats: CompanionUnlockStats = {
    level,
    completedActivities: completed.length,
    completedGoals: completedGoalsCount,
    memosCount: memos.length,
    achievementsCount: achievements.length,
    streakDays,
    totalMealsFed,
  };

  const unlockedAccessories = COMPANION_ACCESSORIES.filter((a) => a.checkUnlocked(unlockStats)).map(
    (a) => a.id
  );
  const unlockedEnvironments = COMPANION_ENVIRONMENTS.filter((e) =>
    e.checkUnlocked(unlockStats)
  ).map((e) => e.id);
  const unlockedAnimations = COMPANION_ANIMATIONS.filter((anim) =>
    anim.checkUnlocked(unlockStats)
  ).map((anim) => anim.id);

  const speechBubbles = [
    ...species.greetings,
    foodInventory > 0
      ? `smells like ${foodInventory} snack${foodInventory === 1 ? '' : 's'} in the pantry!`
      : 'check off a task to earn a snack together.',
    streakDays > 1 ? `${streakDays} days in a row — steady rhythm!` : 'one tiny task beats zero every time.',
    completedGoalsCount > 0 ? `${completedGoalsCount} goal${completedGoalsCount === 1 ? '' : 's'} shipped so far!` : 'big things start with one square.',
  ];

  const stageLabel =
    level >= 8 ? 'Seasoned guide' : level >= 5 ? 'Steady builder' : level >= 3 ? 'Rising spark' : 'Fresh companion';

  // Pause / Break mode — calm, zero guilt
  if (profile.paused) {
    return {
      name,
      species: profile.species,
      level,
      totalXp,
      xpIntoLevel: remaining,
      xpForNextLevel: needed,
      levelProgressPct,
      happiness: 75,
      energy: 80,
      state: 'RESTING',
      statusLabel: 'On break',
      message: profile.pauseNote?.trim() || `${name} is resting comfortably while you take a break.`,
      daysSinceLastActivity: daysSince,
      completedLast7Days,
      completedGoalsCount,
      streakDays,
      unlockedAccessories,
      unlockedEnvironments,
      unlockedAnimations,
      foodInventory,
      totalMealsFed,
      petRemindersEnabled,
      speechBubbles: [`resting gently while you recharge.`, ...species.greetings],
      stageLabel,
      isPaused: true,
    };
  }

  let state: CompanionBehaviorState = 'IDLE';
  let happiness = 68;
  let energy = 72;
  let statusLabel = 'Curious & ready';
  let message = `${name} is hanging around your workspace. Check off an activity or write a memo to earn XP.`;

  if (daysSince === null) {
    if (memos.length > 0 || completedGoalsCount > 0) {
      state = 'HAPPY';
      happiness = 82;
      energy = 80;
      statusLabel = 'Warming up';
      message = `${name} loves your early notes. Complete one activity to kick off your streak.`;
    } else {
      state = 'CURIOUS';
      happiness = 72;
      energy = 78;
      statusLabel = 'Curious & ready';
      message = `${name} is excited to move around with you. Start with one small step today.`;
    }
  } else if (daysSince === 0 && (completedLast7Days >= 3 || milestoneCount > 0)) {
    state = 'HAPPY';
    happiness = Math.min(100, 86 + Math.min(14, completedLast7Days * 2));
    energy = Math.min(100, 84 + Math.min(16, streakDays * 2));
    statusLabel = 'Energized';
    message = `${name} is thriving with you today! ${streakDays > 1 ? `${streakDays}-day rhythm going strong.` : 'Nice momentum.'}`;
  } else if (daysSince <= 1) {
    state = 'WALKING';
    happiness = 80;
    energy = 78;
    statusLabel = 'Active & playful';
    message = `${name} is wandering happily around your desk after your recent progress.`;
  } else if (daysSince <= 4) {
    state = 'SITTING';
    happiness = 68;
    energy = 64;
    statusLabel = 'Calm & waiting';
    message = `${name} is relaxing nearby. One tiny step keeps the momentum cozy.`;
  } else if (daysSince <= 9) {
    state = 'SLEEPING';
    happiness = 54;
    energy = 42;
    statusLabel = 'Sleepy';
    message = `${name} curled up for a nap while things are quiet. No rush — tap in when ready.`;
  } else {
    state = 'RESTING';
    happiness = 46;
    energy = 32;
    statusLabel = 'Resting quietly';
    message = `${name} is taking a quiet recharge while you’re away. Complete any small step to wake right up.`;
  }

  const mealBonus = Math.min(18, totalMealsFed * 3);
  return {
    name,
    species: profile.species,
    level,
    totalXp,
    xpIntoLevel: remaining,
    xpForNextLevel: needed,
    levelProgressPct,
    happiness: Math.min(100, happiness + mealBonus),
    energy: Math.min(100, energy + Math.floor(mealBonus * 0.7)),
    state,
    statusLabel,
    message,
    daysSinceLastActivity: daysSince,
    completedLast7Days,
    completedGoalsCount,
    streakDays,
    unlockedAccessories,
    unlockedEnvironments,
    unlockedAnimations,
    foodInventory,
    totalMealsFed,
    petRemindersEnabled,
    speechBubbles,
    stageLabel,
    isPaused: false,
  };
}

// Legacy adapter preserved for unit tests & backward compatibility checks
export function computePetStatus(
  activities: ActivityRecord[],
  goals: UserGoal[],
  referenceDate: Date = new Date(),
  petName: string = DEFAULT_PET_NAME
) {
  const status = computeCompanionStatus({
    activities,
    goals,
    referenceDate,
    profile: createDefaultCompanion(petName),
  });
  return {
    ...status,
    mood: status.state.toLowerCase(),
    vitality: status.happiness,
    isAlive: true,
    isNewUser: status.daysSinceLastActivity === null,
    daysUntilFadingOut: null,
    completedPrev7Days: 0,
  };
}
