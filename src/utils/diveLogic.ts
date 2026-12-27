import {
  CustomProfileSection,
  FounderProject,
  LeaderboardBreakdown,
  ProjectStatus,
  PublicProfile,
} from '../types/dive';
import { AchievementRecord, ActivityRecord, UserGoal } from '../types/founder';

export const RESERVED_USERNAMES = new Set([
  'admin',
  'administrator',
  'support',
  'help',
  'api',
  'auth',
  'login',
  'signup',
  'settings',
  'dive',
  'leaderboard',
  'profile',
  'profiles',
  'projects',
  'memo',
  'more',
  'home',
  'founderarc',
  'founder-arc',
  'foundo',
  'system',
  'null',
  'undefined',
]);

export const PROJECT_STATUSES: ProjectStatus[] = [
  'Idea',
  'Planning',
  'Building',
  'Prototype',
  'Launched',
  'Completed',
  'Paused',
];

export const PROJECT_CATEGORIES = [
  'AI & ML',
  'Software',
  'Cybersecurity',
  'Automation',
  'Design',
  'Video & Media',
  'Marketing',
  'Finance',
  'Hardware',
  'Research',
  'No-code',
  'Education',
  'Other',
];

export const OPTIONAL_SECTION_SUGGESTIONS: { title: string; placeholder: string }[] = [
  { title: 'About me', placeholder: 'Share your background, curiosity, or what drives you.' },
  { title: "What I'm building", placeholder: 'Describe your current experiment, product, or study track.' },
  { title: 'My journey', placeholder: 'Key turning points, lessons learned, or chapters so far.' },
  { title: 'My interests', placeholder: 'Topics you love researching, debating, or exploring.' },
  { title: 'My current goals', placeholder: 'Optional public goals you want to share openly.' },
];

export const SOCIAL_PLATFORM_OPTIONS = [
  'Website',
  'GitHub',
  'X / Twitter',
  'LinkedIn',
  'YouTube',
  'Instagram',
  'Substack',
  'Portfolio',
  'Other',
];

export const REPORT_REASONS = [
  'Spam',
  'Unsafe link',
  'Impersonation',
  'Harassment',
  'Misleading',
  'Other',
] as const;

export const ALLOWED_ASSET_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);
export const MAX_ASSET_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateUsername(raw: string): { valid: boolean; normalized: string; error?: string } {
  const normalized = raw.trim().toLowerCase().replace(/^@+/, '');
  if (!normalized) {
    return { valid: false, normalized, error: 'Username is required.' };
  }
  if (normalized.length < 3 || normalized.length > 30) {
    return { valid: false, normalized, error: 'Username must be between 3 and 30 characters.' };
  }
  if (!/^[a-z0-9][a-z0-9_-]{2,29}$/.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'Start with a letter or number; use only lowercase letters, numbers, hyphens, or underscores.',
    };
  }
  if (RESERVED_USERNAMES.has(normalized)) {
    return { valid: false, normalized, error: 'That username is reserved. Please pick another.' };
  }
  return { valid: true, normalized };
}

/**
 * Validates external URLs strictly for http:/https: schemes and rejects javascript:, data:, vbscript:,
 * embedded credentials, or malformed URLs.
 */
export function sanitizeExternalUrl(raw: string): { valid: boolean; url: string | null; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: true, url: null };
  }
  const withScheme = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : /^[a-z][a-z0-9+.-]*:/i.test(trimmed)
      ? trimmed // keep explicit non-http scheme so it gets rejected below
      : `https://${trimmed}`;

  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { valid: false, url: null, error: 'Only http:// and https:// links are allowed.' };
    }
    if (parsed.username || parsed.password) {
      return { valid: false, url: null, error: 'Links cannot include embedded usernames or passwords.' };
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return { valid: false, url: null, error: 'Please enter a valid web address (e.g. https://example.com).' };
    }
    return { valid: true, url: parsed.toString() };
  } catch {
    return { valid: false, url: null, error: 'Please enter a valid web address.' };
  }
}

