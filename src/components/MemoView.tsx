import { useMemo, useRef, useState } from 'react';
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
        <li key={i} className="ml-4 list-disc text-sm text-[#3F3E3A] leading-relaxed">
          {renderInlineFormatting(trimmed.slice(2))}
        </li>
      );
    }
    if (trimmed.startsWith('> ')) {
      return (
        <p
          key={i}
          className="pl-3.5 py-1 italic text-sm text-[#575652] bg-[#FAF8F4] rounded-lg"
        >
          {renderInlineFormatting(trimmed.slice(2))}
        </p>
      );
    }
    if (!trimmed) return <div key={i} className="h-2" />;
    return (
      <p key={i} className="text-sm text-[#3F3E3A] leading-relaxed">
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
        <strong key={idx} className="font-semibold text-[#1A1A1A]">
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
    <div className="space-y-6 animate-fade-slide">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#1A1A1A]">
            Memo
          </h1>
          <p className="text-sm text-[#575652]">
            Your private chronological archive of thoughts, photos, links, and lessons.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={onOpenAddAchievement}
            className="min-h-[42px] px-3.5 rounded-xl bg-white border border-[#DFDBD2] hover:bg-[#FAF8F4] text-sm font-medium text-[#1A1A1A] flex items-center gap-1.5 whitespace-nowrap"
          >
            <Award className="w-4 h-4 text-[#6E5329]" aria-hidden="true" />
            <span>Log win</span>
          </button>
          <button
            type="button"
            onClick={openCreateEditor}
            className="min-h-[42px] px-4 rounded-xl bg-[#1A1A1A] hover:bg-[#30302E] text-white text-sm font-medium flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>New memo</span>
          </button>
        </div>
      </header>

      {/* Search & Filter Toolbar */}
      {memos.length > 0 && (
        <section className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[#8C8A82] absolute left-3.5 top-1/2 -translate-y-1/2"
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
              className="w-full min-h-[42px] pl-10 pr-4 rounded-xl border border-[#DFDBD2] bg-white text-sm text-[#1A1A1A] placeholder:text-[#8C8A82] focus:border-[#4F4186] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
            <button
              type="button"
              aria-pressed={favoritesOnly}
              onClick={() => setFavoritesOnly((prev) => !prev)}
              className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                favoritesOnly
                  ? 'bg-[#F8EAE6] border-[#DFB9B0] text-[#7A2E20]'
                  : 'bg-white border-[#DFDBD2] text-[#575652] hover:text-[#1A1A1A]'
              }`}
            >
              <Heart className="w-3.5 h-3.5" fill={favoritesOnly ? 'currentColor' : 'none'} aria-hidden="true" />
              <span>Favorites</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTag('all')}
              className={`min-h-[40px] px-3 rounded-xl border text-xs font-medium whitespace-nowrap shrink-0 ${
                activeTag === 'all'
                  ? 'bg-[#1A1A1A] border-[#1A1A1A] text-white'
                  : 'bg-white border-[#DFDBD2] text-[#575652] hover:text-[#1A1A1A]'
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
                    ? 'bg-[#ECE8F8] border-[#B9AEDB] text-[#4F4186]'
                    : 'bg-white border-[#DFDBD2] text-[#575652] hover:text-[#1A1A1A]'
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
        <section className="bg-white rounded-3xl border border-[#E6E2D9] p-6 sm:p-10 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-6 rounded-2xl overflow-hidden bg-[#FAF8F4]">
            <SafeImage
              src={APP_ASSETS.memoDesk}
              alt="Open linen notebook and pen resting on a warm sand table"
              className="w-full h-auto object-cover aspect-[4/3]"
              fallbackLabel="Memo journal"
            />
          </div>
          <div className="md:col-span-6 space-y-4">
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#1A1A1A]">
              Remember your journey as it unfolds
            </h2>
            <p className="text-sm text-[#575652] leading-relaxed">
              Save formatted entries, photographs, reference links, and quiet milestones in one
              private place you can revisit years from now.
            </p>
            <button
              type="button"
              onClick={openCreateEditor}
              className="min-h-[46px] px-5 rounded-xl bg-[#ECE8F8] hover:bg-[#DFD7F4] text-[#4F4186] text-sm font-medium transition-colors"
            >
              Write your first memo
            </button>
          </div>
        </section>
      ) : filteredMemos.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#E6E2D9] p-8 text-center text-sm text-[#6E6D68]">
          No memos match your current search or filter.
        </div>
      ) : (
        <div className="space-y-8">
          {groupedTimeline.map(([monthLabel, items]) => (
            <section key={monthLabel} className="space-y-4">
              <h2 className="font-display text-base font-semibold text-[#575652]">
                {monthLabel}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {items.map((memo) => (
                  <article
                    key={memo.id}
                    className="bg-white rounded-3xl border border-[#E6E2D9] p-5 sm:p-6 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="font-display text-lg font-semibold text-[#1A1A1A] leading-snug">
                            {memo.title || 'Untitled entry'}
                          </h3>
                          <p className="text-xs text-[#6E6D68] tabular-nums mt-0.5">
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
                                ? 'text-[#9C3B28] bg-[#FBF2F0]'
                                : 'text-[#8C8A82] hover:text-[#1A1A1A] hover:bg-[#F4F1EA]'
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
                            className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#8C8A82] hover:text-[#1A1A1A] hover:bg-[#F4F1EA]"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(memo)}
                            aria-label={`Delete memo '${memo.title || 'Untitled entry'}'`}
                            className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#8C8A82] hover:text-[#7A2E20] hover:bg-[#FBF2F0]"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      {/* Photo gallery */}
                      {memo.images.length > 0 && (
                        <div
                          className={`grid gap-2 ${
                            memo.images.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
                          }`}
                        >
                          {memo.images.map((img) => (
                            <div
                              key={img.id}
                              className="rounded-2xl overflow-hidden bg-[#FAF8F4] aspect-[4/3]"
                            >
                              {img.signedUrl ? (
                                <SafeImage
                                  src={img.signedUrl}
                                  alt={img.altText || memo.title || 'Memo attachment'}
                                  className="w-full h-full object-cover"
                                  fallbackLabel="Private image"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-xs text-[#6E6D68]">
                                  Image attachment
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="space-y-1.5">{renderFormattedText(memo.body)}</div>

                      {memo.externalUrls.length > 0 && (
                        <div className="pt-2 border-t border-[#EFECE4] space-y-1.5">
                          {memo.externalUrls.map((url) =>
                            isValidExternalUrl(url) ? (
                              <a
                                key={url}
                                href={url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-1.5 text-xs font-medium text-[#2C5178] hover:underline truncate"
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
      {editorOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1A1A1A]/35 backdrop-blur-[2px] p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setEditorOpen(false)}
        >
          <div
            className="w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-3xl border border-[#E6E2D9] p-6 space-y-5 animate-fade-slide"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-xl font-semibold text-[#1A1A1A]">
                {editingMemo ? 'Edit memo' : 'New memo'}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="Close memo editor"
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#575652] hover:bg-[#F4F1EA]"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1">
                  <label htmlFor="memo-editor-title" className="text-xs font-medium text-[#575652]">
                    Title
                  </label>
                  <input
                    id="memo-editor-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="What happened today?"
                    className="w-full min-h-[44px] px-4 rounded-xl border border-[#DDD8CE] bg-[#FAF8F4] text-sm text-[#1A1A1A] focus:bg-white focus:border-[#4F4186] focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="memo-editor-date" className="text-xs font-medium text-[#575652]">
                    Date
                  </label>
                  <input
                    id="memo-editor-date"
                    type="date"
                    value={memoDate}
                    onChange={(e) => setMemoDate(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#DDD8CE] bg-[#FAF8F4] font-mono text-xs text-[#1A1A1A] focus:bg-white focus:border-[#4F4186] focus:outline-none"
                  />
                </div>
              </div>

              {/* Formatting toolbar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="memo-editor-body" className="text-xs font-medium text-[#575652]">
                    Notes
                  </label>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => insertFormatting('**', '**')}
                      aria-label="Bold text"
                      className="min-h-[32px] min-w-[32px] rounded-lg hover:bg-[#F4F1EA] flex items-center justify-center text-[#575652]"
                    >
                      <Bold className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => insertFormatting('*', '*')}
                      aria-label="Italic text"
                      className="min-h-[32px] min-w-[32px] rounded-lg hover:bg-[#F4F1EA] flex items-center justify-center text-[#575652]"
                    >
                      <Italic className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => insertFormatting('\n- ')}
                      aria-label="Bullet list item"
                      className="min-h-[32px] min-w-[32px] rounded-lg hover:bg-[#F4F1EA] flex items-center justify-center text-[#575652]"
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
                  className="w-full p-4 rounded-2xl border border-[#DDD8CE] bg-[#FAF8F4] text-sm text-[#1A1A1A] placeholder:text-[#8C8A82] focus:bg-white focus:border-[#4F4186] focus:outline-none resize-y leading-relaxed"
                />
              </div>

              {/* Photo Attachment */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#575652]">Photos</span>
                  <label className="min-h-[36px] px-3 rounded-xl bg-[#F4F1EA] hover:bg-[#E9E4D9] text-xs font-medium text-[#1A1A1A] flex items-center gap-1.5 cursor-pointer">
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
                      <div key={img.id} className="relative w-16 h-16 rounded-xl overflow-hidden border border-[#E6E2D9]">
                        {img.signedUrl && (
                          <img src={img.signedUrl} alt={img.altText || 'Attached'} className="w-full h-full object-cover" />
                        )}
                      </div>
                    ))}
                    {pendingFiles.map((file, i) => (
                      <div
                        key={`${file.name}-${i}`}
                        className="px-2.5 py-1.5 rounded-lg bg-[#ECE8F8] text-xs text-[#4F4186] flex items-center gap-1.5"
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
                <span className="text-xs font-medium text-[#575652]">Tags</span>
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
                    className="flex-1 min-h-[40px] px-3 rounded-xl border border-[#DDD8CE] bg-[#FAF8F4] text-sm focus:bg-white focus:border-[#4F4186] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddTag}
                    className="min-h-[40px] px-3.5 rounded-xl border border-[#DDD8CE] text-xs font-medium hover:bg-[#FAF8F4]"
                  >
                    Add
                  </button>
                </div>
                {tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F4F1EA] text-xs text-[#4B4B48]"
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
                <span className="text-xs font-medium text-[#575652]">External links</span>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="https://..."
                    className="flex-1 min-h-[40px] px-3 rounded-xl border border-[#DDD8CE] bg-[#FAF8F4] text-sm focus:bg-white focus:border-[#4F4186] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddUrl}
                    className="min-h-[40px] px-3.5 rounded-xl border border-[#DDD8CE] text-xs font-medium hover:bg-[#FAF8F4] flex items-center gap-1"
                  >
                    <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Attach</span>
                  </button>
                </div>
                {externalUrls.length > 0 && (
                  <ul className="space-y-1">
                    {externalUrls.map((url) => (
                      <li key={url} className="flex items-center justify-between gap-2 text-xs text-[#2C5178]">
                        <span className="truncate">{url}</span>
                        <button
                          type="button"
                          onClick={() => setExternalUrls(externalUrls.filter((u) => u !== url))}
                          aria-label={`Remove link ${url}`}
                          className="text-[#8C8A82] hover:text-[#7A2E20]"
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
                  className="w-4 h-4 accent-[#9C3B28] rounded"
                />
                <span className="text-sm text-[#4B4B48]">Save as favorite memory</span>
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
                  className="min-h-[44px] px-4 rounded-xl border border-[#DDD8CE] text-sm font-medium text-[#575652] hover:bg-[#FAF8F4]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[44px] px-5 rounded-xl bg-[#1A1A1A] hover:bg-[#30302E] text-white text-sm font-medium disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingMemo ? 'Save changes' : 'Save memo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A1A1A]/35 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setConfirmDelete(null)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-3xl border border-[#E6E2D9] p-6 space-y-4 animate-fade-slide"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-display text-lg font-semibold text-[#1A1A1A]">Delete this memo?</h2>
            <p className="text-sm text-[#575652]">
              "{confirmDelete.title || 'Untitled entry'}" and its attached photos will be removed
              permanently.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="min-h-[42px] px-4 rounded-xl border border-[#DDD8CE] text-sm font-medium text-[#575652]"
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
                className="min-h-[42px] px-4 rounded-xl bg-[#9C3B28] hover:bg-[#822F1F] text-white text-sm font-medium"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
