import { useState } from 'react';
import {
  ArrowLeft,
  Award,
  Check,
  Code2,
  ExternalLink,
  Flag,
  Globe,
  Link2,
  Lock,
  Share2,
} from 'lucide-react';
import { FounderProject, PublicProfile } from '../types/dive';
import { getStatusBadgeStyle, sanitizeExternalUrl } from '../utils/diveLogic';

interface PublicProfileViewProps {
  profile: PublicProfile;
  projects: FounderProject[];
  isOwner?: boolean;
  isPreview?: boolean;
  onBack?: () => void;
  onReportProfile?: () => void;
  onReportProject?: (project: FounderProject) => void;
  onEditProfile?: () => void;
}

export function PublicProfileView({
  profile,
  projects,
  isOwner = false,
  isPreview = false,
  onBack,
  onReportProfile,
  onReportProject,
  onEditProfile,
}: PublicProfileViewProps) {
  const [copied, setCopied] = useState(false);

  const visibleSections = [...profile.customSections]
    .filter((s) => s.visible && (s.title.trim() || s.content.trim()))
    .sort((a, b) => a.order - b.order);

  const visibleProjects = isPreview || isOwner
    ? projects
    : projects.filter((p) => p.visibility !== 'private');

  const safeShareUrl = `${window.location.origin}/?dive=${encodeURIComponent(profile.username)}`;

  const handleCopyLink = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(safeShareUrl).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  };

  const renderSafeLink = (
    url: string | null | undefined,
    label: string,
    icon: React.ReactNode
  ) => {
    if (!url) return null;
    const checked = sanitizeExternalUrl(url);
    if (!checked.valid || !checked.url) return null;
    return (
      <a
        href={checked.url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#181715]/12 bg-white hover:bg-[#FBF8F1] text-xs font-medium text-[#181715] transition-colors"
      >
        {icon}
        <span className="truncate max-w-[180px]">{label}</span>
        <ExternalLink className="w-3 h-3 text-[#6D6960] shrink-0" aria-hidden="true" />
      </a>
    );
  };

  return (
    <div className="space-y-6">
      {(onBack || isPreview) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#524F49] hover:text-[#181715]"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>{isPreview ? 'Back to editor' : 'Back to DIVE'}</span>
            </button>
          ) : <div />}

          <div className="flex items-center gap-2">
            {isPreview && (
              <span className="px-2.5 py-1 rounded-full bg-[#F3EEFA] text-[#4B3E7F] text-xs font-semibold">
                Preview mode · {profile.visibility}
              </span>
            )}
            {isOwner && onEditProfile && !isPreview && (
              <button
                type="button"
                onClick={onEditProfile}
                className="px-3 py-1.5 rounded-xl border border-[#181715]/15 bg-white text-xs font-medium hover:bg-[#FBF8F1]"
              >
                Edit profile
              </button>
            )}
            {profile.visibility !== 'private' && (
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#181715]/15 bg-white text-xs font-medium hover:bg-[#FBF8F1]"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#1F4229]" /> : <Share2 className="w-3.5 h-3.5" />}
                <span>{copied ? 'Link copied' : 'Share'}</span>
              </button>
            )}
            {!isOwner && onReportProfile && (
              <button
                type="button"
                onClick={onReportProfile}
                aria-label="Report profile"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[#181715]/12 text-xs text-[#6D6960] hover:text-[#A63A32] hover:border-[#E7C6BF] bg-white"
              >
                <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Report</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Editorial Profile Hero Card */}
      <article className="fa-surface border overflow-hidden">
        <div className="h-36 sm:h-48 w-full bg-gradient-to-br from-[#F3EEFA] via-[#FBF8F1] to-[#E4F0E6] relative">
          {profile.coverUrl && (
            <img
              src={profile.coverUrl}
              alt={`${profile.displayName || profile.username} cover`}
              loading="lazy"
              className="w-full h-full object-cover"
            />
          )}
        </div>

        <div className="px-5 sm:px-8 pb-7">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-10 sm:-mt-12 mb-4 relative z-10">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl border-4 border-white bg-[#181715] text-[#FBF8F1] flex items-center justify-center font-display text-2xl sm:text-3xl font-bold overflow-hidden shadow-sm shrink-0">
              {profile.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt={profile.displayName || profile.username}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              ) : (
                (profile.displayName || profile.username || 'F').slice(0, 1).toUpperCase()
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {profile.visibility === 'private' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EFEAE0] text-[#5C5850] text-xs font-medium">
                  <Lock className="w-3 h-3" aria-hidden="true" /> Private profile
                </span>
              )}
              {profile.visibility === 'unlisted' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E4EEF7] text-[#284D74] text-xs font-medium">
                  <Link2 className="w-3 h-3" aria-hidden="true" /> Unlisted (link only)
                </span>
              )}
              {profile.visibility === 'public' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E4F0E6] text-[#1F4229] text-xs font-medium">
                  <Globe className="w-3 h-3" aria-hidden="true" /> Public in DIVE
                </span>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#181715]">
                {profile.displayName || profile.username}
              </h2>
              <p className="font-mono text-xs sm:text-sm text-[#6D6960]">@{profile.username}</p>
            </div>

            {profile.bio && (
              <p className="text-sm sm:text-base text-[#3E3C37] max-w-2xl leading-relaxed whitespace-pre-line">
                {profile.bio}
              </p>
            )}

            {(profile.skills.length > 0 || profile.interests.length > 0) && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {profile.skills.map((skill) => (
                  <span
                    key={`sk-${skill}`}
                    className="px-2.5 py-1 rounded-lg bg-[#181715]/[0.06] text-xs font-medium text-[#181715]"
                  >
                    {skill}
                  </span>
                ))}
                {profile.interests.map((interest) => (
                  <span
                    key={`in-${interest}`}
                    className="px-2.5 py-1 rounded-lg bg-[#E4F0E6]/80 text-xs font-medium text-[#1F4229]"
                  >
                    {interest}
                  </span>
                ))}
              </div>
            )}

            {(profile.socialLinks.length > 0 || profile.externalLinks.length > 0) && (
              <div className="flex flex-wrap gap-2 pt-2">
                {profile.socialLinks.map((link) =>
                  renderSafeLink(
                    link.url,
                    link.label || link.platform || 'Social link',
                    <Globe className="w-3.5 h-3.5 text-[#4B3E7F]" aria-hidden="true" />
                  )
                )}
                {profile.externalLinks.map((link) =>
                  renderSafeLink(
                    link.url,
                    link.label || 'Link',
                    <Link2 className="w-3.5 h-3.5 text-[#284D74]" aria-hidden="true" />
                  )
                )}
              </div>
            )}
          </div>
        </div>
      </article>

      {/* Custom Builder Sections */}
      {visibleSections.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleSections.map((sec) => (
            <section key={sec.id} className="fa-surface border p-5 sm:p-6 space-y-2">
              <h3 className="font-display text-lg font-bold text-[#181715]">{sec.title}</h3>
              <p className="text-sm text-[#4B4842] leading-relaxed whitespace-pre-line">
                {sec.content}
              </p>
            </section>
          ))}
        </div>
      )}

      {/* Optional Featured Achievements */}
      {profile.featuredAchievements.length > 0 && (
        <section className="fa-surface border p-5 sm:p-6 space-y-3">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-[#E8835A]" aria-hidden="true" />
            <h3 className="font-display text-lg font-bold text-[#181715]">Milestones shared</h3>
          </div>
          <ul className="grid sm:grid-cols-2 gap-2">
            {profile.featuredAchievements.map((ach, idx) => (
              <li
                key={`${ach}-${idx}`}
                className="rounded-xl bg-[#FBF8F1] border border-[#E6DFD3] px-3.5 py-2.5 text-sm text-[#181715]"
              >
                {ach}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Project Showcase */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-2">
          <div>
            <h3 className="font-display text-xl font-bold text-[#181715]">Project Showcase</h3>
            <p className="text-xs text-[#6D6960]">
              External projects built by this founder. FOUNDER ARC showcases links only and does not host external builds.
            </p>
          </div>
          <span className="font-mono text-xs text-[#6D6960]">{visibleProjects.length} projects</span>
        </div>

        {visibleProjects.length === 0 ? (
          <div className="fa-surface border p-6 text-center text-sm text-[#6D6960]">
            No published projects shared yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleProjects.map((project) => (
              <article key={project.id} className="fa-surface border overflow-hidden flex flex-col">
                {project.thumbnailUrl && (
                  <div className="aspect-[16/9] w-full bg-[#EFEAE0] overflow-hidden">
                    <img
                      src={project.thumbnailUrl}
                      alt={project.title}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="p-5 flex-1 flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-display text-lg font-bold text-[#181715]">
                        {project.title}
                      </h4>
                      <p className="text-xs text-[#6D6960]">{project.category}</p>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold whitespace-nowrap ${getStatusBadgeStyle(project.status)}`}
                    >
                      {project.status}
                    </span>
                  </div>

                  {project.shortDescription && (
                    <p className="text-sm font-medium text-[#2E2C28]">{project.shortDescription}</p>
                  )}
                  {project.description && (
                    <p className="text-xs sm:text-sm text-[#524F49] leading-relaxed whitespace-pre-line">
                      {project.description}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 mt-auto pt-2">
                    {renderSafeLink(
                      project.websiteUrl,
                      'Visit website',
                      <Globe className="w-3.5 h-3.5 text-[#1F4229]" aria-hidden="true" />
                    )}
                    {renderSafeLink(
                      project.repositoryUrl,
                      'Repository',
                      <Code2 className="w-3.5 h-3.5 text-[#181715]" aria-hidden="true" />
                    )}
                    {project.resourceLinks.map((res) =>
                      renderSafeLink(
                        res.url,
                        res.label,
                        <Link2 className="w-3.5 h-3.5 text-[#284D74]" aria-hidden="true" />
                      )
                    )}
                    {!isOwner && onReportProject && (
                      <button
                        type="button"
                        onClick={() => onReportProject(project)}
                        aria-label={`Report project ${project.title}`}
                        className="ml-auto inline-flex items-center gap-1 text-[11px] text-[#6D6960] hover:text-[#A63A32]"
                      >
                        <Flag className="w-3 h-3" aria-hidden="true" />
                        <span>Report</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
