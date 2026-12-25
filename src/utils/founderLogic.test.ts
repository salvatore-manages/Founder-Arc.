import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildProgressBuckets,
  computeActiveStreak,
  computeDailySummary,
  extractFirstName,
  formatLocalDateKey,
  formatTime12Hour,
  personalizeResources,
  validateAllOnboardingSteps,
  validateOnboardingStep,
} from './founderLogic';
import { DEFAULT_ONBOARDING, DISCOVER_RESOURCES } from '../constants/founder';
import { ActivityRecord, OnboardingAnswers } from '../types/founder';

function makeActivity(overrides: Partial<ActivityRecord>): ActivityRecord {
  return {
    id: overrides.id ?? 'act-1',
    title: overrides.title ?? 'Write product spec',
    category: overrides.category ?? 'Projects',
    activityDate: overrides.activityDate ?? '2026-12-25',
    priority: overrides.priority ?? 'medium',
    completed: overrides.completed ?? false,
    durationMinutes: overrides.durationMinutes,
    createdAt: '2026-12-25T08:00:00.000Z',
  };
}

test('extractFirstName derives clean first name from full name or email', () => {
  assert.equal(extractFirstName('Maya Lin'), 'Maya');
  assert.equal(extractFirstName('  ', 'alex.builder@example.com'), 'Alex');
  assert.equal(extractFirstName(''), 'Builder');
});

test('formatTime12Hour converts 24-hour strings cleanly', () => {
  assert.equal(formatTime12Hour('09:00'), '9:00 AM');
  assert.equal(formatTime12Hour('00:15'), '12:15 AM');
  assert.equal(formatTime12Hour('14:30'), '2:30 PM');
});

test('validateOnboardingStep enforces required answers on steps 1-9 and allows optional step 10', () => {
  assert.equal(validateOnboardingStep(1, DEFAULT_ONBOARDING).valid, false);
  assert.equal(validateOnboardingStep(2, DEFAULT_ONBOARDING).valid, false);
  assert.equal(validateOnboardingStep(3, DEFAULT_ONBOARDING).valid, false);
  assert.equal(validateOnboardingStep(4, DEFAULT_ONBOARDING).valid, false);
  assert.equal(validateOnboardingStep(5, DEFAULT_ONBOARDING).valid, false);
  assert.equal(validateOnboardingStep(6, DEFAULT_ONBOARDING).valid, false);
  assert.equal(validateOnboardingStep(7, DEFAULT_ONBOARDING).valid, true);
  assert.equal(validateOnboardingStep(8, DEFAULT_ONBOARDING).valid, false);
  assert.equal(validateOnboardingStep(9, DEFAULT_ONBOARDING).valid, true);
  assert.equal(validateOnboardingStep(10, DEFAULT_ONBOARDING).valid, true);

  const filled: OnboardingAnswers = {
    ...DEFAULT_ONBOARDING,
    roleDescription: 'Startup Founder',
    primaryInterests: ['AI', 'Design'],
    currentlyBuilding: 'An offline-first study tool for medical students',
    biggestGoals: ['Ship MVP beta', 'Talk to 15 users', ''],
    biggestChallenge: 'Consistency',
    typicalDay: 'Morning-focused',
    dailyReminderTime: '08:30',
    trackingFocus: ['Projects', 'Habits'],
    dashboardPreference: 'Analytical',
  };

  assert.equal(validateAllOnboardingSteps(filled).valid, true);
});

test('buildProgressBuckets never fabricates history when activities are empty', () => {
  const ref = new Date(2026, 11, 25);
  const buckets = buildProgressBuckets([], '7d', ref);
  assert.equal(buckets.length, 7);
  assert.equal(buckets.every((b) => b.completedCount === 0 && b.plannedCount === 0), true);
  assert.equal(buckets[6].date, '2026-12-25');
});

