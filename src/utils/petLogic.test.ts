import test from 'node:test';
import assert from 'node:assert/strict';
import { computePetStatus } from './petLogic';
import { ActivityRecord, UserGoal } from '../types/founder';

function makeAct(overrides: Partial<ActivityRecord>): ActivityRecord {
  return {
    id: overrides.id ?? 'a1',
    title: overrides.title ?? 'Task',
    category: overrides.category ?? 'Projects',
    activityDate: overrides.activityDate ?? '2026-12-25',
    priority: overrides.priority ?? 'medium',
    completed: overrides.completed ?? true,
    createdAt: overrides.createdAt ?? '2026-12-25T08:00:00.000Z',
  };
}

function makeGoal(status: UserGoal['status'] = 'active', createdAt = '2026-12-20T08:00:00.000Z'): UserGoal {
  return {
    id: 'g1',
    title: 'Ship beta',
    category: 'Projects',
    status,
    priority: 'high',
    source: 'manual',
    createdAt,
  };
}

test('computePetStatus welcomes a brand-new user with an alive companion instead of killing it on day zero', () => {
  const ref = new Date(2026, 11, 25);
  const status = computePetStatus([], [], ref, 'Mochi');
  assert.equal(status.isAlive, true);
  assert.equal(status.mood, 'alive');
  assert.equal(status.isNewUser, true);
  assert.ok(status.vitality >= 60);
});

test('computePetStatus becomes thriving when recent activity and goals are moving up', () => {
  const ref = new Date(2026, 11, 25);
  const activities = [
    makeAct({ id: '1', activityDate: '2026-12-25', completed: true }),
    makeAct({ id: '2', activityDate: '2026-12-24', completed: true }),
    makeAct({ id: '3', activityDate: '2026-12-23', completed: true }),
  ];
  const status = computePetStatus(activities, [makeGoal('completed')], ref, 'Mochi');
  assert.equal(status.mood, 'thriving');
  assert.equal(status.isAlive, true);
  assert.ok(status.vitality >= 85);
});

test('computePetStatus gets sleepy after 5-9 quiet days and fading after 10-13 quiet days', () => {
  const ref = new Date(2026, 11, 25);
  const sleepy = computePetStatus([makeAct({ activityDate: '2026-12-19' })], [], ref);
  assert.equal(sleepy.mood, 'sleepy');
  assert.equal(sleepy.daysSinceLastActivity, 6);
  assert.equal(sleepy.isAlive, true);

  const fading = computePetStatus([makeAct({ activityDate: '2026-12-13' })], [], ref);
  assert.equal(fading.mood, 'fading');
  assert.equal(fading.daysSinceLastActivity, 12);
  assert.equal(fading.daysUntilFadingOut, 2);
  assert.equal(fading.isAlive, true);
});

test('computePetStatus dies when completed activity is zero for 14 or more days (two weeks)', () => {
  const ref = new Date(2026, 11, 25);
  const deadExact = computePetStatus([makeAct({ activityDate: '2026-12-11' })], [], ref, 'Mochi');
  assert.equal(deadExact.mood, 'deceased');
  assert.equal(deadExact.isAlive, false);
  assert.equal(deadExact.vitality, 0);
  assert.equal(deadExact.daysSinceLastActivity, 14);

  const deadNoCompletedOldGoal = computePetStatus([], [makeGoal('active', '2026-12-01T08:00:00.000Z')], ref);
  assert.equal(deadNoCompletedOldGoal.mood, 'deceased');
  assert.equal(deadNoCompletedOldGoal.isAlive, false);
});

test('computePetStatus revives immediately once a new activity is completed', () => {
  const ref = new Date(2026, 11, 25);
  const revived = computePetStatus(
    [
      makeAct({ id: 'old', activityDate: '2026-11-01', completed: true }),
      makeAct({ id: 'new', activityDate: '2026-12-25', completed: true }),
    ],
    [],
    ref
  );
  assert.equal(revived.isAlive, true);
  assert.equal(revived.mood, 'thriving');
  assert.equal(revived.daysSinceLastActivity, 0);
});
