import { useMemo, useState } from 'react';
import { ArrowUpRight, ChevronDown, ChevronUp, Search } from 'lucide-react';
import { TOOL_CATEGORIES } from '../constants/founder';
import {
  AutomationGuideItem,
  FounderToolItem,
  PricingClassification,
} from '../types/founder';
import { isValidExternalUrl } from '../utils/founderLogic';

interface ToolsDirectoryProps {
  tools: FounderToolItem[];
}

export function FounderToolsDirectory({ tools }: ToolsDirectoryProps) {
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
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-[#8C8A82] absolute left-3.5 top-1/2 -translate-y-1/2"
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
            className="w-full min-h-[42px] pl-10 pr-4 rounded-xl border border-[#DFDBD2] bg-white text-sm focus:border-[#4F4186] focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter tools by category"
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="min-h-[42px] px-3 rounded-xl border border-[#DFDBD2] bg-white text-sm text-[#1A1A1A]"
        >
          <option value="all">All categories (12)</option>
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
          className="min-h-[42px] px-3 rounded-xl border border-[#DFDBD2] bg-white text-sm text-[#1A1A1A]"
        >
          <option value="all">Any pricing</option>
          <option value="Free">Free</option>
          <option value="Freemium">Freemium</option>
          <option value="Paid">Paid</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#E6E2D9] p-8 text-center text-sm text-[#6E6D68]">
          No tools matched your search.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((tool) => {
            const safeUrl = isValidExternalUrl(tool.websiteUrl) ? tool.websiteUrl : '#';
            return (
              <article
                key={tool.id}
                className="bg-white rounded-3xl border border-[#E6E2D9] p-5 sm:p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-lg font-semibold text-[#1A1A1A]">
                        {tool.name}
                      </h3>
                      <p className="text-xs text-[#6E6D68]">
                        {tool.category} · {tool.pricing}
                      </p>
                    </div>
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Visit ${tool.name} official website`}
                      className="min-h-[36px] min-w-[36px] rounded-xl hover:bg-[#F4F1EA] flex items-center justify-center text-[#575652] shrink-0"
                    >
                      <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                    </a>
                  </div>
                  <p className="text-sm text-[#4B4B48] leading-relaxed">{tool.description}</p>
                  {tool.features.length > 0 && (
                    <p className="text-xs text-[#6E6D68]">
                      Features: {tool.features.join(' · ')}
                    </p>
                  )}
                </div>
                {tool.tags.length > 0 && (
                  <p className="text-xs text-[#8C8A82]">{tool.tags.join(' · ')}</p>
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
}

export function AutomationGuidesView({ guides }: AutomationGuidesProps) {
  const [expandedId, setExpandedId] = useState<string | null>(guides[0]?.id ?? null);
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | 'Beginner' | 'Intermediate' | 'Advanced'>('all');

  const filtered = guides.filter((g) =>
    difficultyFilter === 'all' ? true : g.difficulty === difficultyFilter
  );

  return (
    <div className="space-y-4">
      <div className="inline-flex p-1 rounded-xl bg-[#EFECE4]">
        {(['all', 'Beginner', 'Intermediate', 'Advanced'] as const).map((level) => (
          <button
            key={level}
            type="button"
            onClick={() => setDifficultyFilter(level)}
            className={`min-h-[36px] px-3 rounded-lg text-xs font-medium capitalize ${
              difficultyFilter === level ? 'bg-white text-[#1A1A1A]' : 'text-[#575652]'
            }`}
          >
            {level}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#E6E2D9] p-8 text-center text-sm text-[#6E6D68]">
          No guides available for this difficulty level yet.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((guide) => {
            const expanded = expandedId === guide.id;
            return (
              <article
                key={guide.id}
                className="bg-white rounded-3xl border border-[#E6E2D9] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(expanded ? null : guide.id)}
                  aria-expanded={expanded}
                  className="w-full p-5 sm:p-6 flex items-start justify-between gap-4 text-left hover:bg-[#FAF8F4]/50 transition-colors"
                >
                  <div className="space-y-1">
                    <h3 className="font-display text-lg font-semibold text-[#1A1A1A]">
                      {guide.title}
                    </h3>
                    <p className="text-xs text-[#6E6D68]">
                      {guide.category} · {guide.difficulty} · {guide.pricing}
                    </p>
                    <p className="text-sm text-[#4B4B48] leading-relaxed pt-1">{guide.summary}</p>
                  </div>
                  {expanded ? (
                    <ChevronUp className="w-5 h-5 text-[#6E6D68] shrink-0 mt-1" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-[#6E6D68] shrink-0 mt-1" aria-hidden="true" />
                  )}
                </button>

                {expanded && (
                  <div className="px-5 sm:px-6 pb-6 pt-2 border-t border-[#EFECE4] space-y-4">
                    <div>
                      <p className="text-xs font-medium text-[#575652] mb-1">Tools required</p>
                      <p className="text-sm text-[#1A1A1A]">
                        {guide.toolsRequired.join(' · ')}
                      </p>
                    </div>
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-[#575652]">Step-by-step instructions</p>
                      <ol className="list-decimal list-inside space-y-1.5 text-sm text-[#3F3E3A] leading-relaxed">
                        {guide.steps.map((step, i) => (
                          <li key={i}>{step}</li>
                        ))}
                      </ol>
                    </div>
                    {guide.externalLinks.length > 0 && (
                      <div className="flex flex-wrap gap-3 pt-1">
                        {guide.externalLinks.map((link) =>
                          isValidExternalUrl(link.url) ? (
                            <a
                              key={link.url}
                              href={link.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#2C5178] hover:underline"
                            >
                              <span>{link.label}</span>
                              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </a>
                          ) : null
                        )}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