test('buildProgressBuckets aggregates real completed activities accurately', () => {
  const ref = new Date(2026, 11, 25);
  const activities = [
    makeActivity({ id: '1', activityDate: '2026-12-25', completed: true, durationMinutes: 45 }),
    makeActivity({ id: '2', activityDate: '2026-12-25', completed: true, durationMinutes: 30 }),
    makeActivity({ id: '3', activityDate: '2026-12-25', completed: false, durationMinutes: 20 }),
    makeActivity({ id: '4', activityDate: '2026-12-24', completed: true, durationMinutes: 60 }),
  ];

  const buckets = buildProgressBuckets(activities, '7d', ref);
  const todayBucket = buckets[6];
  const yesterdayBucket = buckets[5];
  assert.equal(todayBucket.completedCount, 2);
  assert.equal(todayBucket.plannedCount, 3);
  assert.equal(todayBucket.totalMinutes, 75);
  assert.equal(yesterdayBucket.completedCount, 1);
});

test('computeActiveStreak counts consecutive days accurately including yesterday fallback', () => {
  const ref = new Date(2026, 11, 25);
  assert.equal(computeActiveStreak([], ref), 0);

  const activities = [
    makeActivity({ id: '1', activityDate: '2026-12-24', completed: true }),
    makeActivity({ id: '2', activityDate: '2026-12-23', completed: true }),
    makeActivity({ id: '3', activityDate: '2026-12-21', completed: true }),
  ];
  assert.equal(computeActiveStreak(activities, ref), 2);

  activities.push(makeActivity({ id: '4', activityDate: formatLocalDateKey(ref), completed: true }));
  assert.equal(computeActiveStreak(activities, ref), 3);
});

test('computeDailySummary computes completion rate and pending counts strictly from records', () => {
  const ref = new Date(2026, 11, 25);
  const activities = [
    makeActivity({ id: '1', activityDate: '2026-12-25', completed: true }),
    makeActivity({ id: '2', activityDate: '2026-12-25', completed: false }),
    makeActivity({ id: '3', activityDate: '2026-12-24', completed: true }),
  ];
  const summary = computeDailySummary(
    activities,
    [{ id: 'a1', title: 'First launch', achievedOn: '2026-12-25', createdAt: '' }],
    '2026-12-25',
    ref
  );
  assert.equal(summary.completedToday, 1);
  assert.equal(summary.pendingToday, 1);
  assert.equal(summary.completionRateToday, 50);
  assert.equal(summary.totalCompletedAllTime, 2);
  assert.equal(summary.achievementsCount, 1);
});

test('personalizeResources prioritizes resources matching user primary interests', () => {
  const ranked = personalizeResources(DISCOVER_RESOURCES, ['Cybersecurity']);
  assert.equal(ranked[0].id, 'res-owasp-basics');
});

test('buildProgressBuckets supports weekly (12w), monthly (12m), and yearly aggregations accurately', () => {
  const ref = new Date(2026, 11, 25);
  const activities = [
    makeActivity({ id: '1', activityDate: '2026-12-25', completed: true, durationMinutes: 30 }),
    makeActivity({ id: '2', activityDate: '2026-12-22', completed: true, durationMinutes: 15 }),
    makeActivity({ id: '3', activityDate: '2026-01-10', completed: true, durationMinutes: 45 }),
    makeActivity({ id: '4', activityDate: '2025-08-05', completed: false, durationMinutes: 20 }),
  ];

  const weekly = buildProgressBuckets(activities, '12w', ref);
  assert.equal(weekly.length, 12);
  assert.equal(weekly[11].completedCount, 2);
  assert.equal(weekly[11].totalMinutes, 45);

  const monthly = buildProgressBuckets(activities, '12m', ref);
  assert.equal(monthly.length, 12);
  assert.equal(monthly[11].completedCount, 2);
  assert.equal(monthly[0].completedCount, 1);

  const yearly = buildProgressBuckets(activities, 'yearly', ref);
  assert.ok(yearly.length >= 5);
  const y2026 = yearly.find((b) => b.label === '2026');
  const y2025 = yearly.find((b) => b.label === '2025');
  assert.equal(y2026?.completedCount, 3);
  assert.equal(y2025?.plannedCount, 1);
  assert.equal(y2025?.completedCount, 0);
});
