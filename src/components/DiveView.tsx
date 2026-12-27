import { useCallback, useEffect, useState } from 'react';
import {
  Code2,
  Compass,
  ExternalLink,
  Flag,
  FolderKanban,
  Globe,
  Loader2,
  Search,
  Users,
  X,
} from 'lucide-react';
import {
  fetchDivePublicProfiles,
  fetchDivePublicProjects,
  fetchProfileDetailByUsername,
  submitDiveReport,
} from '../lib/diveService';
import {
  FounderProject,
  PublicProfile,
  ReportReason,
} from '../types/dive';
import { StorageMode } from '../types/founder';
import {
  getStatusBadgeStyle,
  PROJECT_CATEGORIES,
  PROJECT_STATUSES,
  REPORT_REASONS,
  sanitizeExternalUrl,
} from '../utils/diveLogic';
import { PublicProfileView } from './PublicProfileView';

interface DiveViewProps {
  storageMode: StorageMode;
  currentUserId: string;
  onOpenMyProfile: () => void;
  initialUsername?: string | null;
  onClearInitialUsername?: () => void;
}

const INTEREST_FILTERS = [
  'All',
  'AI',
  'Software Development',
  'Cybersecurity',
  'Automation',
  'Design',
  'Filmmaking',
  'Marketing',
  'Finance',
  'Hardware',
  'Research',
];

