import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  FolderPlus,
  Globe,
  ImagePlus,
  Link2,
  Loader2,
  Lock,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  checkUsernameAvailable,
  deleteMyProject,
  fetchMyDiveData,
  persistProjectOrder,
  saveMyProject,
  saveMyPublicProfile,
  uploadDiveAsset,
} from '../lib/diveService';
import {
  CustomProfileSection,
  FounderProject,
  ProfileLinkItem,
  ProfileVisibility,
  ProjectStatus,
  PublicProfile,
} from '../types/dive';
import { AchievementRecord, StorageMode, UserProfile } from '../types/founder';
import {
  createBlankPublicProfile,
  getStatusBadgeStyle,
  normalizeSectionOrder,
  normalizeTags,
  OPTIONAL_SECTION_SUGGESTIONS,
  PROJECT_CATEGORIES,
  PROJECT_STATUSES,
  reorderItems,
  sanitizeExternalUrl,
  SOCIAL_PLATFORM_OPTIONS,
  validateUsername,
} from '../utils/diveLogic';
import { PublicProfileView } from './PublicProfileView';

interface MyProfileViewProps {
  storageMode: StorageMode;
  user: UserProfile;
  achievements: AchievementRecord[];
  onNotify: (msg: string) => void;
}

function makeUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `00000000-0000-4000-8000-${String(Date.now()).padStart(12, '0').slice(-12)}`;
}

