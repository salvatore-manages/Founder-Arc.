import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatTimerClock,
  getActiveLayoutPreset,
  getFounderProfileMeta,
  getPresetInitialSeconds,
  isRandomReminderWindowOpen,
  isTimeInQuietHours,
  normalizeVisualMode,
} from './ecosystemLogic';
import {
  DEFAULT_LAYOUT_PRESETS,
  DEFAULT_TIMER_PRESETS,
  FOUNDER_PROFILE_OPTIONS,
  FREE_ALTERNATIVES_CATEGORIES,
  FREE_ALTERNATIVES_LIST,
  VERIFIED_ECOSYSTEM_GUIDES,
} from '../constants/ecosystem';
import { computeCompanionStatus, computeEarnedFood, createDefaultCompanion } from './petLogic';

describe('Ecosystem domain logic', () => {
  it('defines all 14 founder profiles including Custom Profile', () => {
    assert.equal(FOUNDER_PROFILE_OPTIONS.length, 14);
    assert.ok(FOUNDER_PROFILE_OPTIONS.some((p) => p.id === 'Custom Profile'));
    assert.equal(getFounderProfileMeta('AI Engineer').recommendedMode, 'analytical');
    assert.equal(getFounderProfileMeta(undefined).id, 'Generalist Founder');
  });

  it('normalizes visual modes and maps legacy preferences cleanly', () => {
    assert.equal(normalizeVisualMode('glass'), 'glass');
    assert.equal(normalizeVisualMode('garden'), 'garden');
    assert.equal(normalizeVisualMode('unknown', 'Analytical'), 'analytical');
    assert.equal(normalizeVisualMode('unknown', 'Colorful and Organized'), 'glass');
    assert.equal(normalizeVisualMode(undefined, 'Calendar-focused'), 'garden');
    assert.equal(normalizeVisualMode(undefined), 'minimal');
  });

  it('returns active layout preset or falls back safely', () => {
    const deepWork = getActiveLayoutPreset(DEFAULT_LAYOUT_PRESETS, 'deep-work');
    assert.equal(deepWork.name, 'Deep Work');
    const fallback = getActiveLayoutPreset(DEFAULT_LAYOUT_PRESETS, 'missing-id');
    assert.equal(fallback.id, DEFAULT_LAYOUT_PRESETS[0].id);
  });

  it('formats timer clock and computes preset durations accurately', () => {
    assert.equal(formatTimerClock(0), '00:00');
    assert.equal(formatTimerClock(125), '02:05');
    assert.equal(formatTimerClock(3661), '01:01:01');
    assert.equal(getPresetInitialSeconds(DEFAULT_TIMER_PRESETS[1]), 25 * 60);
    const stopwatch = DEFAULT_TIMER_PRESETS.find((p) => p.mode === 'stopwatch')!;
    assert.equal(getPresetInitialSeconds(stopwatch), 0);
  });

  it('enforces quiet hours and randomized reminder eligibility', () => {
    assert.equal(isTimeInQuietHours(23 * 60, '22:00', '07:00'), true);
    assert.equal(isTimeInQuietHours(6 * 60 + 30, '22:00', '07:00'), true);
    assert.equal(isTimeInQuietHours(14 * 60, '22:00', '07:00'), false);

    const mondayNoon = new Date(2026, 11, 21, 12, 0); // Monday 12:00
    assert.equal(
      isRandomReminderWindowOpen({
        settings: {
          enabled: true,
          eligibleDays: ['Mon', 'Tue'],
          startTime: '09:00',
          endTime: '18:00',
          maxPerDay: 2,
          style: 'friendly',
        },
        now: mondayNoon,
        sentTodayCount: 1,
        quietHoursStart: '22:00',
        quietHoursEnd: '07:00',
      }),
      true
    );

    assert.equal(
      isRandomReminderWindowOpen({
        settings: {
          enabled: true,
          eligibleDays: ['Mon'],
          startTime: '09:00',
          endTime: '18:00',
          maxPerDay: 2,
          style: 'friendly',
        },
        now: mondayNoon,
        sentTodayCount: 2,
      }),
      false
    );
  });

  it('tracks companion food strictly from real progress without going negative', () => {
    assert.equal(
      computeEarnedFood({
        completedActivities: 3,
        completedGoals: 1,
        memosCount: 2,
        achievementsCount: 1,
        focusSessionsCount: 2,
      }),
      2 + 3 + 3 + 1 + 2 + 2
    );

    const baseProfile = { ...createDefaultCompanion('Kiki'), foodInventory: 0, totalMealsFed: 2 };
    const status = computeCompanionStatus({
      activities: [],
      goals: [],
      profile: baseProfile,
    });
    assert.equal(status.foodInventory, 0);
    assert.equal(status.totalMealsFed, 2);
    assert.ok(status.unlockedAnimations.includes('treat_crunch'));
    assert.ok(status.speechBubbles.length >= 3);
  });

  it('ships all 13 free-alternative categories and verified Guides A-D including PixelLabs note', () => {
    assert.equal(FREE_ALTERNATIVES_CATEGORIES.length, 13);
    const coveredCategories = new Set(FREE_ALTERNATIVES_LIST.map((i) => i.category));
    for (const cat of FREE_ALTERNATIVES_CATEGORIES) {
      assert.ok(coveredCategories.has(cat), `Missing alternative for category ${cat}`);
    }
    const zorcha = VERIFIED_ECOSYSTEM_GUIDES.find((g) => g.id === 'guide-zorcha-ig');
    const pixel = VERIFIED_ECOSYSTEM_GUIDES.find((g) => g.id === 'guide-free-ai-video');
    assert.ok(zorcha && zorcha.verificationStatus === 'verified');
    assert.ok(pixel && pixel.verificationStatus === 'requires_verification');
  });
});
