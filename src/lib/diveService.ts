import {
  CustomProfileSection,
  DiveDraftBundle,
  DiveSchemaResult,
  FounderProject,
  LeaderboardEntry,
  LeaderboardEvent,
  LeaderboardPeriod,
  ProfileLinkItem,
  ProfileVisibility,
  ProjectStatus,
  PublicProfile,
  ReportReason,
} from '../types/dive';
import { StorageMode } from '../types/founder';
import {
  createBlankPublicProfile,
  isDiveSchemaMissingError,
  sanitizeExternalUrl,
  stripPrivateFields,
  validateAssetFile,
  validateUsername,
} from '../utils/diveLogic';
import { supabase } from './supabase';

export const DIVE_ASSETS_BUCKET = 'dive-public-assets';
const LOCAL_DRAFT_KEY = 'founder_arc_dive_draft_v1';

function getPublicAssetUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (/^https?:\/\//i.test(path) || path.startsWith('data:image/')) return path;
  if (!supabase) return null;
  const { data } = supabase.storage.from(DIVE_ASSETS_BUCKET).getPublicUrl(path);
  return data?.publicUrl ?? null;
}

function mapProfileRow(row: Record<string, unknown>): PublicProfile {
  const avatarPath = (row.avatar_path as string | null) ?? null;
  const coverPath = (row.cover_path as string | null) ?? null;
  const rawSections = Array.isArray(row.custom_sections) ? row.custom_sections : [];
  const sections: CustomProfileSection[] = rawSections
    .map((s: Record<string, unknown>, idx: number) => ({
      id: String(s?.id ?? `sec-${idx}`),
      title: String(s?.title ?? 'Untitled section'),
      content: String(s?.content ?? ''),
      visible: s?.visible !== false,
      order: typeof s?.order === 'number' ? s.order : idx,
    }))
    .sort((a, b) => a.order - b.order);

  const mapLinks = (val: unknown): ProfileLinkItem[] => {
    if (!Array.isArray(val)) return [];
    return val
      .map((item: Record<string, unknown>, idx: number) => ({
        id: String(item?.id ?? `lnk-${idx}`),
        label: String(item?.label ?? item?.platform ?? 'Link'),
        url: String(item?.url ?? ''),
        platform: item?.platform ? String(item.platform) : undefined,
      }))
      .filter((l) => Boolean(l.url) && sanitizeExternalUrl(l.url).valid);
  };

  return {
    userId: String(row.user_id),
    username: String(row.username ?? ''),
    displayName: String(row.display_name ?? ''),
    bio: String(row.bio ?? ''),
    avatarPath,
    avatarUrl: getPublicAssetUrl(avatarPath),
    coverPath,
    coverUrl: getPublicAssetUrl(coverPath),
    customSections: sections,
    interests: Array.isArray(row.interests) ? row.interests.map(String) : [],
    skills: Array.isArray(row.skills) ? row.skills.map(String) : [],
    socialLinks: mapLinks(row.social_links),
    externalLinks: mapLinks(row.external_links),
    featuredAchievements: Array.isArray(row.featured_achievements)
      ? row.featured_achievements.map(String)
      : [],
    visibility: (['public', 'unlisted', 'private'].includes(String(row.visibility))
      ? String(row.visibility)
      : 'private') as ProfileVisibility,
    leaderboardOptIn: Boolean(row.leaderboard_opt_in),
    createdAt: String(row.created_at ?? new Date().toISOString()),
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  };
}