export function MyProfileView({
  storageMode,
  user,
  achievements,
  onNotify,
}: MyProfileViewProps) {
  const [loading, setLoading] = useState(true);
  const [schemaReady, setSchemaReady] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [usernameStatus, setUsernameStatus] = useState<string | null>(null);

  const [profile, setProfile] = useState<PublicProfile>(() =>
    createBlankPublicProfile(user.id, user.fullName, user.email)
  );
  const [projects, setProjects] = useState<FounderProject[]>([]);
  const [skillsText, setSkillsText] = useState('');
  const [interestsText, setInterestsText] = useState('');

  // Link drafts
  const [newSocialPlatform, setNewSocialPlatform] = useState('GitHub');
  const [newSocialLabel, setNewSocialLabel] = useState('');
  const [newSocialUrl, setNewSocialUrl] = useState('');
  const [newExtLabel, setNewExtLabel] = useState('');
  const [newExtUrl, setNewExtUrl] = useState('');

  // Project editor state
  const [showProjectForm, setShowProjectForm] = useState(false);
  const [editingProjId, setEditingProjId] = useState<string | null>(null);
  const [projTitle, setProjTitle] = useState('');
  const [projShort, setProjShort] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projCategory, setProjCategory] = useState('Software');
  const [projStatus, setProjStatus] = useState<ProjectStatus>('Building');
  const [projVisibility, setProjVisibility] = useState<ProfileVisibility>('public');
  const [projWebsite, setProjWebsite] = useState('');
  const [projRepo, setProjRepo] = useState('');
  const [projThumbPath, setProjThumbPath] = useState<string | null>(null);
  const [projThumbUrl, setProjThumbUrl] = useState<string | null>(null);
  const [projResLabel, setProjResLabel] = useState('');
  const [projResUrl, setProjResUrl] = useState('');
  const [projResources, setProjResources] = useState<ProfileLinkItem[]>([]);
  const [savingProject, setSavingProject] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchMyDiveData(storageMode, user.id, user.fullName, user.email).then((res) => {
      if (!active) return;
      setSchemaReady(res.schemaReady);
      setProfile(res.data.profile);
      setProjects(res.data.projects);
      setSkillsText(res.data.profile.skills.join(', '));
      setInterestsText(res.data.profile.interests.join(', '));
      if (res.error) setErrorMsg(res.error);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [storageMode, user.id, user.fullName, user.email]);

  const handleCheckUsername = async (value: string) => {
    setProfile((p) => ({ ...p, username: value }));
    const v = validateUsername(value);
    if (!v.valid) {
      setUsernameStatus(v.error ?? 'Invalid username.');
      return;
    }
    setUsernameStatus('Checking…');
    const res = await checkUsernameAvailable(storageMode, v.normalized, user.id);
    if (!res.available) setUsernameStatus(res.error ?? 'Username unavailable.');
    else setUsernameStatus(`Available as @${v.normalized}`);
  };

  const handleAssetUpload = async (kind: 'avatar' | 'cover' | 'project', file?: File | null) => {
    if (!file) return;
    setErrorMsg(null);
    const res = await uploadDiveAsset(storageMode, user.id, kind, file);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Upload failed.');
      return;
    }
    if (kind === 'avatar') {
      setProfile((p) => ({ ...p, avatarPath: res.path, avatarUrl: res.publicUrl }));
    } else if (kind === 'cover') {
      setProfile((p) => ({ ...p, coverPath: res.path, coverUrl: res.publicUrl }));
    } else {
      setProjThumbPath(res.path ?? null);
      setProjThumbUrl(res.publicUrl ?? null);
    }
  };

  const handleAddSection = (title: string, content = '') => {
    const sec: CustomProfileSection = {
      id: `sec-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
      title,
      content,
      visible: true,
      order: profile.customSections.length,
    };
    setProfile((p) => ({
      ...p,
      customSections: [...p.customSections, sec],
    }));
  };

  const handleUpdateSection = (id: string, patch: Partial<CustomProfileSection>) => {
    setProfile((p) => ({
      ...p,
      customSections: p.customSections.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  };

  const handleMoveSection = (index: number, delta: number) => {
    setProfile((p) => ({
      ...p,
      customSections: normalizeSectionOrder(reorderItems(p.customSections, index, index + delta)),
    }));
  };

  const handleRemoveSection = (id: string) => {
    setProfile((p) => ({
      ...p,
      customSections: normalizeSectionOrder(p.customSections.filter((s) => s.id !== id)),
    }));
  };

  const handleAddSocialLink = () => {
    const check = sanitizeExternalUrl(newSocialUrl);
    if (!check.valid || !check.url) {
      setErrorMsg(check.error ?? 'Please enter a valid social URL.');
      return;
    }
    setErrorMsg(null);
    const link: ProfileLinkItem = {
      id: `soc-${Date.now()}`,
      platform: newSocialPlatform,
      label: newSocialLabel.trim() || newSocialPlatform,
      url: check.url,
    };
    setProfile((p) => ({ ...p, socialLinks: [...p.socialLinks, link] }));
    setNewSocialLabel('');
    setNewSocialUrl('');
  };

  const handleAddExternalLink = () => {
    const check = sanitizeExternalUrl(newExtUrl);
    if (!check.valid || !check.url) {
      setErrorMsg(check.error ?? 'Please enter a valid link URL.');
      return;
    }
    setErrorMsg(null);
    const link: ProfileLinkItem = {
      id: `ext-${Date.now()}`,
      label: newExtLabel.trim() || 'Website',
      url: check.url,
    };
    setProfile((p) => ({ ...p, externalLinks: [...p.externalLinks, link] }));
    setNewExtLabel('');
    setNewExtUrl('');
  };

  const handleToggleFeaturedAchievement = (title: string) => {
    setProfile((p) => {
      const has = p.featuredAchievements.includes(title);
      return {
        ...p,
        featuredAchievements: has
          ? p.featuredAchievements.filter((x) => x !== title)
          : [...p.featuredAchievements, title].slice(0, 12),
      };
    });
  };

  const handleSaveProfile = async () => {
    setSavingProfile(true);
    setErrorMsg(null);
    const payload: PublicProfile = {
      ...profile,
      skills: normalizeTags(skillsText),
      interests: normalizeTags(interestsText),
      customSections: normalizeSectionOrder(profile.customSections),
    };
    const res = await saveMyPublicProfile(storageMode, payload, projects);
    setSavingProfile(false);
    setSchemaReady(res.schemaReady);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Could not save your profile.');
      return;
    }
    setProfile(res.profile);
    setUsernameStatus(`Saved as @${res.profile.username}`);
    onNotify(
      res.schemaReady
        ? 'Public profile saved.'
        : 'Profile draft saved locally — ready to publish once DIVE tables are enabled.'
    );
  };

  const resetProjectForm = () => {
    setEditingProjId(null);
    setProjTitle('');
    setProjShort('');
    setProjDesc('');
    setProjCategory('Software');
    setProjStatus('Building');
    setProjVisibility('public');
    setProjWebsite('');
    setProjRepo('');
    setProjThumbPath(null);
    setProjThumbUrl(null);
    setProjResources([]);
    setProjResLabel('');
    setProjResUrl('');
    setShowProjectForm(false);
  };

  const startEditProject = (proj: FounderProject) => {
    setEditingProjId(proj.id);
    setProjTitle(proj.title);
    setProjShort(proj.shortDescription);
    setProjDesc(proj.description);
    setProjCategory(proj.category);
    setProjStatus(proj.status);
    setProjVisibility(proj.visibility);
    setProjWebsite(proj.websiteUrl ?? '');
    setProjRepo(proj.repositoryUrl ?? '');
    setProjThumbPath(proj.thumbnailPath ?? null);
    setProjThumbUrl(proj.thumbnailUrl ?? null);
    setProjResources(proj.resourceLinks ?? []);
    setShowProjectForm(true);
  };

  const handleAddProjResource = () => {
    const check = sanitizeExternalUrl(projResUrl);
    if (!check.valid || !check.url) {
      setErrorMsg(check.error ?? 'Enter a valid resource URL.');
      return;
    }
    setErrorMsg(null);
    setProjResources((prev) => [
      ...prev,
      { id: `pr-${Date.now()}`, label: projResLabel.trim() || 'Resource', url: check.url! },
    ]);
    setProjResLabel('');
    setProjResUrl('');
  };

  const handleSaveProject = async () => {
    setSavingProject(true);
    setErrorMsg(null);
    const existing = editingProjId ? projects.find((p) => p.id === editingProjId) : null;
    const draft: FounderProject = {
      id: existing?.id ?? makeUuid(),
      userId: user.id,
      title: projTitle,
      shortDescription: projShort,
      description: projDesc,
      category: projCategory,
      status: projStatus,
      thumbnailPath: projThumbPath,
      thumbnailUrl: projThumbUrl,
      websiteUrl: projWebsite || null,
      repositoryUrl: projRepo || null,
      resourceLinks: projResources,
      visibility: projVisibility,
      displayOrder: existing?.displayOrder ?? projects.length,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const res = await saveMyProject(storageMode, draft, profile, projects);
    setSavingProject(false);
    setSchemaReady(res.schemaReady);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Could not save project.');
      return;
    }
    setProjects((prev) =>
      existing
        ? prev.map((p) => (p.id === res.project.id ? res.project : p))
        : [...prev, res.project]
    );
    resetProjectForm();
    onNotify(existing ? 'Project updated.' : 'Project added to your showcase.');
  };

  const handleDeleteProject = async (id: string) => {
    const res = await deleteMyProject(storageMode, id, profile, projects);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Could not remove project.');
      return;
    }
    setProjects((prev) => prev.filter((p) => p.id !== id));
    onNotify('Project removed.');
  };

  const handleMoveProject = (idx: number, delta: number) => {
    const reordered = reorderItems(projects, idx, idx + delta).map((p, i) => ({
      ...p,
      displayOrder: i,
    }));
    setProjects(reordered);
    persistProjectOrder(storageMode, reordered, profile);
  };

  if (loading) {
    return (
      <div className="fa-surface border p-12 flex items-center justify-center gap-3 text-[#6D6960]">
        <Loader2 className="w-5 h-5 animate-spin text-[#E8835A]" aria-hidden="true" />
        <span className="text-sm">Loading your profile editor…</span>
      </div>
    );
  }

  if (previewOpen) {
    return (
      <PublicProfileView
        profile={{
          ...profile,
          skills: normalizeTags(skillsText),
          interests: normalizeTags(interestsText),
        }}
        projects={projects}
        isOwner
        isPreview
        onBack={() => setPreviewOpen(false)}
      />
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#181715]/10 pb-5">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6D6960]">
            Public Identity &amp; Showcase
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#181715]">
            My Profile
          </h1>
          <p className="text-sm text-[#524F49] max-w-xl">
            Shape your own page with custom sections and project previews. Private emails, goals, memos, and phone numbers are never shown publicly.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#181715]/15 bg-white hover:bg-[#FBF8F1] text-xs sm:text-sm font-medium"
          >
            <Eye className="w-4 h-4" aria-hidden="true" />
            <span>Preview public profile</span>
          </button>
          <button
            type="button"
            onClick={handleSaveProfile}
            disabled={savingProfile}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#181715] hover:bg-[#2F2D29] text-[#FBF8F1] text-xs sm:text-sm font-semibold disabled:opacity-60"
          >
            {savingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            <span>Save profile</span>
          </button>
        </div>
      </header>

      {!schemaReady && (
        <div className="rounded-2xl bg-[#FBF6E8] border border-[#E6D7A8] px-4 py-3 text-xs text-[#5E4A16]">
          Draft mode active: your profile edits and project showcase save safely on this device until the DIVE database update is applied.
        </div>
      )}

      {errorMsg && (
        <div role="alert" className="rounded-2xl bg-[#FBF2F0] border border-[#E7C6BF] px-4 py-3 text-sm text-[#7A2E20]">
          {errorMsg}
        </div>
      )}

      {/* 1. Core Identity & Privacy */}
      <section className="fa-surface border p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold">Identity &amp; Visibility</h2>
          <div className="inline-flex items-center gap-1.5 text-xs text-[#524F49]">
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Email &amp; private notes stay hidden</span>
          </div>
        </div>

        {/* Cover & Avatar Uploads */}
        <div className="grid sm:grid-cols-2 gap-4">
          <label className="block space-y-1.5 text-xs font-medium text-[#524F49]">
            <span>Profile picture (JPEG, PNG, WebP, GIF · max 5 MB)</span>
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 rounded-2xl bg-[#181715] text-white font-display font-bold text-xl flex items-center justify-center overflow-hidden shrink-0">
                {profile.avatarUrl ? (
                  <img src={profile.avatarUrl} alt="Avatar preview" className="w-full h-full object-cover" />
                ) : (
                  (profile.displayName || 'F').slice(0, 1).toUpperCase()
                )}
              </div>
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#CFC6B6] bg-white hover:bg-[#FBF8F1] cursor-pointer text-xs font-medium">
                <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Upload photo</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => handleAssetUpload('avatar', e.target.files?.[0])}
                />
              </label>
            </div>
          </label>

          <label className="block space-y-1.5 text-xs font-medium text-[#524F49]">
            <span>Optional cover image</span>
            <div className="flex items-center gap-3">
              <div className="w-24 h-14 rounded-xl bg-gradient-to-br from-[#F3EEFA] to-[#E4F0E6] border border-[#E2DBCF] overflow-hidden shrink-0">
                {profile.coverUrl && (
                  <img src={profile.coverUrl} alt="Cover preview" className="w-full h-full object-cover" />
                )}
              </div>
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#CFC6B6] bg-white hover:bg-[#FBF8F1] cursor-pointer text-xs font-medium">
                <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Upload cover</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => handleAssetUpload('cover', e.target.files?.[0])}
                />
              </label>
            </div>
          </label>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <label className="block space-y-1 text-xs font-medium text-[#524F49]">
            <span>Unique username</span>
            <input
              type="text"
              value={profile.username}
              onChange={(e) => handleCheckUsername(e.target.value)}
              placeholder="your-handle"
              className="w-full px-3 py-2 rounded-xl border border-[#CFC6B6] bg-white text-sm font-mono"
            />
            {usernameStatus && <p className="text-[11px] text-[#524F49]">{usernameStatus}</p>}
          </label>
          <label className="block space-y-1 text-xs font-medium text-[#524F49]">
            <span>Display name</span>
            <input
              type="text"
              value={profile.displayName}
              onChange={(e) => setProfile((p) => ({ ...p, displayName: e.target.value }))}
              placeholder="Your name"
              className="w-full px-3 py-2 rounded-xl border border-[#CFC6B6] bg-white text-sm"
            />
          </label>
        </div>

        <label className="block space-y-1 text-xs font-medium text-[#524F49]">
          <span>Biography</span>
          <textarea
            rows={3}
            maxLength={800}
            value={profile.bio}
            onChange={(e) => setProfile((p) => ({ ...p, bio: e.target.value }))}
            placeholder="Who are you and what are you curious about right now?"
            className="w-full px-3 py-2 rounded-xl border border-[#CFC6B6] bg-white text-sm"
          />
        </label>

        <div className="grid sm:grid-cols-2 gap-4">
          <label className="block space-y-1 text-xs font-medium text-[#524F49]">
            <span>Skills (comma separated)</span>
            <input
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="TypeScript, Product Design, Automation"
              className="w-full px-3 py-2 rounded-xl border border-[#CFC6B6] bg-white text-sm"
            />
          </label>
          <label className="block space-y-1 text-xs font-medium text-[#524F49]">
            <span>Interests (comma separated)</span>
            <input
              type="text"
              value={interestsText}
              onChange={(e) => setInterestsText(e.target.value)}
              placeholder="AI, Software Development, Design"
              className="w-full px-3 py-2 rounded-xl border border-[#CFC6B6] bg-white text-sm"
            />
          </label>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-[#181715]/8">
          <label className="block space-y-1 text-xs font-medium text-[#524F49]">
            <span>Profile visibility</span>
            <select
              value={profile.visibility}
              onChange={(e) => setProfile((p) => ({ ...p, visibility: e.target.value as ProfileVisibility }))}
              className="w-full px-3 py-2 rounded-xl border border-[#CFC6B6] bg-white text-sm"
            >
              <option value="private">Private — only you can view</option>
              <option value="unlisted">Unlisted — shareable link only (not in DIVE search)</option>
              <option value="public">Public — discoverable in DIVE</option>
            </select>
          </label>

          <label className="flex items-center justify-between gap-3 rounded-xl border border-[#E2DBCF] bg-[#FBF8F1] px-4 py-3 cursor-pointer mt-auto">
            <div>
              <p className="text-xs font-semibold text-[#181715]">Appear on Leaderboard</p>
              <p className="text-[11px] text-[#6D6960]">Optional; requires a Public profile</p>
            </div>
            <input
              type="checkbox"
              checked={profile.leaderboardOptIn}
              onChange={(e) => setProfile((p) => ({ ...p, leaderboardOptIn: e.target.checked }))}
              className="w-4 h-4 accent-[#181715]"
            />
          </label>
        </div>
      </section>

      {/* 2. Custom Profile Sections (Freeform — Suggestions are Optional) */}
      <section className="fa-surface border p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold">Custom Sections</h2>
            <p className="text-xs text-[#6D6960]">Add, rename, reorder, hide, or remove any block. Suggestions below are completely optional.</p>
          </div>
          <button
            type="button"
            onClick={() => handleAddSection('Untitled section', '')}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#181715] text-white text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add blank section</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {OPTIONAL_SECTION_SUGGESTIONS.map((sug) => (
            <button
              key={sug.title}
              type="button"
              onClick={() => handleAddSection(sug.title, '')}
              className="px-2.5 py-1 rounded-lg bg-[#F4F1EA] hover:bg-[#E7E2D8] text-xs font-medium text-[#524F49]"
            >
              + {sug.title}
            </button>
          ))}
        </div>

        {profile.customSections.length === 0 ? (
          <p className="text-xs text-[#6D6960] py-2">No custom sections added yet.</p>
        ) : (
          <div className="space-y-3">
            {profile.customSections.map((sec, idx) => (
              <div key={sec.id} className="rounded-2xl border border-[#E2DBCF] bg-[#FBF8F1]/60 p-4 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={sec.title}
                    onChange={(e) => handleUpdateSection(sec.id, { title: e.target.value })}
                    className="flex-1 min-w-[160px] px-3 py-1.5 rounded-lg border border-[#CFC6B6] bg-white text-sm font-semibold"
                    aria-label="Section title"
                  />
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveSection(idx, -1)}
                      aria-label="Move section up"
                      className="p-1.5 rounded-lg border border-[#CFC6B6] bg-white disabled:opacity-40"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === profile.customSections.length - 1}
                      onClick={() => handleMoveSection(idx, 1)}
                      aria-label="Move section down"
                      className="p-1.5 rounded-lg border border-[#CFC6B6] bg-white disabled:opacity-40"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdateSection(sec.id, { visible: !sec.visible })}
                      aria-label={sec.visible ? 'Hide section' : 'Show section'}
                      className="p-1.5 rounded-lg border border-[#CFC6B6] bg-white"
                    >
                      {sec.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-[#8C867C]" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveSection(sec.id)}
                      aria-label="Remove section"
                      className="p-1.5 rounded-lg border border-[#CFC6B6] bg-white text-[#6D6960] hover:text-[#A63A32]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <textarea
                  rows={3}
                  value={sec.content}
                  onChange={(e) => handleUpdateSection(sec.id, { content: e.target.value })}
                  placeholder="Write freely…"
                  className="w-full px-3 py-2 rounded-lg border border-[#CFC6B6] bg-white text-sm"
                />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3. External & Social Links (strictly no phone numbers) */}
      <section className="fa-surface border p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold">Social &amp; External Links</h2>
          <p className="text-xs text-[#6D6960]">Only https/http professional links are permitted. Phone numbers and private emails are intentionally excluded.</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#6D6960]">Social links</p>
            {profile.socialLinks.map((lnk) => (
              <div key={lnk.id} className="flex items-center justify-between gap-2 rounded-xl border border-[#E2DBCF] bg-white px-3 py-2 text-xs">
                <span className="truncate font-medium">
                  {lnk.label} — <span className="text-[#6D6960]">{lnk.url}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setProfile((p) => ({ ...p, socialLinks: p.socialLinks.filter((x) => x.id !== lnk.id) }))}
                  className="text-[#6D6960] hover:text-[#A63A32]"
                  aria-label="Remove social link"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            <div className="flex flex-wrap gap-2">
              <select
                value={newSocialPlatform}
                onChange={(e) => setNewSocialPlatform(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl border border-[#CFC6B6] bg-white text-xs"
              >
                {SOCIAL_PLATFORM_OPTIONS.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
              <input
                type="text"
                value={newSocialLabel}
                onChange={(e) => setNewSocialLabel(e.target.value)}
                placeholder="Label"
                className="w-24 px-2.5 py-1.5 rounded-xl border border-[#CFC6B6] bg-white text-xs"
              />
              <input
                type="url"
                value={newSocialUrl}
                onChange={(e) => setNewSocialUrl(e.target.value)}
                placeholder="https://…"
                className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded-xl border border-[#CFC6B6] bg-white text-xs"
              />
              <button
                type="button"
                onClick={handleAddSocialLink}
                className="px-3 py-1.5 rounded-xl bg-[#181715] text-white text-xs font-medium"
              >
                Add
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#6D6960]">External links</p>
            {profile.externalLinks.map((lnk) => (
              <div key={lnk.id} className="flex items-center justify-between gap-2 rounded-xl border border-[#E2DBCF] bg-white px-3 py-2 text-xs">
                <span className="truncate font-medium">
                  {lnk.label} — <span className="text-[#6D6960]">{lnk.url}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setProfile((p) => ({ ...p, externalLinks: p.externalLinks.filter((x) => x.id !== lnk.id) }))}
                  className="text-[#6D6960] hover:text-[#A63A32]"
                  aria-label="Remove external link"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={newExtLabel}
                onChange={(e) => setNewExtLabel(e.target.value)}
                placeholder="Label (e.g. Blog)"
                className="w-32 px-2.5 py-1.5 rounded-xl border border-[#CFC6B6] bg-white text-xs"
              />
              <input
                type="url"
                value={newExtUrl}
                onChange={(e) => setNewExtUrl(e.target.value)}
                placeholder="https://…"
                className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded-xl border border-[#CFC6B6] bg-white text-xs"
              />
              <button
                type="button"
                onClick={handleAddExternalLink}
                className="px-3 py-1.5 rounded-xl bg-[#181715] text-white text-xs font-medium"
              >
                Add
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Optional Achievements Picker */}
      {achievements.length > 0 && (
        <section className="fa-surface border p-5 sm:p-6 space-y-3">
          <h2 className="font-display text-lg font-bold">Optional Shared Achievements</h2>
          <p className="text-xs text-[#6D6960]">Pick which personal milestones you want to display publicly.</p>
          <div className="flex flex-wrap gap-2">
            {achievements.slice(0, 12).map((ach) => {
              const selected = profile.featuredAchievements.includes(ach.title);
              return (
                <button
                  key={ach.id}
                  type="button"
                  onClick={() => handleToggleFeaturedAchievement(ach.title)}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors ${
                    selected
                      ? 'bg-[#181715] text-white border-[#181715]'
                      : 'bg-white text-[#524F49] border-[#CFC6B6]'
                  }`}
                >
                  {selected ? '✓ ' : '+ '}
                  {ach.title}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* 4. Project Showcase CRUD */}
      <section className="fa-surface border p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold">Project Showcase</h2>
            <p className="text-xs text-[#6D6960]">Publish external links, demos, or repositories. Edit, unpublish, reorder, or delete anytime.</p>
          </div>
          <button
            type="button"
            onClick={() => {
              resetProjectForm();
              setShowProjectForm(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#181715] text-white text-xs font-semibold"
          >
            <FolderPlus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add project</span>
          </button>
        </div>

        {showProjectForm && (
          <div className="rounded-2xl border border-[#181715]/15 bg-[#FBF8F1] p-4 sm:p-5 space-y-4">
            <h3 className="font-display text-base font-bold">
              {editingProjId ? 'Edit project' : 'Publish a project'}
            </h3>
            <div className="grid sm:grid-cols-2 gap-3">
              <label className="text-xs font-medium text-[#524F49] space-y-1">
                <span>Project title *</span>
                <input
                  type="text"
                  value={projTitle}
                  onChange={(e) => setProjTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#CFC6B6] bg-white text-sm"
                />
              </label>
              <label className="text-xs font-medium text-[#524F49] space-y-1">
                <span>Category</span>
                <select
                  value={projCategory}
                  onChange={(e) => setProjCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#CFC6B6] bg-white text-sm"
                >
                  {PROJECT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
              <label className="text-xs font-medium text-[#524F49] space-y-1">
                <span>Status</span>
                <select
                  value={projStatus}
                  onChange={(e) => setProjStatus(e.target.value as ProjectStatus)}
                  className="w-full px-3 py-2 rounded-xl border border-[#CFC6B6] bg-white text-sm"
                >
                  {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </label>
              <label className="text-xs font-medium text-[#524F49] space-y-1">
                <span>Visibility</span>
                <select
                  value={projVisibility}
                  onChange={(e) => setProjVisibility(e.target.value as ProfileVisibility)}
                  className="w-full px-3 py-2 rounded-xl border border-[#CFC6B6] bg-white text-sm"
                >
                  <option value="public">Public</option>
                  <option value="unlisted">Unlisted (profile link only)</option>
                  <option value="private">Private (draft)</option>
                </select>
              </label>
            </div>
            <label className="block text-xs font-medium text-[#524F49] space-y-1">
              <span>Short description</span>
              <input
                type="text"
                maxLength={220}
                value={projShort}
                onChange={(e) => setProjShort(e.target.value)}
                placeholder="One-line summary"
                className="w-full px-3 py-2 rounded-xl border border-[#CFC6B6] bg-white text-sm"
              />
            </label>
            <label className="block text-xs font-medium text-[#524F49] space-y-1">
              <span>Detailed description</span>
              <textarea
                rows={3}
                value={projDesc}
                onChange={(e) => setProjDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#CFC6B6] bg-white text-sm"
              />
            </label>
            <div className="grid sm:grid-cols-2 gap-3">
              <label className="text-xs font-medium text-[#524F49] space-y-1">
                <span>External website URL</span>
                <input
                  type="url"
                  value={projWebsite}
                  onChange={(e) => setProjWebsite(e.target.value)}
                  placeholder="https://yourproject.com"
                  className="w-full px-3 py-2 rounded-xl border border-[#CFC6B6] bg-white text-sm"
                />
              </label>
              <label className="text-xs font-medium text-[#524F49] space-y-1">
                <span>Repository URL (optional)</span>
                <input
                  type="url"
                  value={projRepo}
                  onChange={(e) => setProjRepo(e.target.value)}
                  placeholder="https://github.com/..."
                  className="w-full px-3 py-2 rounded-xl border border-[#CFC6B6] bg-white text-sm"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {projThumbUrl && (
                <img src={projThumbUrl} alt="Thumbnail preview" className="w-20 h-12 rounded-lg object-cover border border-[#CFC6B6]" />
              )}
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#CFC6B6] bg-white cursor-pointer text-xs font-medium">
                <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Upload thumbnail (optional)</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => handleAssetUpload('project', e.target.files?.[0])}
                />
              </label>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-[#524F49]">Additional resource links</p>
              {projResources.map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-2 text-xs bg-white rounded-lg border border-[#E2DBCF] px-3 py-1.5">
                  <span className="truncate"><Link2 className="w-3 h-3 inline mr-1" />{r.label} ({r.url})</span>
                  <button type="button" onClick={() => setProjResources((prev) => prev.filter((x) => x.id !== r.id))} aria-label="Remove resource">
                    <Trash2 className="w-3 h-3 text-[#6D6960] hover:text-[#A63A32]" />
                  </button>
                </div>
              ))}
              <div className="flex flex-wrap gap-2">
                <input type="text" value={projResLabel} onChange={(e) => setProjResLabel(e.target.value)} placeholder="Label (e.g. Demo)" className="w-32 px-2.5 py-1.5 rounded-xl border border-[#CFC6B6] bg-white text-xs" />
                <input type="url" value={projResUrl} onChange={(e) => setProjResUrl(e.target.value)} placeholder="https://…" className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded-xl border border-[#CFC6B6] bg-white text-xs" />
                <button type="button" onClick={handleAddProjResource} className="px-3 py-1.5 rounded-xl border border-[#181715]/20 bg-white text-xs font-medium">Add link</button>
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                disabled={savingProject}
                onClick={handleSaveProject}
                className="px-4 py-2 rounded-xl bg-[#181715] text-white text-xs font-semibold disabled:opacity-60"
              >
                {savingProject ? 'Saving…' : editingProjId ? 'Update project' : 'Save project'}
              </button>
              <button type="button" onClick={resetProjectForm} className="px-4 py-2 rounded-xl border border-[#CFC6B6] bg-white text-xs font-medium">
                Cancel
              </button>
            </div>
          </div>
        )}

        {projects.length === 0 ? (
          <p className="text-sm text-[#6D6960] py-2">No projects yet. Add one to showcase what you are building.</p>
        ) : (
          <div className="space-y-3">
            {projects.map((proj, idx) => (
              <div key={proj.id} className="rounded-2xl border border-[#E2DBCF] bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display font-bold text-sm sm:text-base text-[#181715] truncate">{proj.title}</h3>
                    <span className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${getStatusBadgeStyle(proj.status)}`}>
                      {proj.status}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#6D6960] capitalize">
                      {proj.visibility === 'public' ? <Globe className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                      {proj.visibility}
                    </span>
                  </div>
                  <p className="text-xs text-[#524F49] truncate">{proj.shortDescription || proj.category}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button type="button" disabled={idx === 0} onClick={() => handleMoveProject(idx, -1)} aria-label="Move project up" className="p-1.5 rounded-lg border border-[#CFC6B6] disabled:opacity-40">
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" disabled={idx === projects.length - 1} onClick={() => handleMoveProject(idx, 1)} aria-label="Move project down" className="p-1.5 rounded-lg border border-[#CFC6B6] disabled:opacity-40">
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => startEditProject(proj)} className="px-2.5 py-1.5 rounded-lg border border-[#CFC6B6] text-xs font-medium">
                    Edit
                  </button>
                  <button type="button" onClick={() => handleDeleteProject(proj.id)} aria-label={`Delete ${proj.title}`} className="p-1.5 rounded-lg border border-[#CFC6B6] text-[#6D6960] hover:text-[#A63A32]">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
