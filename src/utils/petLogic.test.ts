import assert from 'node:assert/strict';
import test from 'node:test';
import { ActivityRecord, MemoRecord, UserGoal } from '../types/founder';
import {
  COMPANION_SPECIES,
  computeCompanionStatus,
  createDefaultCompanion,
} from './petLogic';

function makeActivity(daysAgo: number, refDate: Date, overrides: Partial<ActivityRecord> = {}): ActivityRecord {
  const d = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate() - daysAgo);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const iso = `${y}-${m}-${day}`;
  return {
    id: `act-${daysAgo}-${Math.random().toString(16).slice(2, 6)}`,
    title: 'Ship update',
    category: 'Projects',
    activityDate: iso,
    priority: 'medium',
    completed: true,
    completedAt: d.toISOString(),
    createdAt: d.toISOString(),
    ...overrides,
  };
}

function makeMemo(daysAgo: number, refDate: Date): MemoRecord {
  const d = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate() - daysAgo);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return {
    id: `memo-${daysAgo}`,
    title: 'Build log',
    body: 'Shipped something real.',
    memoDate: `${y}-${m}-${day}`,
    tags: [],
    externalUrls: [],
    isFavorite: false,
    images: [],
    createdAt: d.toISOString(),
  };
}

function makeGoal(status: UserGoal['status'] = 'completed'): UserGoal {
  return {
    id: 'goal-1',
    title: 'Launch beta',
    category: 'Projects',
    status,
    priority: 'high',
    source: 'manual',
    createdAt: new Date('2026-12-01T10:00:00Z').toISOString(),
  };
}

test('all 5 original companion species exist with unique identities', () => {
  const ids = COMPANION_SPECIES.map((s) => s.id);
  assert.deepEqual(ids, ['cat', 'dog', 'bunny', 'fox', 'penguin']);
});

test('brand-new user starts with a curious, healthy companion', () => {
  const ref = new Date('2026-12-25T12:00:00Z');
  const status = computeCompanionStatus({
    activities: [],
    goals: [],
    referenceDate: ref,
  });
  assert.equal(status.state, 'CURIOUS');
  assert.equal(status.level, 1);
  assert.equal(status.totalXp, 0);
  assert.ok(status.happiness >= 65);
  assert.ok(status.unlockedEnvironments.includes('cozy_desk'));
});

test('XP, levels, accessories, and environments unlock from real records', () => {
  const ref = new Date('2026-12-25T12:00:00Z');
  const activities = [0, 1, 2, 3, 4].map((d) => makeActivity(d, ref));
  const memos = [makeMemo(0, ref), makeMemo(1, ref)];
  const goals = [makeGoal('completed')];

  const status = computeCompanionStatus({
    activities,
    goals,
    memos,
    achievements: [{ id: 'a1', title: 'First ship', achievedOn: '2026-12-24', createdAt: ref.toISOString() }, { id: 'a2', title: 'Second ship', achievedOn: '2026-12-25', createdAt: ref.toISOString() }],
    referenceDate: ref,
  });

  // 5*20 + 2*12 + 60 + 2*35 = 100 + 24 + 60 + 70 = 254 XP -> Level 3 (100 + 140 = 240)
  assert.equal(status.totalXp, 254);
  assert.equal(status.level, 3);
  assert.equal(status.state, 'HAPPY');
  assert.ok(status.unlockedAccessories.includes('sprout'));
  assert.ok(status.unlockedAccessories.includes('scarf'));
  assert.ok(status.unlockedAccessories.includes('glasses'));
  assert.ok(status.unlockedAccessories.includes('beanie'));
  assert.ok(status.unlockedAccessories.includes('star_pin'));
  assert.ok(status.unlockedEnvironments.includes('sunlit_garden'));
  assert.ok(status.unlockedEnvironments.includes('night_studio'));
});

test('long inactivity gently shifts companion to SLEEPING or RESTING and never kills it permanently', () => {
  const ref = new Date('2026-12-25T12:00:00Z');
  const sleeping = computeCompanionStatus({
    activities: [makeActivity(7, ref)],
    goals: [],
    referenceDate: ref,
  });
  assert.equal(sleeping.state, 'SLEEPING');
  assert.ok(sleeping.energy > 0);

  const resting = computeCompanionStatus({
    activities: [makeActivity(30, ref)],
    goals: [],
    referenceDate: ref,
  });
  assert.equal(resting.state, 'RESTING');
  assert.ok(resting.happiness > 0);
  assert.ok(resting.energy > 0);
});

test('pause mode keeps companion calmly resting with preserved energy', () => {
  const ref = new Date('2026-12-25T12:00:00Z');
  const profile = { ...createDefaultCompanion('Mochi'), paused: true, pauseNote: 'Taking exam week off' };
  const status = computeCompanionStatus({
    activities: [makeActivity(20, ref)],
    goals: [],
    profile,
    referenceDate: ref,
  });
  assert.equal(status.state, 'RESTING');
  assert.equal(status.isPaused, true);
  assert.equal(status.energy, 80);
  assert.equal(status.message, 'Taking exam week off');
});
