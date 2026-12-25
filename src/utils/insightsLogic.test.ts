import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAllComparisons,
  buildMonthlyBreakdown,
  buildPersonalizedReminderMessage,
  buildWeeklyRecap,
  buildYearlyRecap,
  computeAnalyticsOverview,
  computeLongestStreak,
  createMemoryDeck,
  decodeRecurrence,
  encodeRecurrence,
  generatePatternSequence,
  parseActivityDescription,
  parseMemoContent,
  scoreMemoryMatch,
  serializeActivityDescription,
  serializeMemoContent,
} from './insightsLogic';
import { sanitizeAnalyticsEvent } from '../lib/analytics';
import { toFriendlyAuthError, toFriendlySaveError } from '../lib/errorMessages';
import { DEFAULT_ONBOARDING } from '../constants/founder';
import { ActivityRecord } from '../types/founder';

function makeAct(overrides: Partial<ActivityRecord>): ActivityRecord {
  return {
    id: overrides.id ?? 'a1',
    title: overrides.title ?? 'Task',
    category: overrides.category ?? 'Projects',
    activityDate: overrides.activityDate ?? '2026-12-25',
    priority: overrides.priority ?? 'medium',
    completed: overrides.completed ?? false,
    durationMinutes: overrides.durationMinutes,
    isMilestone: overrides.isMilestone,
    goalId: overrides.goalId,
    createdAt: '2026-12-25T08:00:00.000Z',
  };
}

test('serializeMemoContent and parseMemoContent round-trip external links cleanly', () => {
  const raw = serializeMemoContent('Built first prototype today.', [
    'https://example.com/notes',
    'https://paulgraham.com/greatwork.html',
  ]);
  const parsed = parseMemoContent(raw);
  assert.equal(parsed.body, 'Built first prototype today.');
  assert.deepEqual(parsed.externalUrls, [
    'https://example.com/notes',
    'https://paulgraham.com/greatwork.html',
  ]);
});

test('serializeActivityDescription and parseActivityDescription preserve duration and milestone flag', () => {
  const serialized = serializeActivityDescription('Focused session', 45, true);
  const parsed = parseActivityDescription(serialized);
  assert.equal(parsed.notes, 'Focused session');
  assert.equal(parsed.durationMinutes, 45);
  assert.equal(parsed.isMilestone, true);
});

test('encodeRecurrence and decodeRecurrence handle daily, weekdays, and once', () => {
  assert.equal(encodeRecurrence('once', []), 'once');
  assert.deepEqual(decodeRecurrence('once'), { cadence: 'once', recurringDays: [] });

  assert.equal(encodeRecurrence('weekdays', []), 'weekdays:Mon,Tue,Wed,Thu,Fri');
  assert.equal(decodeRecurrence('weekdays:Mon,Tue,Wed,Thu,Fri').cadence, 'weekdays');

  const custom = encodeRecurrence('daily', ['Mon', 'Wed', 'Fri']);
  assert.deepEqual(decodeRecurrence(custom).recurringDays, ['Mon', 'Wed', 'Fri']);
});

test('buildAllComparisons never fabricates deltas when prior period has no data', () => {
  const ref = new Date(2026, 11, 25);
  const activities = [makeAct({ activityDate: '2026-12-25', completed: true, durationMinutes: 30 })];
  const comparisons = buildAllComparisons(activities, [], ref);
  assert.equal(comparisons.day.current.completed, 1);
  assert.equal(comparisons.day.previous.hasRecords, false);
  assert.equal(comparisons.day.completedDelta, null);
});

test('buildAllComparisons computes real deltas when both periods contain data', () => {
  const ref = new Date(2026, 11, 25);
  const activities = [
    makeAct({ id: '1', activityDate: '2026-12-25', completed: true, durationMinutes: 60 }),
    makeAct({ id: '2', activityDate: '2026-12-25', completed: true, durationMinutes: 30 }),
    makeAct({ id: '3', activityDate: '2026-12-24', completed: true, durationMinutes: 40 }),
  ];
  const comparisons = buildAllComparisons(activities, [], ref);
  assert.equal(comparisons.day.previous.hasRecords, true);
  assert.equal(comparisons.day.completedDelta, 1);
  assert.equal(comparisons.day.minutesDelta, 50);
});

test('buildMonthlyBreakdown counts activities into exact months', () => {
  const activities = [
    makeAct({ id: '1', activityDate: '2026-01-10', completed: true }),
    makeAct({ id: '2', activityDate: '2026-12-25', completed: false }),
    makeAct({ id: '3', activityDate: '2025-12-25', completed: true }),
  ];
  const months = buildMonthlyBreakdown(activities, 2026);
  assert.equal(months[0].completed, 1);
  assert.equal(months[11].planned, 1);
  assert.equal(months[11].completed, 0);
});

test('buildPersonalizedReminderMessage references active goal and challenge', () => {
  const msg = buildPersonalizedReminderMessage(
    { ...DEFAULT_ONBOARDING, biggestChallenge: 'Consistency' },
    [{ id: 'g1', title: 'Ship beta', category: 'Projects', status: 'active', priority: 'high', source: 'manual', createdAt: '' }]
  );
  assert.match(msg, /Ship beta/);
  assert.match(msg, /consistency/);
});

