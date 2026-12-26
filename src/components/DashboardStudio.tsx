import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Eye,
  EyeOff,
  GripVertical,
  Maximize2,
  Minimize2,
  Palette,
  Pin,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  DashboardLayoutPreset,
  DashboardWidgetConfig,
  FounderProfileType,
  SpecializedSection,
  VisualExperienceMode,
} from '../types/founder';
import {
  DEFAULT_LAYOUT_PRESETS,
  FOUNDER_PROFILE_OPTIONS,
  SPECIALIZED_SECTION_LIBRARY,
  VISUAL_MODE_META,
  WIDGET_CATALOG,
  createDefaultWidgets,
} from '../constants/ecosystem';

interface DashboardStudioProps {
  visualMode: VisualExperienceMode;
  founderProfile: FounderProfileType;
  customProfileLabel: string;
  savedLayouts: DashboardLayoutPreset[];
  activeLayoutId: string;
  specializedSections: SpecializedSection[];
  onChangeVisualMode: (mode: VisualExperienceMode) => void;
  onChangeFounderProfile: (profile: FounderProfileType, customLabel?: string) => void;
  onSelectLayout: (layoutId: string) => void;
  onSaveLayouts: (layouts: DashboardLayoutPreset[], activeId: string) => void;
  onUpdateSpecializedSections: (sections: SpecializedSection[]) => void;
}

const ACCENT_SWATCHES = ['#E8835A', '#4B3E7F', '#2B5939', '#1E3A5F', '#7C3AED', '#B45309', '#181715'];