export function DiveView({
  storageMode,
  currentUserId,
  onOpenMyProfile,
  initialUsername,
  onClearInitialUsername,
}: DiveViewProps) {
  const [mode, setMode] = useState<'founders' | 'projects'>('founders');
  const [search, setSearch] = useState('');
  const [interestFilter, setInterestFilter] = useState('All');
  const [skillFilter, setSkillFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [profiles, setProfiles] = useState<PublicProfile[]>([]);
  const [projects, setProjects] = useState<FounderProject[]>([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [schemaReady, setSchemaReady] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [selectedDetail, setSelectedDetail] = useState<{
    profile: PublicProfile;
    projects: FounderProject[];
  } | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [reportTarget, setReportTarget] = useState<{
    type: 'profile' | 'project';
    id: string;
    label: string;
  } | null>(null);
  const [reportReason, setReportReason] = useState<ReportReason>('Spam');
  const [reportDetails, setReportDetails] = useState('');
  const [reportNote, setReportNote] = useState<string | null>(null);

  const loadDirectory = useCallback(
    async (pageNum: number, append: boolean) => {
      if (append) setLoadingMore(true);
      else setLoading(true);
      setErrorMsg(null);

      if (mode === 'founders') {
        const res = await fetchDivePublicProfiles({
          search,
          interest: interestFilter,
          skill: skillFilter.trim() || 'All',
          page: pageNum,
          pageSize: 12,
        });
        setSchemaReady(res.schemaReady);
        if (res.error) setErrorMsg(res.error);
        setHasMore(Boolean(res.hasMore));
        setProfiles((prev) => (append ? [...prev, ...res.data] : res.data));
      } else {
        const res = await fetchDivePublicProjects({
          search,
          category: categoryFilter,
          status: statusFilter,
          page: pageNum,
          pageSize: 12,
        });
        setSchemaReady(res.schemaReady);
        if (res.error) setErrorMsg(res.error);
        setHasMore(Boolean(res.hasMore));
        setProjects((prev) => (append ? [...prev, ...res.data] : res.data));
      }

      setPage(pageNum);
      setLoading(false);
      setLoadingMore(false);
    },
    [mode, search, interestFilter, skillFilter, categoryFilter, statusFilter]
  );

  useEffect(() => {
    const t = window.setTimeout(() => {
      loadDirectory(0, false);
    }, 220);
    return () => window.clearTimeout(t);
  }, [loadDirectory]);

  const openProfileByUsername = useCallback(async (username: string) => {
    setDetailLoading(true);
    setErrorMsg(null);
    const res = await fetchProfileDetailByUsername(username);
    setDetailLoading(false);
    setSchemaReady(res.schemaReady);
    if (res.error) {
      setErrorMsg(res.error);
      return;
    }
    if (!res.data.profile) {
      setErrorMsg(`No public or unlisted profile found for @${username}.`);
      return;
    }
    setSelectedDetail({ profile: res.data.profile, projects: res.data.projects });
  }, []);

  useEffect(() => {
    if (initialUsername) {
      openProfileByUsername(initialUsername);
      onClearInitialUsername?.();
    }
  }, [initialUsername, openProfileByUsername, onClearInitialUsername]);

  const handleSubmitReport = async () => {
    if (!reportTarget) return;
    const res = await submitDiveReport(storageMode, currentUserId, {
      targetType: reportTarget.type,
      targetId: reportTarget.id,
      reason: reportReason,
      details: reportDetails,
    });
    if (res.ok) {
      setReportNote('Report received for review. Thank you for helping keep DIVE safe.');
      setReportDetails('');
      window.setTimeout(() => {
        setReportTarget(null);
        setReportNote(null);
      }, 1600);
    } else {
      setReportNote(res.error ?? 'Could not submit report right now.');
    }
  };

  if (detailLoading) {
    return (
      <div className="fa-surface border p-12 flex flex-col items-center justify-center gap-3 text-[#6D6960]">
        <Loader2 className="w-5 h-5 animate-spin text-[#E8835A]" aria-hidden="true" />
        <p className="text-sm">Opening founder profile…</p>
      </div>
    );
  }

  if (selectedDetail) {
    return (
      <div className="space-y-4">
        <PublicProfileView
          profile={selectedDetail.profile}
          projects={selectedDetail.projects}
          isOwner={selectedDetail.profile.userId === currentUserId}
          onBack={() => setSelectedDetail(null)}
          onEditProfile={onOpenMyProfile}
          onReportProfile={() =>
            setReportTarget({
              type: 'profile',
              id: selectedDetail.profile.userId,
              label: `@${selectedDetail.profile.username}`,
            })
          }
          onReportProject={(proj) =>
            setReportTarget({
              type: 'project',
              id: proj.id,
              label: proj.title,
            })
          }
        />

        {reportTarget && (
          <div className="fixed inset-0 z-50 bg-[#181715]/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl border border-[#E2DBCF] max-w-md w-full p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold">Report {reportTarget.label}</h3>
                <button
                  type="button"
                  onClick={() => {
                    setReportTarget(null);
                    setReportNote(null);
                  }}
                  className="p-1 text-[#6D6960] hover:text-[#181715]"
                  aria-label="Close report dialog"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <label className="block space-y-1 text-xs font-medium text-[#524F49]">
                <span>Reason</span>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value as ReportReason)}
                  className="w-full px-3 py-2 rounded-xl border border-[#CFC6B6] bg-white text-sm"
                >
                  {REPORT_REASONS.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1 text-xs font-medium text-[#524F49]">
                <span>Details (optional)</span>
                <textarea
                  rows={3}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Share context so this report can be reviewed accurately."
                  className="w-full px-3 py-2 rounded-xl border border-[#CFC6B6] bg-white text-sm"
                />
              </label>
              {reportNote && <p className="text-xs text-[#284D74]">{reportNote}</p>}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setReportTarget(null);
                    setReportNote(null);
                  }}
                  className="px-4 py-2 rounded-xl border border-[#CFC6B6] text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSubmitReport}
                  className="px-4 py-2 rounded-xl bg-[#A63A32] text-white text-xs font-semibold"
                >
                  Submit report
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Editorial Discovery Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#181715]/10 pb-5">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#6D6960]">
            <Compass className="w-3.5 h-3.5 text-[#E8835A]" aria-hidden="true" />
            <span>Founder Discovery Directory</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#181715]">
            DIVE
          </h1>
          <p className="text-sm sm:text-base text-[#524F49] max-w-xl">
            Discover people. Explore projects. Learn from journeys. A calm directory with no infinite feed or noise.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenMyProfile}
          className="self-start sm:self-auto px-4 py-2.5 rounded-xl bg-[#181715] hover:bg-[#2F2D29] text-[#FBF8F1] text-xs sm:text-sm font-medium whitespace-nowrap transition-colors"
        >
          Manage my public profile
        </button>
      </header>

      {/* Mode Switch + Search + Filters */}
      <div className="fa-surface border p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div role="tablist" aria-label="Directory view" className="inline-flex p-1 rounded-xl bg-[#EFEAE0] self-start">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'founders'}
              onClick={() => setMode('founders')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                mode === 'founders'
                  ? 'bg-white text-[#181715] shadow-xs'
                  : 'text-[#6D6960] hover:text-[#181715]'
              }`}
            >
              <Users className="w-4 h-4" aria-hidden="true" />
              <span>Founders</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'projects'}
              onClick={() => setMode('projects')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                mode === 'projects'
                  ? 'bg-white text-[#181715] shadow-xs'
                  : 'text-[#6D6960] hover:text-[#181715]'
              }`}
            >
              <FolderKanban className="w-4 h-4" aria-hidden="true" />
              <span>Projects</span>
            </button>
          </div>

          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#6D6960] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                mode === 'founders'
                  ? 'Search by username or display name…'
                  : 'Search published projects…'
              }
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#CFC6B6] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#4B3E7F]/25"
            />
          </div>
        </div>

        {mode === 'founders' ? (
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex flex-wrap gap-1.5 flex-1">
              {INTEREST_FILTERS.map((interest) => (
                <button
                  key={interest}
                  type="button"
                  onClick={() => setInterestFilter(interest)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                    interestFilter === interest
                      ? 'bg-[#181715] text-white'
                      : 'bg-[#F4F1EA] text-[#524F49] hover:text-[#181715]'
                  }`}
                >
                  {interest}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={skillFilter}
              onChange={(e) => setSkillFilter(e.target.value)}
              placeholder="Filter by skill (e.g. React)"
              className="sm:w-48 px-3 py-1.5 rounded-xl border border-[#CFC6B6] bg-white text-xs"
            />
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-[#524F49]">
              <span>Category</span>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-[#CFC6B6] bg-white text-xs"
              >
                <option value="All">All categories</option>
                {PROJECT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="inline-flex items-center gap-2 text-xs text-[#524F49]">
              <span>Status</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-[#CFC6B6] bg-white text-xs"
              >
                <option value="All">All statuses</option>
                {PROJECT_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
          </div>
        )}
      </div>

      {/* Honest Schema Setup Notice (never shows fake founders) */}
      {!schemaReady && (
        <div className="rounded-2xl bg-[#FBF6E8] border border-[#E6D7A8] p-4 sm:p-5 text-sm text-[#5E4A16] space-y-1">
          <p className="font-semibold">DIVE directory is ready for activation</p>
          <p className="text-xs leading-relaxed">
            Once the DIVE database update is applied to your connected workspace, published founders and projects will appear here automatically. You can draft and preview your own profile now inside <strong>My Profile</strong>.
          </p>
        </div>
      )}

      {errorMsg && (
        <div role="alert" className="rounded-2xl bg-[#FBF2F0] border border-[#E7C6BF] px-4 py-3 text-sm text-[#7A2E20]">
          {errorMsg}
        </div>
      )}

      {/* Results Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="fa-surface border p-5 h-44 animate-pulse space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#EFEAE0]" />
                <div className="space-y-1.5 flex-1">
                  <div className="h-3.5 w-2/3 rounded bg-[#EFEAE0]" />
                  <div className="h-3 w-1/3 rounded bg-[#EFEAE0]" />
                </div>
              </div>
              <div className="h-3 w-full rounded bg-[#EFEAE0]" />
              <div className="h-3 w-4/5 rounded bg-[#EFEAE0]" />
            </div>
          ))}
        </div>
      ) : mode === 'founders' ? (
        profiles.length === 0 ? (
          <div className="fa-surface border p-10 text-center space-y-3">
            <Users className="w-7 h-7 text-[#9C968B] mx-auto" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-[#181715]">
              No public founders match yet
            </h2>
            <p className="text-sm text-[#6D6960] max-w-md mx-auto">
              Only profiles explicitly set to <strong>Public</strong> appear in DIVE. Private and unlisted profiles stay hidden.
            </p>
            <button
              type="button"
              onClick={onOpenMyProfile}
              className="px-4 py-2 rounded-xl bg-[#181715] text-white text-xs font-semibold"
            >
              Create or publish my profile
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {profiles.map((prof) => (
              <article
                key={prof.userId}
                className="fa-surface border p-5 flex flex-col gap-3 hover:border-[#181715]/30 transition-colors"
              >
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 rounded-xl bg-[#181715] text-[#FBF8F1] font-display font-bold text-lg flex items-center justify-center overflow-hidden shrink-0">
                    {prof.avatarUrl ? (
                      <img
                        src={prof.avatarUrl}
                        alt={prof.displayName || prof.username}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      (prof.displayName || prof.username).slice(0, 1).toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display text-base font-bold text-[#181715] truncate">
                      {prof.displayName || prof.username}
                    </h2>
                    <p className="font-mono text-xs text-[#6D6960] truncate">@{prof.username}</p>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-[#524F49] line-clamp-3 leading-relaxed">
                  {prof.bio || 'Building calmly and sharing progress.'}
                </p>

                {(prof.skills.length > 0 || prof.interests.length > 0) && (
                  <div className="flex flex-wrap gap-1.5">
                    {prof.skills.slice(0, 3).map((s) => (
                      <span key={s} className="px-2 py-0.5 rounded bg-[#181715]/[0.06] text-[11px] font-medium text-[#181715]">
                        {s}
                      </span>
                    ))}
                    {prof.interests.slice(0, 2).map((i) => (
                      <span key={i} className="px-2 py-0.5 rounded bg-[#E4F0E6]/80 text-[11px] font-medium text-[#1F4229]">
                        {i}
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 pt-2 mt-auto border-t border-[#181715]/8">
                  <button
                    type="button"
                    onClick={() => openProfileByUsername(prof.username)}
                    className="text-xs font-semibold text-[#181715] hover:text-[#E8835A] transition-colors"
                  >
                    View profile →
                  </button>
                  {prof.userId !== currentUserId && (
                    <button
                      type="button"
                      onClick={() =>
                        setReportTarget({
                          type: 'profile',
                          id: prof.userId,
                          label: `@${prof.username}`,
                        })
                      }
                      aria-label={`Report @${prof.username}`}
                      className="text-[#8C867C] hover:text-[#A63A32] p-1"
                    >
                      <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )
      ) : projects.length === 0 ? (
        <div className="fa-surface border p-10 text-center space-y-3">
          <FolderKanban className="w-7 h-7 text-[#9C968B] mx-auto" aria-hidden="true" />
          <h2 className="font-display text-lg font-bold text-[#181715]">
            No published projects match yet
          </h2>
          <p className="text-sm text-[#6D6960] max-w-md mx-auto">
            Founders can publish external websites, prototypes, and repositories from their Project Showcase in <strong>My Profile</strong>.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((proj) => {
            const safeWeb = proj.websiteUrl ? sanitizeExternalUrl(proj.websiteUrl) : null;
            const safeRepo = proj.repositoryUrl ? sanitizeExternalUrl(proj.repositoryUrl) : null;
            return (
              <article key={proj.id} className="fa-surface border overflow-hidden flex flex-col">
                {proj.thumbnailUrl && (
                  <div className="aspect-[16/9] w-full bg-[#EFEAE0] overflow-hidden">
                    <img
                      src={proj.thumbnailUrl}
                      alt={proj.title}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="p-5 flex-1 flex flex-col gap-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="font-display text-base font-bold text-[#181715] truncate">
                        {proj.title}
                      </h2>
                      <p className="text-xs text-[#6D6960]">{proj.category}</p>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold shrink-0 ${getStatusBadgeStyle(proj.status)}`}>
                      {proj.status}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#524F49] line-clamp-3">
                    {proj.shortDescription || proj.description}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 mt-auto pt-2 border-t border-[#181715]/8">
                    {safeWeb?.valid && safeWeb.url && (
                      <a
                        href={safeWeb.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#1F4229] hover:underline"
                      >
                        <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Site</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    )}
                    {safeRepo?.valid && safeRepo.url && (
                      <a
                        href={safeRepo.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#181715] hover:underline"
                      >
                        <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Repo</span>
                      </a>
                    )}
                    {proj.userId !== currentUserId && (
                      <button
                        type="button"
                        onClick={() =>
                          setReportTarget({ type: 'project', id: proj.id, label: proj.title })
                        }
                        aria-label={`Report project ${proj.title}`}
                        className="ml-auto text-[#8C867C] hover:text-[#A63A32] p-1"
                      >
                        <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Efficient Pagination */}
      {hasMore && !loading && (
        <div className="text-center pt-2">
          <button
            type="button"
            disabled={loadingMore}
            onClick={() => loadDirectory(page + 1, true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#181715]/15 bg-white hover:bg-[#FBF8F1] text-sm font-medium disabled:opacity-60"
          >
            {loadingMore && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            <span>Load more</span>
          </button>
        </div>
      )}

      {/* Inline Report Modal */}
      {reportTarget && !selectedDetail && (
        <div className="fixed inset-0 z-50 bg-[#181715]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[#E2DBCF] max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">Report {reportTarget.label}</h3>
              <button
                type="button"
                onClick={() => {
                  setReportTarget(null);
                  setReportNote(null);
                }}
                className="p-1 text-[#6D6960] hover:text-[#181715]"
                aria-label="Close report dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <label className="block space-y-1 text-xs font-medium text-[#524F49]">
              <span>Reason</span>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value as ReportReason)}
                className="w-full px-3 py-2 rounded-xl border border-[#CFC6B6] bg-white text-sm"
              >
                {REPORT_REASONS.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </label>
            <label className="block space-y-1 text-xs font-medium text-[#524F49]">
              <span>Details (optional)</span>
              <textarea
                rows={3}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Share brief context for review."
                className="w-full px-3 py-2 rounded-xl border border-[#CFC6B6] bg-white text-sm"
              />
            </label>
            {reportNote && <p className="text-xs text-[#284D74]">{reportNote}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setReportTarget(null);
                  setReportNote(null);
                }}
                className="px-4 py-2 rounded-xl border border-[#CFC6B6] text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmitReport}
                className="px-4 py-2 rounded-xl bg-[#A63A32] text-white text-xs font-semibold"
              >
                Submit report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
