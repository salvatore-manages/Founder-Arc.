import { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  Award,
  Bold,
  Heart,
  ImagePlus,
  Italic,
  Link2,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { APP_ASSETS } from '../constants/founder';
import { MemoImageRecord, MemoRecord } from '../types/founder';
import { formatLocalDateKey, isValidExternalUrl } from '../utils/founderLogic';
import { SafeImage } from './SafeImage';

interface MemoViewProps {
  memos: MemoRecord[];
  onSaveMemo: (payload: {
    id?: string;
    title: string;
    body: string;
    memoDate: string;
    tags: string[];
    externalUrls: string[];
    isFavorite: boolean;
    pendingFiles: File[];
    existingImages: MemoImageRecord[];
  }) => Promise<void>;
  onToggleFavorite: (memoId: string) => void;
  onDeleteMemo: (memo: MemoRecord) => Promise<void>;
  onOpenAddAchievement: () => void;
}

function renderFormattedText(text: string) {
  return text.split('\n').map((line, i) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
      return (
        <li key={i} className="ml-4 list-disc text-sm text-[#35332E] leading-relaxed">
          {renderInlineFormatting(trimmed.slice(2))}
        </li>
      );
    }
    if (trimmed.startsWith('> ')) {
      return (
        <p
          key={i}
          className="pl-3.5 py-1.5 italic text-sm text-[#57544D] border-l-2 border-[#E8835A] bg-[#FBF1CF]/40 rounded-r-lg"
        >
          {renderInlineFormatting(trimmed.slice(2))}
        </p>
      );
    }
    if (!trimmed) return <div key={i} className="h-2" />;
    return (
      <p key={i} className="text-sm text-[#35332E] leading-relaxed">
        {renderInlineFormatting(line)}
      </p>
    );
  });
}