function mapProjectRow(row: Record<string, unknown>): FounderProject {
  const thumbPath = (row.thumbnail_path as string | null) ?? null;
  const rawLinks = Array.isArray(row.resource_links) ? row.resource_links : [];
  const resourceLinks: ProfileLinkItem[] = rawLinks
    .map((l: Record<string, unknown>, idx: number) => ({
      id: String(l?.id ?? `res-${idx}`),
      label: String(l?.label ?? 'Resource'),
      url: String(l?.url ?? ''),
    }))
    .filter((l) => Boolean(l.url) && sanitizeExternalUrl(l.url).valid);

  const authorObj = row.public_profiles as Record<string, unknown> | undefined;

  return {
    id: String(row.id),
    userId: String(row.user_id),
    title: String(row.title ?? ''),
    shortDescription: String(row.short_description ?? ''),
    description: String(row.description ?? ''),
    category: String(row.category ?? 'Software'),
    status: String(row.status ?? 'Building') as ProjectStatus,
    thumbnailPath: thumbPath,
    thumbnailUrl: getPublicAssetUrl(thumbPath),
    websiteUrl: (row.website_url as string | null) ?? null,
    repositoryUrl: (row.repository_url as string | null) ?? null,
    resourceLinks,
    visibility: (['public', 'unlisted', 'private'].includes(String(row.visibility))
      ? String(row.visibility)
      : 'private') as ProfileVisibility,
    displayOrder: typeof row.display_order === 'number' ? row.display_order : 0,
    createdAt: String(row.created_at ?? new Date().toISOString()),
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
    authorUsername: authorObj?.username ? String(authorObj.username) : undefined,
    authorDisplayName: authorObj?.display_name ? String(authorObj.display_name) : undefined,
  };
}

