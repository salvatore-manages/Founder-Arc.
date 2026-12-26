import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, ChevronDown, ChevronUp, Heart, Search, ShieldAlert, ShieldCheck } from 'lucide-react';
import { APP_ASSETS, TOOL_CATEGORIES } from '../constants/founder';
import {
  AutomationGuideItem,
  FounderToolItem,
  PricingClassification,
} from '../types/founder';
import { isValidExternalUrl } from '../utils/founderLogic';
import { SafeImage } from './SafeImage';

interface ToolsDirectoryProps {
  tools: FounderToolItem[];
  favoriteIds?: string[];
  onToggleFavorite?: (id: string) => void;
}

export function FounderToolsDirectory({ tools, favoriteIds = [], onToggleFavorite }: ToolsDirectoryProps) {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [pricingFilter, setPricingFilter] = useState<'all' | PricingClassification>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tools.filter((tool) => {
      if (selectedCategory !== 'all' && tool.category !== selectedCategory) return false;
      if (pricingFilter !== 'all' && tool.pricing !== pricingFilter) return false;
      if (!q) return true;
      return (
        tool.name.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.category.toLowerCase().includes(q) ||
        tool.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [tools, query, selectedCategory, pricingFilter]);

  return (
    <div className="space-y-6">
      {/* Editorial Workshop Banner */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center pb-5 border-b border-[#181715]/12">
        <div className="md:col-span-7 space-y-2">
          <p className="font-mono text-xs uppercase tracking-[0.1em] text-[#6D6960]">
            Curated shelf · {tools.length} verified tools
          </p>
          <h3 className="font-display text-2xl font-bold tracking-[-0.025em] text-[#181715]">
            A tidy workshop of everyday tools
          </h3>
          <p className="text-sm text-[#4B4842] leading-relaxed">
            Honest picks across AI, code, design, automation, research, and shipping — filtered by
            category and pricing.
          </p>
        </div>
        <div className="md:col-span-5">
          <div className="rounded-[22px] overflow-hidden border border-[#181715]/10 bg-[#FBE8DA]">
            <SafeImage
              src={APP_ASSETS.toolsWorkshop}
              alt="Wooden maker shelf holding tools, notebooks, headphones, and a small potted plant"
              className="w-full h-auto aspect-[4/3] object-cover max-h-[180px]"
              fallbackLabel="Tools shelf"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-[#7D796F] absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <label htmlFor="tools-search" className="sr-only">
            Search tools directory
          </label>
          <input
            id="tools-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tools, features, or tags..."
            className="w-full min-h-[42px] pl-10 pr-4 rounded-xl border border-[#181715]/14 bg-[#FBF8F1] text-sm focus:bg-white focus:border-[#4B3E7F] focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter tools by category"
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="min-h-[42px] px-3 rounded-xl border border-[#181715]/14 bg-[#FBF8F1] text-sm text-[#181715]"
        >
          <option value="all">All categories ({TOOL_CATEGORIES.length})</option>
          {TOOL_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter tools by pricing"
          value={pricingFilter}
          onChange={(e) => setPricingFilter(e.target.value as 'all' | PricingClassification)}
          className="min-h-[42px] px-3 rounded-xl border border-[#181715]/14 bg-[#FBF8F1] text-sm text-[#181715]"
        >
          <option value="all">Any pricing</option>
          <option value="Free">Free</option>
          <option value="Open-source">Open-source</option>
          <option value="Freemium">Freemium</option>
          <option value="Paid">Paid</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="py-10 text-center text-sm text-[#66625A] border-t border-b border-[#181715]/10">
          No tools matched your search.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((tool) => {
            const safeUrl = isValidExternalUrl(tool.websiteUrl) ? tool.websiteUrl : '#';
            return (
              <article
                key={tool.id}
                className="bg-[#FBF8F1] rounded-[24px] border border-[#181715]/10 hover:border-[#181715]/24 transition-colors p-5 sm:p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-lg font-bold text-[#181715]">
                        {tool.name}
                      </h3>
                      <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#6D6960]">
                        {tool.category} · {tool.pricing}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {onToggleFavorite && (
                        <button
                          type="button"
                          onClick={() => onToggleFavorite(tool.id)}
                          aria-label={favoriteIds.includes(tool.id) ? `Remove ${tool.name} from favorites` : `Save ${tool.name}`}
                          className={`min-h-[36px] min-w-[36px] rounded-xl flex items-center justify-center cursor-pointer ${
                            favoriteIds.includes(tool.id) ? 'text-[#96411C] bg-[#FBE8DA]' : 'text-[#6D6961] hover:bg-[#EFECE4]'
                          }`}
                        >
                          <Heart className={`w-4 h-4 ${favoriteIds.includes(tool.id) ? 'fill-current' : ''}`} />
                        </button>
                      )}
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Visit ${tool.name} official website`}
                        className="min-h-[36px] min-w-[36px] rounded-xl hover:bg-[#EFECE4] flex items-center justify-center text-[#57544D]"
                      >
                        <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                  <p className="text-sm text-[#3F3D37] leading-relaxed">{tool.description}</p>
                  {tool.features.length > 0 && (
                    <p className="text-xs text-[#66625A]">
                      Features: {tool.features.join(' · ')}
                    </p>
                  )}
                </div>
                {tool.tags.length > 0 && (
                  <p className="text-xs text-[#7D796F] pt-2 border-t border-[#181715]/8">
                    {tool.tags.join(' · ')}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface AutomationGuidesProps {
  guides: AutomationGuideItem[];
  favoriteIds?: string[];
  onToggleFavorite?: (id: string) => void;
}

export function AutomationGuidesView({ guides, favoriteIds = [], onToggleFavorite }: AutomationGuidesProps) {
  const [expandedId, setExpandedId] = useState<string | null>(guides[0]?.id ?? null);
  const [difficultyFilter, setDifficultyFilter] = useState<
    'all' | 'Beginner' | 'Intermediate' | 'Advanced'
  >('all');

  const filtered = guides.filter((g) =>
    difficultyFilter === 'all' ? true : g.difficulty === difficultyFilter
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#181715]/12">
        <p className="text-sm text-[#4B4842]">
          Step-by-step workflows from simple habits to advanced maker pipelines.
        </p>
        <div className="inline-flex p-1 rounded-xl bg-[#ECE8DF]">
          {(['all', 'Beginner', 'Intermediate', 'Advanced'] as const).map((level) => (
            <button
              key={level}
              type="button"
              onClick={() => setDifficultyFilter(level)}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-medium capitalize transition-colors ${
                difficultyFilter === level
                  ? 'bg-[#FBF8F1] text-[#181715] shadow-xs'
                  : 'text-[#5D5A52] hover:text-[#181715]'
              }`}
            >
              {level}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="py-10 text-center text-sm text-[#66625A] border-t border-b border-[#181715]/10">
          No guides available for this difficulty level yet.
        </div>
      ) : (
        <div className="divide-y divide-[#181715]/12 border-b border-[#181715]/12">
          {filtered.map((guide) => {
            const expanded = expandedId === guide.id;
            return (
              <article key={guide.id} className="overflow-hidden">
                <div className="w-full py-5 px-2 flex items-start justify-between gap-4 hover:bg-[#FBF8F1]/60 transition-colors rounded-xl">
                  <button
                    type="button"
                    onClick={() => setExpandedId(expanded ? null : guide.id)}
                    aria-expanded={expanded}
                    className="flex-1 text-left space-y-1 cursor-pointer"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-lg font-bold text-[#181715]">
                        {guide.title}
                      </h3>
                      {guide.verificationStatus === 'verified' && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E4F0E6] text-[#275435]">
                          <ShieldCheck className="w-3 h-3" /> Verified {guide.lastVerified ?? ''}
                        </span>
                      )}
                      {guide.verificationStatus === 'requires_verification' && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FBF1CF] text-[#6E5218]">
                          <ShieldAlert className="w-3 h-3" /> Requires verification
                        </span>
                      )}
                    </div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#6D6960]">
                      {guide.category} · {guide.difficulty} · {guide.pricing}
                    </p>
                    <p className="text-sm text-[#3F3D37] leading-relaxed pt-1">{guide.summary}</p>
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    {onToggleFavorite && (
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(guide.id)}
                        aria-label={favoriteIds.includes(guide.id) ? `Remove ${guide.title} from favorites` : `Save ${guide.title}`}
                        className={`p-2 rounded-xl cursor-pointer ${
                          favoriteIds.includes(guide.id) ? 'text-[#96411C] bg-[#FBE8DA]' : 'text-[#6D6961] hover:bg-[#EFECE4]'
                        }`}
                      >
                        <Heart className={`w-4 h-4 ${favoriteIds.includes(guide.id) ? 'fill-current' : ''}`} />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setExpandedId(expanded ? null : guide.id)}
                      aria-label={expanded ? 'Collapse guide' : 'Expand guide'}
                      className="p-2 text-[#66625A] cursor-pointer"
                    >
                      {expanded ? (
                        <ChevronUp className="w-5 h-5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-5 h-5" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <AnimatePresence initial={false}>
                  {expanded && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="px-2 pb-6 pt-2 space-y-4">
                        <div className="rounded-2xl bg-[#FBF8F1] border border-[#181715]/10 p-4 space-y-4">
                          {guide.intro && (
                            <p className="text-sm text-[#35332E] leading-relaxed">{guide.intro}</p>
                          )}
                          {guide.whyUseIt && (
                            <div>
                              <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#6D6960] mb-1">
                                Why founders use it
                              </p>
                              <p className="text-sm text-[#35332E] leading-relaxed">{guide.whyUseIt}</p>
                            </div>
                          )}
                          {guide.freeVsPaid && (
                            <div className={`p-3 rounded-xl border text-xs leading-relaxed ${
                              guide.verificationStatus === 'requires_verification'
                                ? 'bg-[#FBF1CF]/60 border-[#E4C977] text-[#5C4412]'
                                : 'bg-white border-[#E2DBCF] text-[#35332E]'
                            }`}>
                              <strong className="block mb-0.5 uppercase tracking-wide text-[10px]">
                                Free vs Paid &amp; Verification Limits
                              </strong>
                              {guide.freeVsPaid}
                            </div>
                          )}
                          <div>
                            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#6D6960] mb-1">
                              Tools required
                            </p>
                            <p className="text-sm font-medium text-[#181715]">
                              {guide.toolsRequired.join(' · ')}
                            </p>
                          </div>
                          <div className="space-y-2">
                            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#6D6960]">
                              Step-by-step instructions
                            </p>
                            <ol className="list-decimal list-inside space-y-1.5 text-sm text-[#35332E] leading-relaxed">
                              {guide.steps.map((step, i) => (
                                <li key={i}>{step}</li>
                              ))}
                            </ol>
                          </div>
                          {guide.troubleshooting && guide.troubleshooting.length > 0 && (
                            <div className="space-y-1.5 pt-1 border-t border-[#E2DBCF]">
                              <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#6D6960]">
                                Troubleshooting &amp; notes
                              </p>
                              <ul className="space-y-1 text-xs text-[#524F49]">
                                {guide.troubleshooting.map((tip, i) => (
                                  <li key={i}>· {tip}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {guide.externalLinks.length > 0 && (
                            <div className="flex flex-wrap gap-3 pt-1">
                              {guide.externalLinks.map((link) =>
                                isValidExternalUrl(link.url) ? (
                                  <a
                                    key={link.url}
                                    href={link.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#284D74] hover:underline"
                                  >
                                    <span>{link.label}</span>
                                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                                  </a>
                                ) : null
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