function renderInlineFormatting(line: string) {
  const parts = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-[#181715]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export function MemoView({
  memos,
  onSaveMemo,
  onToggleFavorite,
  onDeleteMemo,
  onOpenAddAchievement,
}: MemoViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTag, setActiveTag] = useState<string>('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingMemo, setEditingMemo] = useState<MemoRecord | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [memoDate, setMemoDate] = useState(formatLocalDateKey(new Date()));
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [urlInput, setUrlInput] = useState('');
  const [externalUrls, setExternalUrls] = useState<string[]>([]);
  const [isFavorite, setIsFavorite] = useState(false);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<MemoImageRecord[]>([]);
  const [saving, setSaving] = useState(false);
  const [editorError, setEditorError] = useState<string | null>(null);

  const [confirmDelete, setConfirmDelete] = useState<MemoRecord | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    memos.forEach((m) => m.tags.forEach((t) => set.add(t)));
    return Array.from(set).sort();
  }, [memos]);

  const filteredMemos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return memos
      .filter((m) => {
        if (favoritesOnly && !m.isFavorite) return false;
        if (activeTag !== 'all' && !m.tags.includes(activeTag)) return false;
        if (!q) return true;
        return (
          m.title.toLowerCase().includes(q) ||
          m.body.toLowerCase().includes(q) ||
          m.tags.some((t) => t.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => b.memoDate.localeCompare(a.memoDate) || b.createdAt.localeCompare(a.createdAt));
  }, [memos, searchQuery, activeTag, favoritesOnly]);

  const groupedTimeline = useMemo(() => {
    const groups = new Map<string, MemoRecord[]>();
    filteredMemos.forEach((memo) => {
      const parsed = new Date(`${memo.memoDate}T12:00:00`);
      const label = Number.isNaN(parsed.getTime())
        ? 'Undated'
        : parsed.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      const list = groups.get(label) ?? [];
      list.push(memo);
      groups.set(label, list);
    });
    return Array.from(groups.entries());
  }, [filteredMemos]);

  function openCreateEditor() {
    setEditingMemo(null);
    setTitle('');
    setBody('');
    setMemoDate(formatLocalDateKey(new Date()));
    setTagInput('');
    setTags([]);
    setUrlInput('');
    setExternalUrls([]);
    setIsFavorite(false);
    setPendingFiles([]);
    setExistingImages([]);
    setEditorError(null);
    setEditorOpen(true);
  }

  function openEditEditor(memo: MemoRecord) {
    setEditingMemo(memo);
    setTitle(memo.title);
    setBody(memo.body);
    setMemoDate(memo.memoDate);
    setTagInput('');
    setTags([...memo.tags]);
    setUrlInput('');
    setExternalUrls([...memo.externalUrls]);
    setIsFavorite(memo.isFavorite);
    setPendingFiles([]);
    setExistingImages([...memo.images]);
    setEditorError(null);
    setEditorOpen(true);
  }

  function insertFormatting(prefix: string, suffix = '') {
    const el = textareaRef.current;
    if (!el) {
      setBody((prev) => `${prev}${prefix}${suffix}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = body.slice(start, end) || 'text';
    const next = `${body.slice(0, start)}${prefix}${selected}${suffix}${body.slice(end)}`;
    setBody(next);
  }

  function handleAddTag() {
    const clean = tagInput.trim().toLowerCase().replace(/^#/, '');
    if (!clean) return;
    if (!tags.includes(clean)) setTags([...tags, clean]);
    setTagInput('');
  }

  function handleAddUrl() {
    const clean = urlInput.trim();
    if (!clean) return;
    const normalized = /^https?:\/\//i.test(clean) ? clean : `https://${clean}`;
    if (!isValidExternalUrl(normalized)) {
      setEditorError('Enter a valid web address (starting with https://).');
      return;
    }
    if (!externalUrls.includes(normalized)) setExternalUrls([...externalUrls, normalized]);
    setUrlInput('');
    setEditorError(null);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const allowed = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
    const files = Array.from(e.target.files ?? []);
    const valid = files.filter((f) => allowed.has(f.type) && f.size <= 8 * 1024 * 1024);
    if (valid.length < files.length) {
      setEditorError('Only JPG, PNG, WebP, or GIF images under 8 MB can be attached.');
    }
    setPendingFiles((prev) => [...prev, ...valid]);
    e.target.value = '';
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setEditorError(null);
    if (body.trim().length < 2) {
      setEditorError('Write a few words before saving your memo.');
      return;
    }
    setSaving(true);
    try {
      await onSaveMemo({
        id: editingMemo?.id,
        title: title.trim(),
        body: body.trim(),
        memoDate,
        tags,
        externalUrls,
        isFavorite,
        pendingFiles,
        existingImages,
      });
      setEditorOpen(false);
    } catch (err) {
      setEditorError(err instanceof Error ? err.message : 'Unable to save memo.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Editorial Zine Header */}
      <header className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center pb-6 border-b border-[#181715]/12">
        <div className="md:col-span-7 space-y-3">
          <p className="font-mono text-xs uppercase tracking-[0.1em] text-[#6D6960]">
            Private archive · {memos.length} {memos.length === 1 ? 'entry' : 'entries'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#181715]">
            Memo
          </h1>
          <p className="text-sm sm:text-base text-[#4B4842] max-w-lg leading-relaxed">
            A calm scrapbook for field notes, photographs, reference links, and lessons worth
            keeping.
          </p>
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={openCreateEditor}
              className="min-h-[42px] px-4 rounded-xl bg-[#181715] hover:bg-[#2F2D29] text-[#FBF8F1] text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-4 h-4 text-[#FBE8DA]" aria-hidden="true" />
              <span>New memo</span>
            </motion.button>
            <button
              type="button"
              onClick={onOpenAddAchievement}
              className="min-h-[42px] px-3.5 rounded-xl bg-[#FBF1CF] border border-[#181715]/12 hover:bg-[#F7E9B8] text-sm font-medium text-[#574010] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Award className="w-4 h-4" aria-hidden="true" />
              <span>Log win</span>
            </button>
          </div>
        </div>

        <div className="md:col-span-5">
          <div className="rounded-[24px] overflow-hidden border border-[#181715]/10 bg-[#ECE7F8] shadow-[0_8px_24px_rgba(24,23,21,0.05)]">
            <SafeImage
              src={APP_ASSETS.memoDesk}
              alt="Open linen notebook surrounded by polaroids, constellations, and a cup of coffee"
              className="w-full h-auto object-cover aspect-[4/3]"
              fallbackLabel="Memo journal"
            />
          </div>
        </div>
      </header>

      {/* Search & Filter Toolbar */}
      {memos.length > 0 && (
        <section className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[#7D796F] absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <label htmlFor="memo-search" className="sr-only">
              Search memos
            </label>
            <input
              id="memo-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search titles, notes, or tags..."
              className="w-full min-h-[42px] pl-10 pr-4 rounded-xl border border-[#181715]/14 bg-[#FBF8F1] text-sm text-[#181715] placeholder:text-[#7D796F] focus:bg-white focus:border-[#4B3E7F] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
            <button
              type="button"
              aria-pressed={favoritesOnly}
              onClick={() => setFavoritesOnly((prev) => !prev)}
              className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                favoritesOnly
                  ? 'bg-[#FBF2F0] border-[#DFB9B0] text-[#8F3525]'
                  : 'bg-[#FBF8F1] border-[#181715]/14 text-[#57544D] hover:text-[#181715]'
              }`}
            >
              <Heart
                className="w-3.5 h-3.5"
                fill={favoritesOnly ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
              <span>Favorites</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTag('all')}
              className={`min-h-[40px] px-3 rounded-xl border text-xs font-medium whitespace-nowrap shrink-0 ${
                activeTag === 'all'
                  ? 'bg-[#181715] border-[#181715] text-[#FBF8F1]'
                  : 'bg-[#FBF8F1] border-[#181715]/14 text-[#57544D] hover:text-[#181715]'
              }`}
            >
              All
            </button>
            {allTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setActiveTag(tag)}
                className={`min-h-[40px] px-3 rounded-xl border text-xs font-medium whitespace-nowrap shrink-0 ${
                  activeTag === tag
                    ? 'bg-[#ECE7F8] border-[#B9AEDB] text-[#4B3E7F]'
                    : 'bg-[#FBF8F1] border-[#181715]/14 text-[#57544D] hover:text-[#181715]'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Chronological Timeline or Empty State */}
      {memos.length === 0 ? (
        <section className="py-10 text-center space-y-4">
          <h2 className="font-display text-2xl font-bold text-[#181715]">
            Your first page is still blank
          </h2>
          <p className="text-sm text-[#57544D] max-w-md mx-auto leading-relaxed">
            Save formatted entries, photographs, reference links, and quiet milestones in one
            private place you can revisit years from now.
          </p>
          <button
            type="button"
            onClick={openCreateEditor}
            className="min-h-[44px] px-5 rounded-xl bg-[#ECE7F8] hover:bg-[#DFD7F4] border border-[#181715]/10 text-[#4B3E7F] text-sm font-semibold transition-colors"
          >
            Write your first memo
          </button>
        </section>
      ) : filteredMemos.length === 0 ? (
        <div className="py-10 text-center text-sm text-[#66625A] border-t border-b border-[#181715]/10">
          No memos match your current search or filter.
        </div>
      ) : (
        <div className="space-y-10">
          {groupedTimeline.map(([monthLabel, items]) => (
            <section key={monthLabel} className="space-y-4">
              <h2 className="font-mono text-xs uppercase tracking-[0.12em] text-[#66625A] pb-2 border-b border-[#181715]/12">
                {monthLabel}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {items.map((memo) => (
                  <article
                    key={memo.id}
                    className="bg-[#FBF8F1] rounded-[24px] border border-[#181715]/10 p-5 sm:p-6 flex flex-col justify-between gap-4 hover:border-[#181715]/22 transition-colors"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="font-display text-lg font-bold tracking-[-0.015em] text-[#181715] leading-snug">
                            {memo.title || 'Untitled entry'}
                          </h3>
                          <p className="text-xs text-[#66625A] tabular-nums mt-0.5 font-mono">
                            {memo.memoDate}
                            {memo.tags.length > 0 ? ` · ${memo.tags.join(' · ')}` : ''}
                          </p>
                        </div>
                        <div className="flex items-center shrink-0">
                          <button
                            type="button"
                            onClick={() => onToggleFavorite(memo.id)}
                            aria-label={`${memo.isFavorite ? 'Remove favorite' : 'Mark favorite'}: ${memo.title || 'Untitled entry'}`}
                            className={`min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center transition-colors ${
                              memo.isFavorite
                                ? 'text-[#963626] bg-[#FBF2F0]'
                                : 'text-[#78746B] hover:text-[#181715] hover:bg-[#EFECE4]'
                            }`}
                          >
                            <Heart
                              className="w-4 h-4"
                              fill={memo.isFavorite ? 'currentColor' : 'none'}
                              aria-hidden="true"
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditEditor(memo)}
                            aria-label={`Edit memo '${memo.title || 'Untitled entry'}'`}
                            className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#78746B] hover:text-[#181715] hover:bg-[#EFECE4]"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(memo)}
                            aria-label={`Delete memo '${memo.title || 'Untitled entry'}'`}
                            className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#78746B] hover:text-[#963626] hover:bg-[#FBF2F0]"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      {memo.images.length > 0 && (
                        <div
                          className={`grid gap-2 ${
                            memo.images.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
                          }`}
                        >
                          {memo.images.map((img) => (
                            <div
                              key={img.id}
                              className="rounded-2xl overflow-hidden bg-[#F6F2EA] aspect-[4/3] border border-[#181715]/8"
                            >
                              {img.signedUrl ? (
                                <SafeImage
                                  src={img.signedUrl}
                                  alt={img.altText || memo.title || 'Memo attachment'}
                                  className="w-full h-full object-cover"
                                  fallbackLabel="Private image"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-xs text-[#66625A]">
                                  Image attachment
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="space-y-1.5">{renderFormattedText(memo.body)}</div>

                      {memo.externalUrls.length > 0 && (
                        <div className="pt-2 border-t border-[#181715]/10 space-y-1.5">
                          {memo.externalUrls.map((url) =>
                            isValidExternalUrl(url) ? (
                              <a
                                key={url}
                                href={url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-1.5 text-xs font-medium text-[#284D74] hover:underline truncate"
                              >
                                <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                <span className="truncate">{url.replace(/^https?:\/\//, '')}</span>
                              </a>
                            ) : null
                          )}
                        </div>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Rich Memo Editor Modal */}
      <AnimatePresence>
        {editorOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#181715]/40 backdrop-blur-[2px] p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            onClick={() => setEditorOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.98 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto bg-[#FBF8F1] rounded-t-3xl sm:rounded-3xl border border-[#181715]/14 p-6 space-y-5"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-xl font-bold text-[#181715]">
                  {editingMemo ? 'Edit memo' : 'New memo'}
                </h2>
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  aria-label="Close memo editor"
                  className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#57544D] hover:bg-[#EFECE4]"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2 space-y-1">
                    <label
                      htmlFor="memo-editor-title"
                      className="text-xs font-medium text-[#57544D]"
                    >
                      Title
                    </label>
                    <input
                      id="memo-editor-title"
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="What happened today?"
                      className="w-full min-h-[44px] px-4 rounded-xl border border-[#181715]/16 bg-white text-sm text-[#181715] focus:border-[#4B3E7F] focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="memo-editor-date"
                      className="text-xs font-medium text-[#57544D]"
                    >
                      Date
                    </label>
                    <input
                      id="memo-editor-date"
                      type="date"
                      value={memoDate}
                      onChange={(e) => setMemoDate(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-[#181715]/16 bg-white font-mono text-xs text-[#181715] focus:border-[#4B3E7F] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Formatting toolbar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="memo-editor-body"
                      className="text-xs font-medium text-[#57544D]"
                    >
                      Notes
                    </label>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => insertFormatting('**', '**')}
                        aria-label="Bold text"
                        className="min-h-[32px] min-w-[32px] rounded-lg hover:bg-[#EFECE4] flex items-center justify-center text-[#57544D]"
                      >
                        <Bold className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertFormatting('*', '*')}
                        aria-label="Italic text"
                        className="min-h-[32px] min-w-[32px] rounded-lg hover:bg-[#EFECE4] flex items-center justify-center text-[#57544D]"
                      >
                        <Italic className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertFormatting('\n- ')}
                        aria-label="Bullet list item"
                        className="min-h-[32px] min-w-[32px] rounded-lg hover:bg-[#EFECE4] flex items-center justify-center text-[#57544D]"
                      >
                        <List className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <textarea
                    ref={textareaRef}
                    id="memo-editor-body"
                    rows={6}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    placeholder="Write freely. Use **bold**, *italic*, - lists, or > quotes."
                    className="w-full p-4 rounded-2xl border border-[#181715]/16 bg-white text-sm text-[#181715] placeholder:text-[#7D796F] focus:border-[#4B3E7F] focus:outline-none resize-y leading-relaxed"
                  />
                </div>

                {/* Photo Attachment */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#57544D]">Photos</span>
                    <label className="min-h-[36px] px-3 rounded-xl bg-[#EFECE4] hover:bg-[#E4DFD4] text-xs font-medium text-[#181715] flex items-center gap-1.5 cursor-pointer">
                      <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Add photo</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        multiple
                        onChange={handleFileChange}
                        className="sr-only"
                      />
                    </label>
                  </div>
                  {(existingImages.length > 0 || pendingFiles.length > 0) && (
                    <div className="flex flex-wrap gap-2">
                      {existingImages.map((img) => (
                        <div
                          key={img.id}
                          className="relative w-16 h-16 rounded-xl overflow-hidden border border-[#181715]/12"
                        >
                          {img.signedUrl && (
                            <img
                              src={img.signedUrl}
                              alt={img.altText || 'Attached'}
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                      ))}
                      {pendingFiles.map((file, i) => (
                        <div
                          key={`${file.name}-${i}`}
                          className="px-2.5 py-1.5 rounded-lg bg-[#ECE7F8] text-xs text-[#4B3E7F] flex items-center gap-1.5"
                        >
                          <span className="max-w-[120px] truncate">{file.name}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setPendingFiles((prev) => prev.filter((_, idx) => idx !== i))
                            }
                            aria-label={`Remove ${file.name}`}
                          >
                            <X className="w-3 h-3" aria-hidden="true" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Tags */}
                <div className="space-y-2">
                  <span className="text-xs font-medium text-[#57544D]">Tags</span>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddTag();
                        }
                      }}
                      placeholder="Add tag (e.g. launch, lesson)"
                      className="flex-1 min-h-[40px] px-3 rounded-xl border border-[#181715]/16 bg-white text-sm focus:border-[#4B3E7F] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddTag}
                      className="min-h-[40px] px-3.5 rounded-xl border border-[#181715]/16 bg-[#FBF8F1] text-xs font-medium hover:bg-white"
                    >
                      Add
                    </button>
                  </div>
                  {tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {tags.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EFECE4] text-xs text-[#47453F]"
                        >
                          <span>{tag}</span>
                          <button
                            type="button"
                            onClick={() => setTags(tags.filter((t) => t !== tag))}
                            aria-label={`Remove tag ${tag}`}
                          >
                            <X className="w-3 h-3" aria-hidden="true" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* External Links */}
                <div className="space-y-2">
                  <span className="text-xs font-medium text-[#57544D]">External links</span>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      placeholder="https://..."
                      className="flex-1 min-h-[40px] px-3 rounded-xl border border-[#181715]/16 bg-white text-sm focus:border-[#4B3E7F] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddUrl}
                      className="min-h-[40px] px-3.5 rounded-xl border border-[#181715]/16 bg-[#FBF8F1] text-xs font-medium hover:bg-white flex items-center gap-1"
                    >
                      <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Attach</span>
                    </button>
                  </div>
                  {externalUrls.length > 0 && (
                    <ul className="space-y-1">
                      {externalUrls.map((url) => (
                        <li
                          key={url}
                          className="flex items-center justify-between gap-2 text-xs text-[#284D74]"
                        >
                          <span className="truncate">{url}</span>
                          <button
                            type="button"
                            onClick={() => setExternalUrls(externalUrls.filter((u) => u !== url))}
                            aria-label={`Remove link ${url}`}
                            className="text-[#78746B] hover:text-[#963626]"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <label className="flex items-center gap-2.5 min-h-[36px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFavorite}
                    onChange={(e) => setIsFavorite(e.target.checked)}
                    className="w-4 h-4 accent-[#963626] rounded"
                  />
                  <span className="text-sm text-[#47453F]">Save as favorite memory</span>
                </label>

                {editorError && (
                  <div
                    role="alert"
                    className="rounded-xl bg-[#FBF2F0] border border-[#E7C6BF] px-3.5 py-2.5 text-sm text-[#7A2E20]"
                  >
                    {editorError}
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditorOpen(false)}
                    className="min-h-[44px] px-4 rounded-xl border border-[#181715]/16 text-sm font-medium text-[#57544D] hover:bg-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="min-h-[44px] px-5 rounded-xl bg-[#181715] hover:bg-[#2F2D29] text-[#FBF8F1] text-sm font-medium disabled:opacity-60"
                  >
                    {saving ? 'Saving...' : editingMemo ? 'Save changes' : 'Save memo'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Dialog */}
      <AnimatePresence>
        {confirmDelete && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#181715]/40 backdrop-blur-[2px] p-4"
            role="dialog"
            aria-modal="true"
            onClick={() => setConfirmDelete(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              className="w-full max-w-sm bg-[#FBF8F1] rounded-3xl border border-[#181715]/14 p-6 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 className="font-display text-lg font-bold text-[#181715]">Delete this memo?</h2>
              <p className="text-sm text-[#57544D]">
                "{confirmDelete.title || 'Untitled entry'}" and its attached photos will be removed
                permanently.
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(null)}
                  className="min-h-[42px] px-4 rounded-xl border border-[#181715]/16 text-sm font-medium text-[#57544D]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const target = confirmDelete;
                    setConfirmDelete(null);
                    await onDeleteMemo(target);
                  }}
                  className="min-h-[42px] px-4 rounded-xl bg-[#963626] hover:bg-[#7D2B1D] text-white text-sm font-medium"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
