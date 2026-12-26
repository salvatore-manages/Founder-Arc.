import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Pencil, Plus, Sparkles } from 'lucide-react';
import {
  AchievementRecord,
  ActivityRecord,
  CompanionProfile,
  MemoRecord,
  UserGoal,
} from '../types/founder';
import {
  computeCompanionStatus,
  createDefaultCompanion,
  DEFAULT_PET_NAME,
  getSpeciesMeta,
} from '../utils/petLogic';
import { CompanionArtwork } from './CompanionArtwork';

interface ArcPetCardProps {
  activities: ActivityRecord[];
  goals: UserGoal[];
  memos?: MemoRecord[];
  achievements?: AchievementRecord[];
  companion?: CompanionProfile;
  petName?: string;
  onRenamePet: (name: string) => void;
  onLogActivity: () => void;
  onOpenCollection?: () => void;
}

export function ArcPetCard({
  activities,
  goals,
  memos = [],
  achievements = [],
  companion,
  petName,
  onRenamePet,
  onLogActivity,
  onOpenCollection,
}: ArcPetCardProps) {
  const profile = useMemo(
    () => companion ?? createDefaultCompanion(petName),
    [companion, petName]
  );
  const species = getSpeciesMeta(profile.species);
  const displayName = (profile.name ?? '').trim() || DEFAULT_PET_NAME;

  const [popped, setPopped] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(displayName);
  const [tapNote, setTapNote] = useState<string | null>(null);

  const status = useMemo(
    () =>
      computeCompanionStatus({
        activities,
        goals,
        memos,
        achievements,
        profile,
        referenceDate: new Date(),
      }),
    [activities, goals, memos, achievements, profile]
  );

  function handlePetTap() {
    setPopped(true);
    const quote =
      status.isPaused
        ? `${displayName} is resting calmly while break mode is on.`
        : species.greetings[Math.floor(Math.random() * species.greetings.length)];
    setTapNote(quote);
    window.setTimeout(() => setPopped(false), 520);
    window.setTimeout(() => setTapNote(null), 2800);
  }

  function commitName() {
    const clean = draftName.trim().slice(0, 20) || DEFAULT_PET_NAME;
    onRenamePet(clean);
    setDraftName(clean);
    setEditingName(false);
  }

  return (
    <section
      aria-label="Living companion"
      className="relative rounded-[28px] border border-[#181715]/10 p-5 sm:p-6 space-y-4 overflow-hidden transition-colors duration-300"
      style={{ backgroundColor: species.softBg }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-0.5">
          {editingName ? (
            <div className="flex items-center gap-1.5">
              <label htmlFor="pet-name-input" className="sr-only">
                Companion name
              </label>
              <input
                id="pet-name-input"
                type="text"
                maxLength={20}
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitName();
                  if (e.key === 'Escape') setEditingName(false);
                }}
                autoFocus
                className="w-32 min-h-[30px] px-2.5 rounded-lg border border-[#181715]/20 bg-[#FBF8F1] text-sm font-display font-semibold text-[#181715] focus:outline-none focus:border-[#4B3E7F]"
              />
              <button
                type="button"
                onClick={commitName}
                aria-label="Save companion name"
                className="min-h-[30px] min-w-[30px] rounded-lg bg-[#181715] text-[#FBF8F1] flex items-center justify-center"
              >
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-[#181715] truncate">
                {displayName}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setDraftName(displayName);
                  setEditingName(true);
                }}
                aria-label="Rename companion"
                className="p-1 rounded-md text-[#5D5A52] hover:text-[#181715] hover:bg-white/60 transition-colors"
              >
                <Pencil className="w-3 h-3" aria-hidden="true" />
              </button>
            </div>
          )}
          <p className="text-xs font-medium text-[#47453F]">
            Lv.{status.level} {species.label} · {status.statusLabel}
          </p>
        </div>

        <span className="font-mono text-xs text-[#47453F] tabular-nums shrink-0">
          {status.totalXp} XP
        </span>
      </div>

      {/* Interactive animated creature + message */}
      <div className="flex items-center gap-4">
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={handlePetTap}
          aria-label={`Say hi to ${displayName}`}
          className="rounded-2xl bg-[#FBF8F1]/80 hover:bg-[#FBF8F1] border border-[#181715]/8 p-2 shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4B3E7F]"
        >
          <CompanionArtwork
            species={profile.species}
            state={popped ? 'CELEBRATING' : status.state}
            accessory={profile.equippedAccessory}
            size={84}
          />
        </motion.button>

        <div className="min-w-0 space-y-2.5 flex-1">
          <p className="text-xs sm:text-sm text-[#2C2A26] leading-relaxed">
            {tapNote ?? status.message}
          </p>

          {/* Compact XP bar */}
          <div className="space-y-1">
            <div
              role="progressbar"
              aria-valuenow={status.levelProgressPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${displayName} progress to level ${status.level + 1}`}
              className="w-full h-2 rounded-full bg-white/80 overflow-hidden border border-[#181715]/6"
            >
              <motion.div
                className="h-full rounded-full"
                style={{ backgroundColor: species.accentColor }}
                initial={{ width: 0 }}
                animate={{ width: `${Math.max(4, status.levelProgressPct)}%` }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
            <p className="text-[11px] text-[#5D5A52] tabular-nums flex items-center justify-between gap-2">
              <span>
                {status.completedLast7Days} done this week
                {status.completedGoalsCount > 0
                  ? ` · ${status.completedGoalsCount} ${status.completedGoalsCount === 1 ? 'goal' : 'goals'} met`
                  : ''}
              </span>
              <span>{status.levelProgressPct}%</span>
            </p>
          </div>
        </div>
      </div>

      {/* Clean hairline footer */}
      <div className="pt-3 border-t border-[#181715]/10 flex items-center justify-between gap-2">
        {onOpenCollection ? (
          <button
            type="button"
            onClick={onOpenCollection}
            className="text-xs font-medium text-[#181715] hover:text-[#4B3E7F] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Customize companion</span>
          </button>
        ) : (
          <span className="text-[11px] text-[#5D5A52]">
            {status.isPaused ? 'Break mode active' : 'Tap to say hi'}
          </span>
        )}
        <button
          type="button"
          onClick={onLogActivity}
          className="min-h-[34px] px-3 rounded-xl bg-[#FBF8F1] hover:bg-white border border-[#181715]/12 text-xs font-medium text-[#181715] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
        >
          <Plus className="w-3.5 h-3.5 text-[#E8835A]" aria-hidden="true" />
          <span>Log activity</span>
        </button>
      </div>
    </section>
  );
}