export const DashboardStudio: React.FC<DashboardStudioProps> = ({
  visualMode,
  founderProfile,
  customProfileLabel,
  savedLayouts,
  activeLayoutId,
  specializedSections,
  onChangeVisualMode,
  onChangeFounderProfile,
  onSelectLayout,
  onSaveLayouts,
  onUpdateSpecializedSections,
}) => {
  const layouts = savedLayouts.length > 0 ? savedLayouts : DEFAULT_LAYOUT_PRESETS;
  const activeLayout = layouts.find((l) => l.id === activeLayoutId) ?? layouts[0];

  const [newLayoutName, setNewLayoutName] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [customSectionTitle, setCustomSectionTitle] = useState('');
  const [customSectionDesc, setCustomSectionDesc] = useState('');
  const [customLabelDraft, setCustomLabelDraft] = useState(customProfileLabel);
  const [sectionCatFilter, setSectionCatFilter] = useState<string>('All');
  const [toast, setToast] = useState<string | null>(null);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2400);
  };

  const patchActiveLayout = (updater: (cur: DashboardLayoutPreset) => DashboardLayoutPreset) => {
    const next = layouts.map((l) => (l.id === activeLayout.id ? updater(l) : l));
    onSaveLayouts(next, activeLayout.id);
  };

  const moveWidget = (from: number, to: number) => {
    if (to < 0 || to >= activeLayout.widgets.length || from === to) return;
    patchActiveLayout((cur) => {
      const copy = [...cur.widgets];
      const [moved] = copy.splice(from, 1);
      copy.splice(to, 0, moved);
      return { ...cur, widgets: copy };
    });
  };

  const updateWidget = (id: DashboardWidgetConfig['id'], patch: Partial<DashboardWidgetConfig>) => {
    patchActiveLayout((cur) => ({
      ...cur,
      widgets: cur.widgets.map((w) => (w.id === id ? { ...w, ...patch } : w)),
    }));
  };

  const handleApplyProfile = (id: FounderProfileType) => {
    const meta = FOUNDER_PROFILE_OPTIONS.find((p) => p.id === id);
    onChangeFounderProfile(id, id === 'Custom Profile' ? customLabelDraft : undefined);
    if (meta) {
      onChangeVisualMode(meta.recommendedMode);
      patchActiveLayout((cur) => ({
        ...cur,
        widgets: createDefaultWidgets(meta.recommendedWidgets).map((w) => ({
          ...w,
          visible: true,
        })),
      }));
      flash(`Applied ${id} preset`);
    }
  };

  const handleCreateLayout = () => {
    const name = newLayoutName.trim();
    if (!name) return;
    const id = `layout-${Date.now()}`;
    const clone: DashboardLayoutPreset = {
      ...activeLayout,
      id,
      name,
      widgets: activeLayout.widgets.map((w) => ({ ...w })),
    };
    onSaveLayouts([...layouts, clone], id);
    setNewLayoutName('');
    flash(`Created "${name}" layout`);
  };

  const handleDeleteLayout = (id: string) => {
    if (layouts.length <= 1) return;
    const next = layouts.filter((l) => l.id !== id);
    onSaveLayouts(next, activeLayout.id === id ? next[0].id : activeLayout.id);
    flash('Layout removed');
  };

  const handleRestoreDefaults = () => {
    onSaveLayouts(DEFAULT_LAYOUT_PRESETS, DEFAULT_LAYOUT_PRESETS[0].id);
    flash('Default layouts restored');
  };

  const handleAddTemplateSection = (tpl: Omit<SpecializedSection, 'id' | 'entries'>) => {
    if (specializedSections.some((s) => s.title.toLowerCase() === tpl.title.toLowerCase())) {
      flash(`"${tpl.title}" is already added`);
      return;
    }
    const next: SpecializedSection[] = [
      ...specializedSections,
      { ...tpl, id: `sec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, entries: [] },
    ];
    onUpdateSpecializedSections(next);
    // Ensure specialized_sections widget is visible on active layout
    if (!activeLayout.widgets.some((w) => w.id === 'specialized_sections' && w.visible)) {
      updateWidget('specialized_sections', { visible: true });
    }
    flash(`Added "${tpl.title}" to your dashboard`);
  };

  const handleCreateCustomSection = () => {
    const title = customSectionTitle.trim();
    if (!title) return;
    const next: SpecializedSection[] = [
      ...specializedSections,
      {
        id: `sec-custom-${Date.now()}`,
        category: 'Custom',
        title,
        description: customSectionDesc.trim() || 'Your personal custom founder tracker.',
        entries: [],
      },
    ];
    onUpdateSpecializedSections(next);
    setCustomSectionTitle('');
    setCustomSectionDesc('');
    if (!activeLayout.widgets.some((w) => w.id === 'specialized_sections' && w.visible)) {
      updateWidget('specialized_sections', { visible: true });
    }
    flash(`Created "${title}" section`);
  };

  const categories = ['All', 'Productivity', 'AI', 'Cybersecurity', 'Creative', 'Business', 'Automation'];
  const filteredLibrary =
    sectionCatFilter === 'All'
      ? SPECIALIZED_SECTION_LIBRARY
      : SPECIALIZED_SECTION_LIBRARY.filter((item) => item.category === sectionCatFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#524F49] max-w-2xl">
          Switch between four distinct visual systems, apply a founder workspace preset, reorder every card, and build custom sections.
        </p>
        {toast && (
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#181715] text-white px-3.5 py-1.5 text-xs font-medium">
            <Check className="w-3.5 h-3.5" />
            {toast}
          </div>
        )}
      </div>

      {/* 1. FOUR DISTINCT VISUAL EXPERIENCE MODES */}
      <section className="fa-surface border p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Palette className="w-4 h-4 text-[#524F49]" />
          <h3 className="font-display text-lg font-bold">Visual Experience Mode</h3>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {(['glass', 'minimal', 'analytical', 'garden'] as VisualExperienceMode[]).map((mode) => {
            const meta = VISUAL_MODE_META[mode];
            const selected = visualMode === mode;
            return (
              <button
                key={mode}
                type="button"
                data-testid={`visual-mode-${mode}`}
                onClick={() => {
                  onChangeVisualMode(mode);
                  flash(`Switched to ${meta.label}`);
                }}
                className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                  selected
                    ? 'border-[#181715] ring-2 ring-[#181715]/15 bg-white'
                    : 'border-[#E2DBCF] bg-[#FBF8F1]/80 hover:border-[#CFC6B6]'
                }`}
              >
                <div className="flex items-center gap-1.5 mb-3">
                  {meta.swatch.map((hex) => (
                    <span
                      key={hex}
                      className="w-5 h-5 rounded-full border border-black/10"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  {selected && (
                    <span className="ml-auto inline-flex items-center gap-1 text-[11px] font-semibold text-[#181715]">
                      <Check className="w-3.5 h-3.5" /> Active
                    </span>
                  )}
                </div>
                <p className="font-display text-sm font-bold text-[#181715] leading-tight">
                  {meta.label}
                </p>
                <p className="text-xs text-[#524F49] mt-1 leading-relaxed">{meta.subtitle}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. 14 FOUNDER PROFILE PRESETS */}
      <section className="fa-surface border p-5 sm:p-6 space-y-4">
        <div>
          <h3 className="font-display text-lg font-bold">Founder Workspace Profile (14 Paths)</h3>
          <p className="text-xs text-[#524F49] mt-0.5">
            Selecting a profile updates your recommended visual mode and arranges relevant sections immediately.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {FOUNDER_PROFILE_OPTIONS.map((profile) => {
            const active = founderProfile === profile.id;
            return (
              <button
                key={profile.id}
                type="button"
                onClick={() => handleApplyProfile(profile.id)}
                className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                  active
                    ? 'border-[#181715] bg-[#181715] text-white'
                    : 'border-[#E2DBCF] bg-white hover:border-[#CFC6B6] text-[#181715]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm">{profile.id}</span>
                  <span className={`text-[10px] uppercase tracking-wider ${active ? 'text-white/75' : 'text-[#6D6961]'}`}>
                    {profile.recommendedMode}
                  </span>
                </div>
                <p className={`text-xs mt-1 ${active ? 'text-white/80' : 'text-[#524F49]'}`}>
                  {profile.tagline}
                </p>
              </button>
            );
          })}
        </div>
        {founderProfile === 'Custom Profile' && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <input
              type="text"
              value={customLabelDraft}
              onChange={(e) => setCustomLabelDraft(e.target.value)}
              placeholder="Name your custom founder path (e.g. Robotics Builder)"
              className="flex-1 min-w-[220px] px-3 py-2 text-sm rounded-xl border border-[#CFC6B6] bg-white"
            />
            <button
              type="button"
              onClick={() => {
                onChangeFounderProfile('Custom Profile', customLabelDraft.trim());
                flash('Custom profile name saved');
              }}
              className="px-4 py-2 rounded-xl bg-[#181715] text-white text-xs font-semibold cursor-pointer"
            >
              Save label
            </button>
          </div>
        )}
      </section>

      {/* 3. MULTIPLE SAVED LAYOUTS */}
      <section className="fa-surface border p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold">Saved Dashboard Layouts</h3>
            <p className="text-xs text-[#524F49] mt-0.5">
              Switch between Daily Workspace, Deep Work, Learning, Business, Creative Projects, or build your own.
            </p>
          </div>
          <button
            type="button"
            onClick={handleRestoreDefaults}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#524F49] hover:text-[#181715] px-3 py-1.5 rounded-lg border border-[#E2DBCF] bg-white cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Restore defaults
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {layouts.map((layout) => {
            const isActive = layout.id === activeLayout.id;
            return (
              <div
                key={layout.id}
                className={`p-3.5 rounded-xl border transition-all ${
                  isActive ? 'border-[#181715] bg-white ring-1 ring-[#181715]/10' : 'border-[#E2DBCF] bg-[#FBF8F1]/60'
                }`}
              >
                {renamingId === layout.id ? (
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={renameText}
                      onChange={(e) => setRenameText(e.target.value)}
                      className="flex-1 min-w-0 px-2 py-1 text-xs border border-[#CFC6B6] rounded-lg bg-white"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (renameText.trim()) {
                          onSaveLayouts(
                            layouts.map((l) => (l.id === layout.id ? { ...l, name: renameText.trim() } : l)),
                            activeLayout.id
                          );
                        }
                        setRenamingId(null);
                      }}
                      className="px-2 py-1 bg-[#181715] text-white rounded-lg text-xs cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectLayout(layout.id);
                        flash(`Active layout: ${layout.name}`);
                      }}
                      className="text-left flex-1 cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: layout.accentColor }}
                        />
                        <span className="font-semibold text-sm text-[#181715]">{layout.name}</span>
                      </div>
                      <p className="text-[11px] text-[#6D6961] mt-1">
                        {layout.widgets.filter((w) => w.visible).length} visible · {layout.chartStyle} chart
                      </p>
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setRenamingId(layout.id);
                          setRenameText(layout.name);
                        }}
                        title="Rename layout"
                        className="p-1 text-[#6D6961] hover:text-[#181715] text-[11px] cursor-pointer"
                      >
                        Edit
                      </button>
                      {layouts.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDeleteLayout(layout.id)}
                          title="Delete layout"
                          className="p-1 text-[#6D6961] hover:text-[#A63A32] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <input
            type="text"
            value={newLayoutName}
            onChange={(e) => setNewLayoutName(e.target.value)}
            placeholder="Save current setup as a new layout..."
            className="flex-1 min-w-[210px] px-3 py-2 text-sm rounded-xl border border-[#CFC6B6] bg-white"
          />
          <button
            type="button"
            onClick={handleCreateLayout}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#181715] text-white text-xs font-semibold cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" /> Save copy
          </button>
        </div>

        {/* Accent color, chart style, metric toggles */}
        <div className="grid sm:grid-cols-3 gap-4 pt-3 border-t border-[#E2DBCF]">
          <div>
            <p className="text-xs font-semibold text-[#524F49] mb-2">Accent Color</p>
            <div className="flex flex-wrap gap-2">
              {ACCENT_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Accent ${hex}`}
                  onClick={() => patchActiveLayout((c) => ({ ...c, accentColor: hex }))}
                  className={`w-7 h-7 rounded-full border-2 cursor-pointer transition-transform ${
                    activeLayout.accentColor === hex ? 'border-[#181715] scale-110' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#524F49] mb-2">Progress Chart Style</p>
            <div className="flex gap-1.5">
              {(['bars', 'line', 'area'] as const).map((style) => (
                <button
                  key={style}
                  type="button"
                  onClick={() => patchActiveLayout((c) => ({ ...c, chartStyle: style }))}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize border cursor-pointer ${
                    activeLayout.chartStyle === style
                      ? 'bg-[#181715] text-white border-[#181715]'
                      : 'bg-white text-[#524F49] border-[#E2DBCF]'
                  }`}
                >
                  {style}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#524F49] mb-2">Visible Metrics</p>
            <div className="flex flex-wrap gap-1.5">
              {[
                { key: 'showStreakMetric', label: 'Streak' },
                { key: 'showCompletionMetric', label: 'Completion' },
                { key: 'showAchievementsMetric', label: 'Wins' },
              ].map((m) => {
                const checked = activeLayout[m.key as 'showStreakMetric' | 'showCompletionMetric' | 'showAchievementsMetric'];
                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => patchActiveLayout((c) => ({ ...c, [m.key]: !checked }))}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                      checked
                        ? 'bg-[#E4F0E6] text-[#275435] border-[#92BD9B]'
                        : 'bg-white text-[#6D6961] border-[#E2DBCF]'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 4. REORDERABLE & CONFIGURABLE WIDGET LIST */}
      <section className="fa-surface border p-5 sm:p-6 space-y-3">
        <div>
          <h3 className="font-display text-lg font-bold">Arrange, Pin &amp; Resize Sections</h3>
          <p className="text-xs text-[#524F49] mt-0.5">
            Drag rows or use the Up / Down arrows to rearrange your Home dashboard order.
          </p>
        </div>
        <div className="space-y-2">
          {activeLayout.widgets.map((widget, idx) => {
            const meta = WIDGET_CATALOG.find((c) => c.id === widget.id);
            if (!meta) return null;
            return (
              <div
                key={widget.id}
                draggable
                onDragStart={() => setDragIndex(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragIndex !== null) moveWidget(dragIndex, idx);
                  setDragIndex(null);
                }}
                className={`flex flex-wrap items-center gap-2 p-3 rounded-xl border transition-colors ${
                  widget.visible ? 'bg-white border-[#E2DBCF]' : 'bg-[#F6F2EA]/70 border-dashed border-[#CFC6B6] opacity-75'
                }`}
              >
                <GripVertical className="w-4 h-4 text-[#8B857B] shrink-0 cursor-grab" />
                <div className="flex-1 min-w-[160px]">
                  <p className="text-sm font-semibold text-[#181715]">
                    {meta.label}
                    {widget.pinned && (
                      <span className="ml-2 text-[10px] font-semibold uppercase tracking-wide text-[#96411C]">
                        Pinned
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-[#6D6961]">{meta.description}</p>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Move ${meta.label} up`}
                    disabled={idx === 0}
                    onClick={() => moveWidget(idx, idx - 1)}
                    className="p-1.5 rounded-lg border border-[#E2DBCF] bg-white disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${meta.label} down`}
                    disabled={idx === activeLayout.widgets.length - 1}
                    onClick={() => moveWidget(idx, idx + 1)}
                    className="p-1.5 rounded-lg border border-[#E2DBCF] bg-white disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Toggle size for ${meta.label}`}
                    onClick={() =>
                      updateWidget(widget.id, { size: widget.size === 'wide' ? 'normal' : 'wide' })
                    }
                    title={widget.size === 'wide' ? 'Full width' : 'Standard width'}
                    className="p-1.5 rounded-lg border border-[#E2DBCF] bg-white cursor-pointer"
                  >
                    {widget.size === 'wide' ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    aria-label={`Pin ${meta.label}`}
                    onClick={() => updateWidget(widget.id, { pinned: !widget.pinned })}
                    className={`p-1.5 rounded-lg border cursor-pointer ${
                      widget.pinned ? 'bg-[#FBE8DA] border-[#E89B6E] text-[#96411C]' : 'bg-white border-[#E2DBCF] text-[#6D6961]'
                    }`}
                  >
                    <Pin className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Toggle visibility for ${meta.label}`}
                    onClick={() => updateWidget(widget.id, { visible: !widget.visible })}
                    className={`p-1.5 rounded-lg border cursor-pointer ${
                      widget.visible ? 'bg-[#181715] border-[#181715] text-white' : 'bg-white border-[#E2DBCF] text-[#6D6961]'
                    }`}
                  >
                    {widget.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. SPECIALIZED PERSONAL SECTIONS LIBRARY + CUSTOM BUILDER */}
      <section className="fa-surface border p-5 sm:p-6 space-y-4">
        <div>
          <h3 className="font-display text-lg font-bold">Specialized Section Library &amp; Custom Builder</h3>
          <p className="text-xs text-[#524F49] mt-0.5">
            Add focused trackers for AI, cybersecurity, video creation, business, automation — or invent your own.
          </p>
        </div>

        {/* Active user sections */}
        {specializedSections.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#6D6961]">
              On Your Dashboard ({specializedSections.length})
            </p>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {specializedSections.map((sec) => (
                <div key={sec.id} className="p-3 rounded-xl border border-[#E2DBCF] bg-[#FBF8F1] flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-[#4B3E7F]">
                      {sec.category}
                    </span>
                    <p className="text-sm font-semibold text-[#181715]">{sec.title}</p>
                    <p className="text-xs text-[#6D6961]">{sec.entries.length} entries saved</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUpdateSpecializedSections(specializedSections.filter((s) => s.id !== sec.id))}
                    className="p-1.5 text-[#6D6961] hover:text-[#A63A32] cursor-pointer"
                    aria-label={`Remove ${sec.title}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Create custom section */}
        <div className="p-4 rounded-xl bg-[#FBF8F1] border border-[#E2DBCF] space-y-2.5">
          <p className="text-xs font-semibold text-[#181715]">Create a Completely Custom Section</p>
          <div className="grid sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={customSectionTitle}
              onChange={(e) => setCustomSectionTitle(e.target.value)}
              placeholder="Section name (e.g. Investor Outreach)"
              className="px-3 py-2 text-sm rounded-lg border border-[#CFC6B6] bg-white"
            />
            <input
              type="text"
              value={customSectionDesc}
              onChange={(e) => setCustomSectionDesc(e.target.value)}
              placeholder="Short description..."
              className="px-3 py-2 text-sm rounded-lg border border-[#CFC6B6] bg-white"
            />
          </div>
          <button
            type="button"
            onClick={handleCreateCustomSection}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#181715] text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add custom section
          </button>
        </div>

        {/* Category filter + templates */}
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSectionCatFilter(cat)}
              className={`px-3 py-1 rounded-full text-xs font-medium border cursor-pointer ${
                sectionCatFilter === cat
                  ? 'bg-[#181715] text-white border-[#181715]'
                  : 'bg-white text-[#524F49] border-[#E2DBCF]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {filteredLibrary.map((tpl) => {
            const added = specializedSections.some((s) => s.title.toLowerCase() === tpl.title.toLowerCase());
            return (
              <div key={tpl.title} className="p-3.5 rounded-xl border border-[#E2DBCF] bg-white flex flex-col justify-between gap-2">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-[#6D6961]">
                    {tpl.category}
                  </span>
                  <p className="text-sm font-semibold text-[#181715] mt-0.5">{tpl.title}</p>
                  <p className="text-xs text-[#524F49] mt-0.5">{tpl.description}</p>
                </div>
                <button
                  type="button"
                  disabled={added}
                  onClick={() => handleAddTemplateSection(tpl)}
                  className={`self-start inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                    added
                      ? 'bg-[#E4F0E6] text-[#275435] cursor-default'
                      : 'bg-[#F6F2EA] text-[#181715] hover:bg-[#EAE3D5]'
                  }`}
                >
                  {added ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                  {added ? 'Added' : 'Add'}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