test('Memory Match and Pattern Recognition helpers produce deterministic valid game states', () => {
  const deck = createMemoryDeck(42);
  assert.equal(deck.length, 12);
  assert.equal(new Set(deck.map((c) => c.pairKey)).size, 6);
  assert.equal(scoreMemoryMatch(6, 15), 1000);
  assert.ok(scoreMemoryMatch(20, 60) >= 100);

  const seq = generatePatternSequence(5, 99);
  assert.equal(seq.length, 5);
  assert.equal(seq.every((n) => n >= 0 && n <= 3), true);
});

test('computeLongestStreak and computeAnalyticsOverview compute real KPIs and distinguish missing history', () => {
  const ref = new Date(2026, 11, 25);
  const emptyOverview = computeAnalyticsOverview([], [], [], [], ref);
  assert.equal(emptyOverview.hasHistoricalData, false);
  assert.equal(emptyOverview.goalCompletionRate, null);
  assert.equal(emptyOverview.learningConsistencyPct, null);
  assert.equal(emptyOverview.bestDay, null);

  const activities = [
    makeAct({ id: '1', activityDate: '2026-12-23', completed: true, category: 'Learning' }),
    makeAct({ id: '2', activityDate: '2026-12-24', completed: true, category: 'Projects' }),
    makeAct({ id: '3', activityDate: '2026-12-25', completed: true, category: 'Learning' }),
    makeAct({ id: '4', activityDate: '2026-12-25', completed: false, category: 'Tasks' }),
  ];
  assert.equal(computeLongestStreak(activities), 3);

  const overview = computeAnalyticsOverview(
    activities,
    [
      { id: 'g1', title: 'Ship MVP', category: 'Projects', status: 'completed', priority: 'high', source: 'manual', createdAt: '' },
      { id: 'g2', title: 'Read 10 papers', category: 'Learning', status: 'active', priority: 'medium', source: 'manual', createdAt: '' },
    ],
    [{ id: 'a1', title: 'Launched v1', achievedOn: '2026-12-25', createdAt: '' }],
    [{ gameKey: 'memory_match', score: 880 }],
    ref
  );
  assert.equal(overview.activitiesCompleted, 3);
  assert.equal(overview.activitiesPending, 1);
  assert.equal(overview.goalCompletionRate, 50);
  assert.equal(overview.learningActiveDaysLast30, 2);
  assert.equal(overview.bestDay?.date, '2026-12-25');
  assert.equal(overview.bestGameScores.memory_match, 880);
  assert.equal(overview.bestGameScores.pattern_recognition, null);
});

test('buildWeeklyRecap and buildYearlyRecap aggregate strictly from recorded entries', () => {
  const ref = new Date(2026, 11, 25);
  const activities = [
    makeAct({ id: '1', activityDate: '2026-12-24', completed: true, category: 'AI', isMilestone: true, durationMinutes: 45, goalId: 'g1' }),
    makeAct({ id: '2', activityDate: '2026-12-25', completed: false, category: 'Design' }),
    makeAct({ id: '3', activityDate: '2026-03-10', completed: true, category: 'AI', durationMinutes: 60 }),
  ];
  const goals = [
    { id: 'g1', title: 'Build prototype', category: 'AI', status: 'completed' as const, priority: 'high' as const, source: 'manual' as const, createdAt: '' },
  ];
  const achievements = [
    { id: 'ach1', title: 'First demo day', achievedOn: '2026-12-24', createdAt: '' },
  ];

  const weekly = buildWeeklyRecap(activities, goals, achievements, ref);
  assert.equal(weekly.activitiesCompleted, 1);
  assert.equal(weekly.outstandingActivities, 1);
  assert.equal(weekly.goalsProgressed, 1);
  assert.equal(weekly.mostActiveCategories[0].category, 'AI');
  assert.equal(weekly.completedDelta, null); // no prior week data

  const yearly = buildYearlyRecap(activities, goals, achievements, 2026);
  assert.equal(yearly.totalActivities, 3);
  assert.equal(yearly.totalCompleted, 2);
  assert.equal(yearly.goalsCompleted, 1);
  assert.equal(yearly.mostExploredInterests[0].label, 'AI');
  assert.equal(yearly.personalMilestones.length, 2);
  assert.equal(yearly.monthHighlights.filter((m) => m.hasRecords).length, 2);
});

test('sanitizeAnalyticsEvent strips sensitive keys and rejects unknown events', () => {
  assert.equal(sanitizeAnalyticsEvent('memo_body_dump', { body: 'secret note' }), null);
  const cleaned = sanitizeAnalyticsEvent('activity_completed', {
    category: 'Projects',
    title: 'Private journal title',
    email: 'founder@example.com',
    url: 'https://private.example.com',
    is_milestone: true,
    note: 'Sensitive text',
  });
  assert.deepEqual(cleaned, {
    name: 'activity_completed',
    params: { category: 'Projects', is_milestone: true },
  });
});

test('friendly error mappers hide raw SQL/provider strings from end users', () => {
  assert.equal(
    toFriendlyAuthError({ message: 'Invalid login credentials' }),
    'Incorrect email address or password. Please check and try again.'
  );
  assert.equal(
    toFriendlySaveError({ message: 'ERROR: PGRST116 violate RLS policy on relation public.memos' }),
    "We couldn't save your changes. Please try again."
  );
  assert.equal(
    toFriendlySaveError({ message: 'Please upload a JPG, PNG, WebP, or GIF image.' }),
    'Please upload a JPG, PNG, WebP, or GIF image.'
  );
});
