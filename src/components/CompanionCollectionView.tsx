import { useMemo, useState } from 'react';
import { Check, Lock, Pause, Pencil, Play } from 'lucide-react';
import { APP_ASSETS } from '../constants/founder';
import {
  AchievementRecord,
  ActivityRecord,
  CompanionAccessoryId,
  CompanionEnvironmentId,
  CompanionProfile,
  CompanionSpecies,
  MemoRecord,
  UserGoal,
} from '../types/founder';
import {
  COMPANION_ACCESSORIES,
  COMPANION_ANIMATIONS,
  COMPANION_ENVIRONMENTS,
  COMPANION_SPECIES,
  computeCompanionStatus,
  getSpeciesMeta,
} from '../utils/petLogic';
import { CompanionArtwork } from './CompanionArtwork';
import { SafeImage } from './SafeImage';

interface CompanionCollectionViewProps {
  profile: CompanionProfile;
  activities: ActivityRecord[];
  goals: UserGoal[];
  memos: MemoRecord[];
  achievements: AchievementRecord[];
  onUpdateProfile: (next: CompanionProfile) => void;
  onFeed?: () => void;
}

export function CompanionCollectionView({
  profile,
  activities,
  goals,
  memos,
  achievements,
  onUpdateProfile,
  onFeed,
}: CompanionCollectionViewProps) {
  const status = useMemo(
    () => computeCompanionStatus({ activities, goals, memos, achievements, profile }),
    [activities, goals, memos, achievements, profile]
  );

  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(status.name);
  const [pendingSpecies, setPendingSpecies] = useState<CompanionSpecies | null>(null);
  const [pauseNoteDraft, setPauseNoteDraft] = useState(profile.pauseNote ?? '');

  const currentSpecies = getSpeciesMeta(profile.species);
  const currentEnv =
    COMPANION_ENVIRONMENTS.find((e) => e.id === profile.activeEnvironment) ??
    COMPANION_ENVIRONMENTS[0];

  const envBackdrop =
    profile.activeEnvironment === 'night_studio'
      ? APP_ASSETS.nightStudio
      : profile.activeEnvironment === 'sunlit_garden'
        ? APP_ASSETS.studioHero
        : null;

  function saveName() {
    const clean = nameDraft.trim().slice(0, 20) || 'Mochi';
    onUpdateProfile({ ...profile, name: clean });
    setNameDraft(clean);
    setEditingName(false);
  }

  function confirmSpeciesSwitch() {
    if (!pendingSpecies) return;
    onUpdateProfile({ ...profile, species: pendingSpecies });
    setPendingSpecies(null);
  }

  function toggleAccessory(id: CompanionAccessoryId) {
    if (!status.unlockedAccessories.includes(id)) return;
    onUpdateProfile({
      ...profile,
      equippedAccessory: profile.equippedAccessory === id ? null : id,
    });
  }

  function selectEnvironment(id: CompanionEnvironmentId) {
    if (!status.unlockedEnvironments.includes(id)) return;
    onUpdateProfile({ ...profile, activeEnvironment: id });
  }

  return (
    <div className="space-y-8">
      {/* Hero Companion Stage */}
      <section
        className={`relative rounded-[28px] overflow-hidden border border-[#E2DBCF] ${currentEnv.bgClass}`}
      >
        {envBackdrop && (
          <div className="absolute inset-0 opacity-22 pointer-events-none">
            <SafeImage
              src={envBackdrop}
              alt=""
              className="w-full h-full object-cover"
              fallbackLabel=""
            />
          </div>
        )}

        <div className="relative p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-5 flex flex-col items-center justify-center py-4">
            <CompanionArtwork
              species={profile.species}
              state={status.state}
              accessory={profile.equippedAccessory}
              size={148}
            />
          </div>

          <div className="md:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                {editingName ? (
                  <div className="flex items-center gap-2">
                    <label htmlFor="companion-name-field" className="sr-only">
                      Companion name
                    </label>
                    <input
                      id="companion-name-field"
                      type="text"
                      maxLength={20}
                      value={nameDraft}
                      onChange={(e) => setNameDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') saveName();
                        if (e.key === 'Escape') setEditingName(false);
                      }}
                      autoFocus
                      className="min-h-[40px] px-3 rounded-xl border border-[#CFC6B6] bg-white font-display text-xl font-semibold text-[#181715]"
                    />
                    <button
                      type="button"
                      onClick={saveName}
                      className="min-h-[40px] px-4 rounded-xl bg-[#181715] text-white text-sm font-medium"
                    >
                      Save
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-3xl font-bold text-[#181715]">
                      {status.name}
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        setNameDraft(status.name);
                        setEditingName(true);
                      }}
                      aria-label="Rename companion"
                      className="min-h-[36px] min-w-[36px] rounded-xl bg-white/80 hover:bg-white flex items-center justify-center text-[#524F49]"
                    >
                      <Pencil className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                )}
                <p className="text-sm text-[#524F49]">
                  {currentSpecies.label} · Level {status.level} ({status.stageLabel}) ·{' '}
                  {status.statusLabel}
                </p>
              </div>
              <p className="font-mono text-sm font-medium text-[#181715] tabular-nums">
                {status.totalXp} XP total
              </p>
            </div>

            <p className="text-sm text-[#3F3E3A] leading-relaxed">{status.message}</p>

            {/* XP + Happiness + Energy meters */}
            <div className="space-y-3 pt-1">
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-[#524F49] tabular-nums">
                  <span>Next level progress</span>
                  <span>
                    {status.xpIntoLevel} / {status.xpForNextLevel} XP
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-white/80 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#4B3E7F] transition-all duration-500"
                    style={{ width: `${status.levelProgressPct}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs tabular-nums">
                <div className="rounded-2xl bg-white/85 px-3.5 py-2.5">
                  <span className="text-[#6D6961] block">Happiness</span>
                  <span className="font-mono text-base font-semibold text-[#181715]">
                    {status.happiness}%
                  </span>
                </div>
                <div className="rounded-2xl bg-white/85 px-3.5 py-2.5">
                  <span className="text-[#6D6961] block">Energy</span>
                  <span className="font-mono text-base font-semibold text-[#181715]">
                    {status.energy}%
                  </span>
                </div>
                <div className="rounded-2xl bg-white/85 px-3.5 py-2.5">
                  <span className="text-[#6D6961] block">Food pantry</span>
                  <span className="font-mono text-base font-semibold text-[#96411C]">
                    {status.foodInventory} snacks
                  </span>
                </div>
                <div className="rounded-2xl bg-white/85 px-3.5 py-2.5">
                  <span className="text-[#6D6961] block">Meals fed</span>
                  <span className="font-mono text-base font-semibold text-[#275435]">
                    {status.totalMealsFed}
                  </span>
                </div>
              </div>

              {onFeed && (
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    disabled={status.foodInventory <= 0}
                    onClick={onFeed}
                    className="min-h-[42px] px-5 rounded-xl bg-[#E8835A] hover:bg-[#D47047] disabled:opacity-45 text-white text-sm font-semibold cursor-pointer disabled:cursor-not-allowed transition-colors"
                  >
                    {status.foodInventory > 0
                      ? `Feed ${status.name} a snack (+XP)`
                      : 'Complete tasks to earn snacks'}
                  </button>
                  <p className="text-xs text-[#524F49]">
                    Earned free from real activities, goals, focus blocks, and memos.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Choose Species */}
      <section className="space-y-4">
        <div className="space-y-1">
          <h3 className="font-display text-xl font-semibold text-[#181715]">Choose your companion</h3>
          <p className="text-sm text-[#524F49]">
            Switching species keeps all your XP, level, achievements, and unlocked items intact.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {COMPANION_SPECIES.map((sp) => {
            const active = profile.species === sp.id;
            return (
              <button
                key={sp.id}
                type="button"
                onClick={() => {
                  if (!active) setPendingSpecies(sp.id);
                }}
                aria-pressed={active}
                className={`p-4 rounded-2xl border text-left transition-all flex flex-col items-center gap-2 ${
                  active
                    ? 'bg-white border-[#181715] shadow-[0_2px_10px_rgba(24,23,21,0.08)]'
                    : 'bg-[#FBF8F1] border-[#E2DBCF] hover:bg-white hover:border-[#CFC6B6]'
                }`}
              >
                <CompanionArtwork species={sp.id} state={active ? 'HAPPY' : 'IDLE'} size={76} />
                <div className="text-center space-y-0.5">
                  <p className="font-display text-sm font-semibold text-[#181715] flex items-center justify-center gap-1">
                    {sp.label}
                    {active && <Check className="w-3.5 h-3.5 text-[#275435]" aria-hidden="true" />}
                  </p>
                  <p className="text-[11px] text-[#6D6961] leading-snug">{sp.tagline}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Accessories & Environments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-2 border-t border-[#E2DBCF]">
        <section className="space-y-4">
          <div className="space-y-1">
            <h3 className="font-display text-xl font-semibold text-[#181715]">Unlocked accessories</h3>
            <p className="text-sm text-[#524F49]">
              Earned naturally from completing activities, memos, and goals.
            </p>
          </div>
          <div className="divide-y divide-[#E2DBCF] border-t border-b border-[#E2DBCF]">
            {COMPANION_ACCESSORIES.map((acc) => {
              const unlocked = status.unlockedAccessories.includes(acc.id);
              const equipped = profile.equippedAccessory === acc.id;
              return (
                <div key={acc.id} className="py-3.5 flex items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium text-[#181715] flex items-center gap-1.5">
                      {!unlocked && <Lock className="w-3.5 h-3.5 text-[#8C867C]" aria-hidden="true" />}
                      <span>{acc.label}</span>
                    </p>
                    <p className="text-xs text-[#6D6961]">{acc.unlockRequirement}</p>
                  </div>
                  <button
                    type="button"
                    disabled={!unlocked}
                    onClick={() => toggleAccessory(acc.id)}
                    className={`min-h-[36px] px-3.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                      !unlocked
                        ? 'bg-[#EFEAE0] text-[#8C867C] cursor-not-allowed'
                        : equipped
                          ? 'bg-[#181715] text-white'
                          : 'bg-white border border-[#CFC6B6] text-[#181715] hover:bg-[#F3EEE3]'
                    }`}
                  >
                    {!unlocked ? 'Locked' : equipped ? 'Wearing' : 'Wear'}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <section className="space-y-4">
          <div className="space-y-1">
            <h3 className="font-display text-xl font-semibold text-[#181715]">Environments</h3>
            <p className="text-sm text-[#524F49]">
              Consistency unlocks calmer spaces for your companion to rest.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {COMPANION_ENVIRONMENTS.map((env) => {
              const unlocked = status.unlockedEnvironments.includes(env.id);
              const selected = profile.activeEnvironment === env.id;
              return (
                <button
                  key={env.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => selectEnvironment(env.id)}
                  className={`p-4 rounded-2xl border text-left space-y-1 transition-all ${
                    !unlocked
                      ? 'bg-[#EFEAE0]/70 border-[#E2DBCF] opacity-75 cursor-not-allowed'
                      : selected
                        ? `${env.bgClass} border-[#181715]`
                        : `${env.bgClass} border-[#E2DBCF] hover:border-[#CFC6B6]`
                  }`}
                >
                  <p className="text-sm font-semibold text-[#181715] flex items-center justify-between gap-2">
                    <span>{env.label}</span>
                    {!unlocked && <Lock className="w-3.5 h-3.5 text-[#6D6961]" aria-hidden="true" />}
                    {selected && <Check className="w-4 h-4 text-[#181715]" aria-hidden="true" />}
                  </p>
                  <p className="text-xs text-[#524F49]">{env.description}</p>
                  <p className="text-[11px] text-[#6D6961] pt-1">
                    {unlocked ? (selected ? 'Active scene' : 'Ready to switch') : env.unlockRequirement}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Controls & Recent Activity History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-2 border-t border-[#E2DBCF]">
        <section className="space-y-4">
          <h3 className="font-display text-xl font-semibold text-[#181715]">Comfort & motion</h3>
          <div className="divide-y divide-[#E2DBCF] border-t border-b border-[#E2DBCF]">
            <div className="py-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[#181715]">Floating companion</p>
                <p className="text-xs text-[#6D6961]">
                  Let {status.name} wander gently along the bottom edge of the screen.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={profile.floatingEnabled}
                aria-label="Toggle floating companion"
                onClick={() => onUpdateProfile({ ...profile, floatingEnabled: !profile.floatingEnabled })}
                className={`w-12 h-7 rounded-full p-0.5 transition-colors shrink-0 ${
                  profile.floatingEnabled ? 'bg-[#181715]' : 'bg-[#D6CFC2]'
                }`}
              >
                <span
                  className={`block w-6 h-6 rounded-full bg-white transition-transform ${
                    profile.floatingEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="py-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[#181715]">Reduce companion motion</p>
                <p className="text-xs text-[#6D6961]">
                  Keep {status.name} still without bouncing or wandering animations.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={profile.reducedMotion}
                aria-label="Toggle reduced companion animations"
                onClick={() => onUpdateProfile({ ...profile, reducedMotion: !profile.reducedMotion })}
                className={`w-12 h-7 rounded-full p-0.5 transition-colors shrink-0 ${
                  profile.reducedMotion ? 'bg-[#181715]' : 'bg-[#D6CFC2]'
                }`}
              >
                <span
                  className={`block w-6 h-6 rounded-full bg-white transition-transform ${
                    profile.reducedMotion ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="py-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[#181715]">Playful reminder nudges</p>
                <p className="text-xs text-[#6D6961]">
                  Let {status.name} share occasional gentle check-in bubbles (opt-in).
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(profile.petRemindersEnabled)}
                aria-label="Toggle companion reminder nudges"
                onClick={() =>
                  onUpdateProfile({ ...profile, petRemindersEnabled: !profile.petRemindersEnabled })
                }
                className={`w-12 h-7 rounded-full p-0.5 transition-colors shrink-0 ${
                  profile.petRemindersEnabled ? 'bg-[#181715]' : 'bg-[#D6CFC2]'
                }`}
              >
                <span
                  className={`block w-6 h-6 rounded-full bg-white transition-transform ${
                    profile.petRemindersEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="py-4 space-y-3">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-[#181715]">Pause & break mode</p>
                  <p className="text-xs text-[#6D6961]">
                    Freeze energy changes guilt-free during exams, travel, or rest days.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateProfile({
                      ...profile,
                      paused: !profile.paused,
                      pauseNote: pauseNoteDraft.trim() || undefined,
                    })
                  }
                  className={`min-h-[38px] px-3.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 shrink-0 ${
                    profile.paused
                      ? 'bg-[#275435] text-white'
                      : 'bg-white border border-[#CFC6B6] text-[#181715] hover:bg-[#F3EEE3]'
                  }`}
                >
                  {profile.paused ? (
                    <>
                      <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Resume</span>
                    </>
                  ) : (
                    <>
                      <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Take a break</span>
                    </>
                  )}
                </button>
              </div>
              <input
                type="text"
                value={pauseNoteDraft}
                onChange={(e) => setPauseNoteDraft(e.target.value)}
                onBlur={() =>
                  onUpdateProfile({ ...profile, pauseNote: pauseNoteDraft.trim() || undefined })
                }
                placeholder="Optional note (e.g., Rest week until Monday)"
                className="w-full min-h-[40px] px-3.5 rounded-xl border border-[#DFD8CB] bg-white text-xs text-[#181715] focus:border-[#4B3E7F] focus:outline-none"
              />
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <h3 className="font-display text-xl font-semibold text-[#181715]">Companion activity log</h3>
          {profile.recentEvents.length === 0 ? (
            <p className="text-sm text-[#6D6961] py-4 border-t border-[#E2DBCF]">
              Completed activities (+20 XP), memos (+12 XP), goals (+60 XP), and achievements (+35
              XP) appear here as you build.
            </p>
          ) : (
            <ul className="divide-y divide-[#E2DBCF] border-t border-b border-[#E2DBCF]">
              {profile.recentEvents.slice(0, 8).map((ev) => (
                <li key={ev.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                  <span className="text-[#181715] truncate">{ev.label}</span>
                  <span className="font-mono text-xs text-[#275435] tabular-nums shrink-0">
                    +{ev.xpEarned} XP
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Unlocked Companion Animations */}
      <section className="space-y-4 pt-2 border-t border-[#E2DBCF]">
        <div className="space-y-1">
          <h3 className="font-display text-xl font-semibold text-[#181715]">Unlocked animations</h3>
          <p className="text-sm text-[#524F49]">
            Expressive reactions earned as you build consistently and feed {status.name}.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {COMPANION_ANIMATIONS.map((anim) => {
            const unlocked = status.unlockedAnimations.includes(anim.id);
            return (
              <div
                key={anim.id}
                className={`p-4 rounded-2xl border ${
                  unlocked ? 'bg-white border-[#E2DBCF]' : 'bg-[#EFEAE0]/60 border-dashed border-[#CFC6B6] opacity-75'
                }`}
              >
                <p className="text-sm font-semibold text-[#181715] flex items-center justify-between gap-2">
                  <span>{anim.label}</span>
                  {unlocked ? (
                    <Check className="w-4 h-4 text-[#275435]" aria-hidden="true" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-[#6D6961]" aria-hidden="true" />
                  )}
                </p>
                <p className="text-xs text-[#6D6961] mt-1">{anim.unlockRequirement}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Species switch confirmation modal */}
      {pendingSpecies && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#181715]/35 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setPendingSpecies(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-[#FBF8F1] border border-[#CFC6B6] p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-lg font-semibold text-[#181715]">
              Switch to {getSpeciesMeta(pendingSpecies).label}?
            </h3>
            <p className="text-sm text-[#524F49]">
              Your Level {status.level}, {status.totalXp} XP, unlocked accessories, and all saved
              achievements will stay right with you.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingSpecies(null)}
                className="min-h-[40px] px-4 rounded-xl border border-[#CFC6B6] bg-white text-sm font-medium text-[#524F49]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmSpeciesSwitch}
                className="min-h-[40px] px-4 rounded-xl bg-[#181715] text-white text-sm font-medium"
              >
                Switch companion
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