export function validateAssetFile(file: { type: string; size: number; name?: string }): {
  valid: boolean;
  error?: string;
} {
  if (!ALLOWED_ASSET_MIME_TYPES.has(file.type)) {
    return { valid: false, error: 'Please upload a JPEG, PNG, WebP, or GIF image.' };
  }
  if (file.size <= 0) {
    return { valid: false, error: 'The selected image file is empty.' };
  }
  if (file.size > MAX_ASSET_FILE_BYTES) {
    return { valid: false, error: 'Images must be 5 MB or smaller.' };
  }
  return { valid: true };
}

export function normalizeTags(raw: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of raw.split(',')) {
    const cleaned = part.trim().slice(0, 36);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(cleaned);
    if (out.length >= 16) break;
  }
  return out;
}

export function reorderItems<T>(list: T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= list.length ||
    toIndex >= list.length ||
    fromIndex === toIndex
  ) {
    return list;
  }
  const copy = [...list];
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved);
  return copy;
}

export function normalizeSectionOrder(sections: CustomProfileSection[]): CustomProfileSection[] {
  return sections.map((s, idx) => ({ ...s, order: idx }));
}

export function createBlankPublicProfile(userId: string, displayName: string, emailHint?: string): PublicProfile {
  const baseSlug = (displayName || emailHint?.split('@')[0] || 'founder')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 20);
  const suffix = userId.replace(/[^a-z0-9]/gi, '').slice(0, 4).toLowerCase() || '01';
  const username = baseSlug.length >= 3 && !RESERVED_USERNAMES.has(baseSlug) ? `${baseSlug}-${suffix}` : `builder-${suffix}`;
  const now = new Date().toISOString();
  return {
    userId,
    username,
    displayName: displayName || 'Builder',
    bio: '',
    avatarPath: null,
    avatarUrl: null,
    coverPath: null,
    coverUrl: null,
    customSections: [],
    interests: [],
    skills: [],
    socialLinks: [],
    externalLinks: [],
    featuredAchievements: [],
    visibility: 'private',
    leaderboardOptIn: false,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Strips any accidental private fields (email, phone) from public profile payloads.
 */
export function stripPrivateFields(profile: PublicProfile): PublicProfile {
  const cleanSocial = profile.socialLinks.filter((l) => {
    const u = l.url.trim().toLowerCase();
    return !u.startsWith('tel:') && !u.startsWith('mailto:') && sanitizeExternalUrl(l.url).valid;
  });
  const cleanExternal = profile.externalLinks.filter((l) => {
    const u = l.url.trim().toLowerCase();
    return !u.startsWith('tel:') && !u.startsWith('mailto:') && sanitizeExternalUrl(l.url).valid;
  });
  return {
    userId: profile.userId,
    username: profile.username,
    displayName: profile.displayName.trim(),
    bio: profile.bio.trim(),
    avatarPath: profile.avatarPath ?? null,
    avatarUrl: profile.avatarUrl ?? null,
    coverPath: profile.coverPath ?? null,
    coverUrl: profile.coverUrl ?? null,
    customSections: profile.customSections.map((s, idx) => ({
      id: s.id,
      title: s.title.trim(),
      content: s.content.trim(),
      visible: Boolean(s.visible),
      order: idx,
    })),
    interests: profile.interests.slice(0, 16),
    skills: profile.skills.slice(0, 16),
    socialLinks: cleanSocial,
    externalLinks: cleanExternal,
    featuredAchievements: profile.featuredAchievements.slice(0, 12),
    visibility: profile.visibility,
    leaderboardOptIn: Boolean(profile.leaderboardOptIn),
    createdAt: profile.createdAt,
    updatedAt: profile.updatedAt,
  };
}

/**
 * Balanced, anti-overwork scoring preview mirroring the server-side refresh_my_leaderboard_score RPC.
 * Rest days are never penalized; daily caps prevent rewarding task spam.
 */
export function computeBalancedLeaderboardScore(input: {
  activities: ActivityRecord[];
  goals: UserGoal[];
  achievements: AchievementRecord[];
  projects: FounderProject[];
  totalMealsFed: number;
  period: 'weekly' | 'monthly' | 'all_time';
  now?: Date;
}): LeaderboardBreakdown {
  const ref = input.now ?? new Date();
  const cutoff =
    input.period === 'weekly'
      ? new Date(ref.getTime() - 7 * 86400000)
      : input.period === 'monthly'
        ? new Date(ref.getTime() - 30 * 86400000)
        : new Date('2000-01-01T00:00:00Z');

  // Unique active days (prevents rewarding 40 tasks crammed into 1 day)
  const activeDays = new Set<string>();
  const learningDays = new Set<string>();
  for (const act of input.activities) {
    if (!act.completed) continue;
    const d = new Date(`${act.activityDate}T12:00:00Z`);
    if (d < cutoff) continue;
    activeDays.add(act.activityDate);
    if (/learning|research|reading|study/i.test(act.category)) {
      learningDays.add(act.activityDate);
    }
  }

  const completedGoals = input.goals.filter((g) => {
    if (g.status !== 'completed') return false;
    return input.period === 'all_time' || new Date(g.createdAt) >= cutoff;
  }).length;

  const achievementsCount = input.achievements.filter((a) => {
    if (input.period === 'all_time') return true;
    return new Date(`${a.achievedOn}T12:00:00Z`) >= cutoff;
  }).length;

  const dedupedProjects = new Set<string>();
  let rawProjectPts = 0;
  for (const p of input.projects) {
    if (p.visibility !== 'public') continue;
    if (!['Building', 'Prototype', 'Launched', 'Completed'].includes(p.status)) continue;
    const key = `${p.id}:${p.status}`;
    if (dedupedProjects.has(key)) continue;
    dedupedProjects.add(key);
    rawProjectPts += p.status === 'Launched' || p.status === 'Completed' ? 35 : 20;
  }

  const caps =
    input.period === 'weekly'
      ? { consistency: 50, goals: 100, learning: 60, projects: 70, achievements: 80, companion: 15 }
      : input.period === 'monthly'
        ? { consistency: 200, goals: 300, learning: 180, projects: 210, achievements: 240, companion: 60 }
        : { consistency: 100000, goals: 100000, learning: 100000, projects: 100000, achievements: 100000, companion: 250 };

  const consistency = Math.min(activeDays.size * 10, caps.consistency);
  const goals = Math.min(completedGoals * 25, caps.goals);
  const learning = Math.min(learningDays.size * 15, caps.learning);
  const projects = Math.min(rawProjectPts, caps.projects);
  const achievements = Math.min(achievementsCount * 20, caps.achievements);
  const companion = Math.min(Math.max(0, input.totalMealsFed) * 5, caps.companion);

  return {
    consistency,
    goals,
    learning,
    projects,
    achievements,
    companion,
    total: consistency + goals + learning + projects + achievements + companion,
  };
}

export function getStatusBadgeStyle(status: ProjectStatus): string {
  switch (status) {
    case 'Launched':
    case 'Completed':
      return 'bg-[#E4F0E6] text-[#1F4229] border-[#BBD5C1]';
    case 'Building':
    case 'Prototype':
      return 'bg-[#E4EEF7] text-[#284D74] border-[#B4CCE4]';
    case 'Planning':
    case 'Idea':
      return 'bg-[#F3EEFA] text-[#4B3E7F] border-[#D8CEEE]';
    case 'Paused':
      return 'bg-[#EFEAE0] text-[#5C5850] border-[#D4CCC0]';
  }
}

export function isDiveSchemaMissingError(err: unknown): boolean {
  const msg = String((err as { message?: string; code?: string } | null)?.message ?? err ?? '');
  const code = String((err as { code?: string } | null)?.code ?? '');
  return (
    code === 'PGRST205' ||
    code === '42P01' ||
    /does not exist|schema cache|Could not find the table|not found/i.test(msg)
  );
}
