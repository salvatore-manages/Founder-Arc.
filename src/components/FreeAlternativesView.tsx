import React, { useMemo, useState } from 'react';
import { ExternalLink, Heart, Search } from 'lucide-react';
import { FREE_ALTERNATIVES_CATEGORIES, FREE_ALTERNATIVES_LIST } from '../constants/ecosystem';

interface FreeAlternativesViewProps {
  favoriteIds: string[];
  onToggleFavorite: (id: string) => void;
}

const CLASS_STYLE: Record<string, string> = {
  Free: 'bg-[#E4F0E6] text-[#275435]',
  'Open-source': 'bg-[#E4EEF7] text-[#274F78]',
  Freemium: 'bg-[#FBF1CF] text-[#6E5218]',
  Paid: 'bg-[#FBE8DA] text-[#96411C]',
};

export const FreeAlternativesView: React.FC<FreeAlternativesViewProps> = ({
  favoriteIds,
  onToggleFavorite,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [classification, setClassification] = useState<string>('All');
  const [savedOnly, setSavedOnly] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FREE_ALTERNATIVES_LIST.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (classification !== 'All' && item.classification !== classification) return false;
      if (savedOnly && !favoriteIds.includes(item.id)) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.replaces.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [query, category, classification, savedOnly, favoriteIds]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6D6961]">
          Curated Directory · 13 Categories
        </p>
        <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-0.5">
          Free &amp; Open-Source Alternatives
        </h2>
        <p className="text-sm text-[#524F49] mt-1 max-w-2xl">
          Verified replacements for expensive software, clearly marked Free, Open-source, Freemium, or Paid with real limitations and last-checked dates.
        </p>
      </div>

      {/* Filters */}
      <div className="fa-surface border p-4 space-y-3">
        <div className="flex flex-wrap gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-[#6D6961] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tools or what they replace (e.g. Photoshop, Zapier)..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-[#CFC6B6] bg-white"
            />
          </div>
          <select
            value={classification}
            onChange={(e) => setClassification(e.target.value)}
            className="px-3 py-2 text-sm rounded-xl border border-[#CFC6B6] bg-white"
          >
            <option value="All">All tiers</option>
            <option value="Free">Free</option>
            <option value="Open-source">Open-source</option>
            <option value="Freemium">Freemium</option>
            <option value="Paid">Paid</option>
          </select>
          <button
            type="button"
            onClick={() => setSavedOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
              savedOnly ? 'bg-[#FBE8DA] border-[#E89B6E] text-[#96411C]' : 'bg-white border-[#CFC6B6] text-[#524F49]'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${savedOnly ? 'fill-current' : ''}`} />
            Saved ({favoriteIds.length})
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {['All', ...FREE_ALTERNATIVES_CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1 rounded-full text-xs font-medium border cursor-pointer ${
                category === cat
                  ? 'bg-[#181715] text-white border-[#181715]'
                  : 'bg-white text-[#524F49] border-[#E2DBCF]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Results grid */}
      {filtered.length === 0 ? (
        <div className="fa-surface border p-8 text-center text-sm text-[#6D6961]">
          No alternatives matched your filters. Try clearing your search or switching category.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {filtered.map((item) => {
            const isFav = favoriteIds.includes(item.id);
            return (
              <article key={item.id} className="fa-surface border p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-[#6D6961]">
                          {item.category}
                        </span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${CLASS_STYLE[item.classification] ?? 'bg-[#ECE6DB] text-[#181715]'}`}>
                          {item.classification}
                        </span>
                      </div>
                      <h3 className="font-display text-lg font-bold mt-1">{item.name}</h3>
                      <p className="text-xs font-medium text-[#96411C]">Replaces: {item.replaces}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(item.id)}
                      aria-label={isFav ? `Remove ${item.name} from favorites` : `Save ${item.name} to favorites`}
                      className={`p-2 rounded-xl border cursor-pointer ${
                        isFav ? 'bg-[#FBE8DA] border-[#E89B6E] text-[#96411C]' : 'bg-white border-[#E2DBCF] text-[#6D6961]'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  <p className="text-sm text-[#524F49] leading-relaxed">{item.description}</p>

                  <ul className="text-xs text-[#524F49] space-y-1">
                    {item.features.map((f) => (
                      <li key={f}>· {f}</li>
                    ))}
                  </ul>

                  <div className="pt-2 border-t border-[#ECE6DB] text-xs text-[#6D6961] space-y-1">
                    <p><strong className="text-[#181715]">Limitations:</strong> {item.limitations}</p>
                    <p><strong className="text-[#181715]">Platforms:</strong> {item.platforms}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] text-[#6D6961]">Verified {item.lastVerified}</span>
                  <a
                    href={item.websiteUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#181715] hover:underline"
                  >
                    Official site <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