export function loadLocalDiveDraft(userId: string, displayName: string, email?: string): DiveDraftBundle {
  try {
    const raw = localStorage.getItem(`${LOCAL_DRAFT_KEY}_${userId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as DiveDraftBundle;
      if (parsed?.profile?.userId === userId) {
        return {
          profile: parsed.profile,
          projects: Array.isArray(parsed.projects) ? parsed.projects : [],
        };
      }
    }
  } catch {
    // Ignore storage read issues
  }
  return {
    profile: createBlankPublicProfile(userId, displayName, email),
    projects: [],
  };
}

export function saveLocalDiveDraft(bundle: DiveDraftBundle): void {
  try {
    localStorage.setItem(`${LOCAL_DRAFT_KEY}_${bundle.profile.userId}`, JSON.stringify(bundle));
  } catch {
    // Ignore storage quota issues
  }
}

export async function fetchMyDiveData(
  storageMode: StorageMode,
  userId: string,
  displayName: string,
  email?: string
): Promise<DiveSchemaResult<DiveDraftBundle>> {
  const fallback = loadLocalDiveDraft(userId, displayName, email);
  if (storageMode !== 'supabase' || !supabase) {
    return { data: fallback, schemaReady: false };
  }

  const [profRes, projRes] = await Promise.all([
    supabase.from('public_profiles').select('*').eq('user_id', userId).maybeSingle(),
    supabase
      .from('founder_projects')
      .select('*')
      .eq('user_id', userId)
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: false }),
  ]);

  if (profRes.error && isDiveSchemaMissingError(profRes.error)) {
    return { data: fallback, schemaReady: false };
  }
  if (projRes.error && isDiveSchemaMissingError(projRes.error)) {
    return { data: fallback, schemaReady: false };
  }
  if (profRes.error || projRes.error) {
    return {
      data: fallback,
      schemaReady: true,
      error: profRes.error?.message ?? projRes.error?.message,
    };
  }

  const profile = profRes.data
    ? mapProfileRow(profRes.data as Record<string, unknown>)
    : fallback.profile;
  const projects = (projRes.data ?? []).map((r) => mapProjectRow(r as Record<string, unknown>));

  saveLocalDiveDraft({ profile, projects });
  return { data: { profile, projects }, schemaReady: true };
}

export async function checkUsernameAvailable(
  storageMode: StorageMode,
  username: string,
  currentUserId: string
): Promise<{ available: boolean; error?: string; schemaReady: boolean }> {
  const check = validateUsername(username);
  if (!check.valid) return { available: false, error: check.error, schemaReady: true };
  if (storageMode !== 'supabase' || !supabase) {
    return { available: true, schemaReady: false };
  }

  const { data, error } = await supabase
    .from('public_profiles')
    .select('user_id')
    .ilike('username', check.normalized)
    .limit(1)
    .maybeSingle();

  if (error) {
    if (isDiveSchemaMissingError(error)) return { available: true, schemaReady: false };
    return { available: false, error: 'Could not verify username availability right now.', schemaReady: true };
  }

  if (data && String(data.user_id) !== currentUserId) {
    return { available: false, error: `@${check.normalized} is already taken.`, schemaReady: true };
  }
  return { available: true, schemaReady: true };
}

export async function saveMyPublicProfile(
  storageMode: StorageMode,
  profile: PublicProfile,
  existingProjects: FounderProject[]
): Promise<{ ok: boolean; profile: PublicProfile; schemaReady: boolean; error?: string }> {
  const check = validateUsername(profile.username);
  if (!check.valid) {
    return { ok: false, profile, schemaReady: true, error: check.error };
  }
  const clean = stripPrivateFields({
    ...profile,
    username: check.normalized,
    updatedAt: new Date().toISOString(),
  });

  saveLocalDiveDraft({ profile: clean, projects: existingProjects });

  if (storageMode !== 'supabase' || !supabase) {
    return { ok: true, profile: clean, schemaReady: false };
  }

  const payload = {
    user_id: clean.userId,
    username: clean.username,
    display_name: clean.displayName,
    bio: clean.bio,
    avatar_path: clean.avatarPath ?? null,
    cover_path: clean.coverPath ?? null,
    custom_sections: clean.customSections,
    interests: clean.interests,
    skills: clean.skills,
    social_links: clean.socialLinks,
    external_links: clean.externalLinks,
    featured_achievements: clean.featuredAchievements,
    visibility: clean.visibility,
    leaderboard_opt_in: clean.leaderboardOptIn,
  };

  const { data, error } = await supabase
    .from('public_profiles')
    .upsert(payload, { onConflict: 'user_id' })
    .select('*')
    .single();

  if (error) {
    if (isDiveSchemaMissingError(error)) {
      return { ok: true, profile: clean, schemaReady: false };
    }
    if (/unique|duplicate/i.test(error.message)) {
      return { ok: false, profile: clean, schemaReady: true, error: `@${clean.username} is already taken.` };
    }
    return { ok: false, profile: clean, schemaReady: true, error: error.message };
  }

  const saved = mapProfileRow(data as Record<string, unknown>);
  saveLocalDiveDraft({ profile: saved, projects: existingProjects });
  return { ok: true, profile: saved, schemaReady: true };
}

export async function saveMyProject(
  storageMode: StorageMode,
  project: FounderProject,
  myProfile: PublicProfile,
  allProjects: FounderProject[]
): Promise<{ ok: boolean; project: FounderProject; schemaReady: boolean; error?: string }> {
  const title = project.title.trim();
  if (!title) {
    return { ok: false, project, schemaReady: true, error: 'Project title is required.' };
  }
  const webCheck = sanitizeExternalUrl(project.websiteUrl ?? '');
  if (!webCheck.valid) return { ok: false, project, schemaReady: true, error: `Website URL: ${webCheck.error}` };
  const repoCheck = sanitizeExternalUrl(project.repositoryUrl ?? '');
  if (!repoCheck.valid) return { ok: false, project, schemaReady: true, error: `Repository URL: ${repoCheck.error}` };

  const cleanResources = project.resourceLinks.filter(
    (l) => l.url.trim() && sanitizeExternalUrl(l.url).valid
  );

  const normalized: FounderProject = {
    ...project,
    title,
    shortDescription: project.shortDescription.trim().slice(0, 220),
    description: project.description.trim().slice(0, 3000),
    websiteUrl: webCheck.url,
    repositoryUrl: repoCheck.url,
    resourceLinks: cleanResources,
    updatedAt: new Date().toISOString(),
  };

  const nextLocal = allProjects.some((p) => p.id === normalized.id)
    ? allProjects.map((p) => (p.id === normalized.id ? normalized : p))
    : [normalized, ...allProjects];
  saveLocalDiveDraft({ profile: myProfile, projects: nextLocal });

  if (storageMode !== 'supabase' || !supabase) {
    return { ok: true, project: normalized, schemaReady: false };
  }

  const { data, error } = await supabase
    .from('founder_projects')
    .upsert(
      {
        id: normalized.id,
        user_id: normalized.userId,
        title: normalized.title,
        short_description: normalized.shortDescription,
        description: normalized.description,
        category: normalized.category,
        status: normalized.status,
        thumbnail_path: normalized.thumbnailPath ?? null,
        website_url: normalized.websiteUrl ?? null,
        repository_url: normalized.repositoryUrl ?? null,
        resource_links: normalized.resourceLinks,
        visibility: normalized.visibility,
        display_order: normalized.displayOrder,
      },
      { onConflict: 'id' }
    )
    .select('*')
    .single();

  if (error) {
    if (isDiveSchemaMissingError(error)) {
      return { ok: true, project: normalized, schemaReady: false };
    }
    return { ok: false, project: normalized, schemaReady: true, error: error.message };
  }

  const saved = mapProjectRow(data as Record<string, unknown>);
  return { ok: true, project: saved, schemaReady: true };
}

export async function deleteMyProject(
  storageMode: StorageMode,
  projectId: string,
  myProfile: PublicProfile,
  allProjects: FounderProject[]
): Promise<{ ok: boolean; schemaReady: boolean; error?: string }> {
  const nextLocal = allProjects.filter((p) => p.id !== projectId);
  saveLocalDiveDraft({ profile: myProfile, projects: nextLocal });

  if (storageMode !== 'supabase' || !supabase) {
    return { ok: true, schemaReady: false };
  }
  const { error } = await supabase.from('founder_projects').delete().eq('id', projectId);
  if (error) {
    if (isDiveSchemaMissingError(error)) return { ok: true, schemaReady: false };
    return { ok: false, schemaReady: true, error: error.message };
  }
  return { ok: true, schemaReady: true };
}

export async function persistProjectOrder(
  storageMode: StorageMode,
  ordered: FounderProject[],
  myProfile: PublicProfile
): Promise<void> {
  saveLocalDiveDraft({ profile: myProfile, projects: ordered });
  if (storageMode !== 'supabase' || !supabase) return;
  await Promise.all(
    ordered.map((p, idx) =>
      supabase!
        .from('founder_projects')
        .update({ display_order: idx })
        .eq('id', p.id)
        .eq('user_id', myProfile.userId)
    )
  ).catch(() => {
    // Non-blocking reorder persistence
  });
}

export async function uploadDiveAsset(
  storageMode: StorageMode,
  userId: string,
  kind: 'avatar' | 'cover' | 'project',
  file: File
): Promise<{ ok: boolean; path?: string; publicUrl?: string; error?: string }> {
  const check = validateAssetFile(file);
  if (!check.valid) return { ok: false, error: check.error };

  if (storageMode !== 'supabase' || !supabase) {
    // Safe local preview data URL for offline/preview mode only
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result ?? '');
        resolve({ ok: true, path: result, publicUrl: result });
      };
      reader.onerror = () => resolve({ ok: false, error: 'Could not read image file.' });
      reader.readAsDataURL(file);
    });
  }

  const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'png';
  const safeExt = ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext) ? ext : 'png';
  const storagePath = `${userId}/${kind}-${Date.now()}.${safeExt}`;

  const { error } = await supabase.storage
    .from(DIVE_ASSETS_BUCKET)
    .upload(storagePath, file, {
      cacheControl: '3600',
      contentType: file.type,
      upsert: false,
    });

  if (error) {
    return {
      ok: false,
      error: isDiveSchemaMissingError(error)
        ? 'Public asset storage is awaiting the DIVE database setup.'
        : 'Image upload failed. Please try a smaller JPEG, PNG, or WebP file.',
    };
  }

  return {
    ok: true,
    path: storagePath,
    publicUrl: getPublicAssetUrl(storagePath) ?? undefined,
  };
}

export async function fetchDivePublicProfiles(params: {
  search?: string;
  interest?: string;
  skill?: string;
  page: number;
  pageSize?: number;
}): Promise<DiveSchemaResult<PublicProfile[]>> {
  const pageSize = params.pageSize ?? 12;
  const from = params.page * pageSize;
  const to = from + pageSize; // fetch +1 to detect hasMore

  if (!supabase) {
    return { data: [], schemaReady: false, hasMore: false };
  }

  let query = supabase
    .from('public_profiles')
    .select('*')
    .eq('visibility', 'public')
    .order('updated_at', { ascending: false })
    .range(from, to);

  const q = params.search?.trim();
  if (q) {
    const safe = q.replace(/[%_,()]/g, '');
    if (safe) {
      query = query.or(`username.ilike.%${safe}%,display_name.ilike.%${safe}%`);
    }
  }
  if (params.interest && params.interest !== 'All') {
    query = query.contains('interests', [params.interest]);
  }
  if (params.skill && params.skill !== 'All') {
    query = query.contains('skills', [params.skill]);
  }

  const { data, error } = await query;
  if (error) {
    if (isDiveSchemaMissingError(error)) {
      return { data: [], schemaReady: false, hasMore: false };
    }
    return { data: [], schemaReady: true, error: error.message, hasMore: false };
  }

  const rows = (data ?? []).map((r) => mapProfileRow(r as Record<string, unknown>));
  const hasMore = rows.length > pageSize;
  return {
    data: hasMore ? rows.slice(0, pageSize) : rows,
    schemaReady: true,
    hasMore,
  };
}

export async function fetchDivePublicProjects(params: {
  search?: string;
  category?: string;
  status?: string;
  page: number;
  pageSize?: number;
}): Promise<DiveSchemaResult<FounderProject[]>> {
  const pageSize = params.pageSize ?? 12;
  const from = params.page * pageSize;
  const to = from + pageSize;

  if (!supabase) {
    return { data: [], schemaReady: false, hasMore: false };
  }

  let query = supabase
    .from('founder_projects')
    .select('*')
    .eq('visibility', 'public')
    .order('created_at', { ascending: false })
    .range(from, to);

  const q = params.search?.trim();
  if (q) {
    const safe = q.replace(/[%_,()]/g, '');
    if (safe) {
      query = query.or(`title.ilike.%${safe}%,short_description.ilike.%${safe}%`);
    }
  }
  if (params.category && params.category !== 'All') {
    query = query.eq('category', params.category);
  }
  if (params.status && params.status !== 'All') {
    query = query.eq('status', params.status);
  }

  const { data, error } = await query;
  if (error) {
    if (isDiveSchemaMissingError(error)) {
      return { data: [], schemaReady: false, hasMore: false };
    }
    return { data: [], schemaReady: true, error: error.message, hasMore: false };
  }

  const rows = (data ?? []).map((r) => mapProjectRow(r as Record<string, unknown>));
  const hasMore = rows.length > pageSize;
  return {
    data: hasMore ? rows.slice(0, pageSize) : rows,
    schemaReady: true,
    hasMore,
  };
}

export async function fetchProfileDetailByUsername(
  username: string
): Promise<DiveSchemaResult<{ profile: PublicProfile | null; projects: FounderProject[] }>> {
  if (!supabase) {
    return { data: { profile: null, projects: [] }, schemaReady: false };
  }

  const [profRpc, projRpc] = await Promise.all([
    supabase.rpc('get_dive_profile_by_username', { p_username: username }),
    supabase.rpc('get_dive_projects_by_username', { p_username: username }),
  ]);

  if (profRpc.error && isDiveSchemaMissingError(profRpc.error)) {
    return { data: { profile: null, projects: [] }, schemaReady: false };
  }
  if (profRpc.error) {
    return {
      data: { profile: null, projects: [] },
      schemaReady: true,
      error: profRpc.error.message,
    };
  }

  const profRow = Array.isArray(profRpc.data) ? profRpc.data[0] : profRpc.data;
  const profile = profRow ? mapProfileRow(profRow as Record<string, unknown>) : null;
  const projects = Array.isArray(projRpc.data)
    ? projRpc.data.map((r) => mapProjectRow(r as Record<string, unknown>))
    : [];

  return { data: { profile, projects }, schemaReady: true };
}

export async function fetchLeaderboard(
  period: LeaderboardPeriod
): Promise<DiveSchemaResult<LeaderboardEntry[]>> {
  if (!supabase) {
    return { data: [], schemaReady: false };
  }

  const { data, error } = await supabase
    .from('leaderboard_entries')
    .select('*')
    .eq('period_type', period)
    .order('score', { ascending: false })
    .limit(50);

  if (error) {
    if (isDiveSchemaMissingError(error)) {
      return { data: [], schemaReady: false };
    }
    return { data: [], schemaReady: true, error: error.message };
  }

  const rows = (data ?? []) as Record<string, unknown>[];
  const userIds = Array.from(new Set(rows.map((r) => String(r.user_id))));

  // Fetch matching opted-in public profile display names safely
  const profileMap = new Map<string, { username: string; displayName: string; avatarUrl: string | null }>();
  if (userIds.length > 0) {
    const { data: profs } = await supabase
      .from('public_profiles')
      .select('user_id, username, display_name, avatar_path, visibility, leaderboard_opt_in')
      .in('user_id', userIds)
      .eq('visibility', 'public')
      .eq('leaderboard_opt_in', true);

    for (const p of (profs ?? []) as Record<string, unknown>[]) {
      profileMap.set(String(p.user_id), {
        username: String(p.username ?? ''),
        displayName: String(p.display_name ?? ''),
        avatarUrl: getPublicAssetUrl((p.avatar_path as string | null) ?? null),
      });
    }
  }

  const entries: LeaderboardEntry[] = [];
  for (const r of rows) {
    const uid = String(r.user_id);
    const prof = profileMap.get(uid);
    if (!prof) continue; // enforce opt-in strictly client-side too
    entries.push({
      id: String(r.id),
      userId: uid,
      username: prof.username,
      displayName: prof.displayName || prof.username,
      avatarUrl: prof.avatarUrl,
      periodType: String(r.period_type) as LeaderboardPeriod,
      periodStart: String(r.period_start),
      score: Number(r.score ?? 0),
      consistencyScore: Number(r.consistency_score ?? 0),
      goalScore: Number(r.goal_score ?? 0),
      learningScore: Number(r.learning_score ?? 0),
      projectScore: Number(r.project_score ?? 0),
      achievementScore: Number(r.achievement_score ?? 0),
      companionScore: Number(r.companion_score ?? 0),
      updatedAt: String(r.updated_at ?? ''),
    });
  }

  return { data: entries, schemaReady: true };
}

export async function refreshMyLeaderboardScore(
  storageMode: StorageMode
): Promise<{ ok: boolean; schemaReady: boolean; error?: string }> {
  if (storageMode !== 'supabase' || !supabase) {
    return { ok: false, schemaReady: false };
  }
  const { error } = await supabase.rpc('refresh_my_leaderboard_score');
  if (error) {
    if (isDiveSchemaMissingError(error)) {
      return { ok: false, schemaReady: false };
    }
    return { ok: false, schemaReady: true, error: error.message };
  }
  return { ok: true, schemaReady: true };
}

export async function fetchMyLeaderboardEvents(
  storageMode: StorageMode,
  userId: string
): Promise<DiveSchemaResult<LeaderboardEvent[]>> {
  if (storageMode !== 'supabase' || !supabase) {
    return { data: [], schemaReady: false };
  }
  const { data, error } = await supabase
    .from('leaderboard_events')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(25);

  if (error) {
    if (isDiveSchemaMissingError(error)) return { data: [], schemaReady: false };
    return { data: [], schemaReady: true, error: error.message };
  }

  const events: LeaderboardEvent[] = (data ?? []).map((r: Record<string, unknown>) => ({
    id: String(r.id),
    eventType: String(r.event_type) as LeaderboardEvent['eventType'],
    points: Number(r.points ?? 0),
    sourceReference: String(r.source_reference ?? ''),
    createdAt: String(r.created_at ?? ''),
  }));
  return { data: events, schemaReady: true };
}

export async function submitDiveReport(
  storageMode: StorageMode,
  reporterUserId: string,
  payload: { targetType: 'profile' | 'project'; targetId: string; reason: ReportReason; details: string }
): Promise<{ ok: boolean; schemaReady: boolean; error?: string }> {
  if (storageMode !== 'supabase' || !supabase) {
    return { ok: false, schemaReady: false, error: 'Sign in with a connected account to submit a report.' };
  }
  const { error } = await supabase.from('dive_reports').insert({
    reporter_user_id: reporterUserId,
    target_type: payload.targetType,
    target_id: payload.targetId,
    reason: payload.reason,
    details: payload.details.trim().slice(0, 1000),
  });
  if (error) {
    if (isDiveSchemaMissingError(error)) {
      return { ok: false, schemaReady: false, error: 'Reporting is awaiting the DIVE database setup.' };
    }
    return { ok: false, schemaReady: true, error: error.message };
  }
  return { ok: true, schemaReady: true };
}
