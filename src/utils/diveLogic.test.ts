import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeBalancedLeaderboardScore,
  createBlankPublicProfile,
  normalizeTags,
  reorderItems,
  sanitizeExternalUrl,
  stripPrivateFields,
  validateAssetFile,
  validateUsername,
} from './diveLogic';

test('validateUsername enforces length, safe characters, and reserved names', () => {
  assert.equal(validateUsername('@Maya_Builds').valid, true);
  assert.equal(validateUsername('@Maya_Builds').normalized, 'maya_builds');
  assert.equal(validateUsername('ab').valid, false);
  assert.equal(validateUsername('admin').valid, false);
  assert.equal(validateUsername('dive').valid, false);
  assert.equal(validateUsername('bad name!').valid, false);
  assert.equal(validateUsername('-leading').valid, false);
});

test('sanitizeExternalUrl accepts http/https and blocks unsafe schemes and credentials', () => {
  assert.equal(sanitizeExternalUrl('https://founderarc.app').valid, true);
  assert.equal(sanitizeExternalUrl('example.com/project').url, 'https://example.com/project');
  assert.equal(sanitizeExternalUrl('javascript:alert(1)').valid, false);
  assert.equal(sanitizeExternalUrl('data:text/html,<h1>x</h1>').valid, false);
  assert.equal(sanitizeExternalUrl('https://user:pass@example.com').valid, false);
  assert.equal(sanitizeExternalUrl('').url, null);
});

test('validateAssetFile restricts MIME types and 5 MB max size', () => {
  assert.equal(validateAssetFile({ type: 'image/png', size: 1024 * 500 }).valid, true);
  assert.equal(validateAssetFile({ type: 'image/svg+xml', size: 1024 }).valid, false);
  assert.equal(validateAssetFile({ type: 'application/pdf', size: 1024 }).valid, false);
  assert.equal(validateAssetFile({ type: 'image/jpeg', size: 6 * 1024 * 1024 }).valid, false);
  assert.equal(validateAssetFile({ type: 'image/webp', size: 0 }).valid, false);
});

test('reorderItems and normalizeTags behave deterministically', () => {
  assert.deepEqual(reorderItems(['a', 'b', 'c'], 0, 2), ['b', 'c', 'a']);
  assert.deepEqual(reorderItems(['a', 'b'], 0, 5), ['a', 'b']);
  assert.deepEqual(normalizeTags('AI, ai, Design, , Software '), ['AI', 'Design', 'Software']);
});

test('stripPrivateFields drops tel:, mailto:, and unsafe links', () => {
  const base = createBlankPublicProfile('user-1234', 'Maya');
  const cleaned = stripPrivateFields({
    ...base,
    socialLinks: [
      { id: '1', label: 'Phone', url: 'tel:+15551234567' },
      { id: '2', label: 'Email', url: 'mailto:maya@private.com' },
      { id: '3', label: 'Bad', url: 'javascript:void(0)' },
      { id: '4', label: 'GitHub', url: 'https://github.com/maya' },
    ],
  });
  assert.equal(cleaned.socialLinks.length, 1);
  assert.equal(cleaned.socialLinks[0].label, 'GitHub');
});

test('computeBalancedLeaderboardScore rewards balance and caps spammy overwork', () => {
  const now = new Date('2026-12-27T12:00:00Z');
  // 25 tasks on a SINGLE day only earns 1 consistency day (10 pts), NOT 250 pts!
  const spammySameDay = Array.from({ length: 25 }, (_, i) => ({
    id: `a-${i}`,
    title: `Task ${i}`,
    category: 'Tasks',
    activityDate: '2026-12-26',
    priority: 'medium' as const,
    completed: true,
    createdAt: now.toISOString(),
  }));

  const res = computeBalancedLeaderboardScore({
    activities: spammySameDay,
    goals: [
      {
        id: 'g-1',
        title: 'Launch MVP',
        category: 'Projects',
        status: 'completed',
        priority: 'high',
        source: 'manual',
        createdAt: now.toISOString(),
      },
    ],
    achievements: [
      {
        id: 'ac-1',
        title: 'First user',
        achievedOn: '2026-12-25',
        createdAt: now.toISOString(),
      },
    ],
    projects: [
      {
        id: 'p-1',
        userId: 'u1',
        title: 'Demo',
        shortDescription: 'Public',
        description: '',
        category: 'Software',
        status: 'Launched',
        resourceLinks: [],
        visibility: 'public',
        displayOrder: 0,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      },
      {
        id: 'p-2',
        userId: 'u1',
        title: 'Secret',
        shortDescription: 'Private',
        description: '',
        category: 'Software',
        status: 'Launched',
        resourceLinks: [],
        visibility: 'private',
        displayOrder: 1,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      },
    ],
    totalMealsFed: 20, // weekly cap should limit companion points to 15
    period: 'weekly',
    now,
  });

  assert.equal(res.consistency, 10);
  assert.equal(res.goals, 25);
  assert.equal(res.achievements, 20);
  assert.equal(res.projects, 35); // private project excluded!
  assert.equal(res.companion, 15); // capped at 15/week
  assert.equal(res.total, 105);
});
