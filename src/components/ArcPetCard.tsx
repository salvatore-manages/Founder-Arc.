import { useMemo, useState } from 'react';
import { Check, Pencil, Plus, RotateCcw } from 'lucide-react';
import { ActivityRecord, UserGoal } from '../types/founder';
import { computePetStatus, DEFAULT_PET_NAME, PetMood } from '../utils/petLogic';

interface ArcPetCardProps {
  activities: ActivityRecord[];
  goals: UserGoal[];
  petName?: string;
  onRenamePet: (name: string) => void;
  onLogActivity: () => void;
}

const MOOD_THEME: Record<
  PetMood,
  {
    bg: string;
    border: string;
    bar: string;
    labelColor: string;
    bodyFill: string;
    bodyStroke: string;
    cheekFill: string;
    leafFill: string;
  }
> = {
  thriving: {
    bg: 'bg-[#EEF5F0]',
    border: 'border-[#CFE0D4]',
    bar: 'bg-[#2D583A]',
    labelColor: 'text-[#2D583A]',
    bodyFill: '#FFFFFF',
    bodyStroke: '#2D583A',
    cheekFill: '#F2C9BE',
    leafFill: '#4C8B5C',
  },
  alive: {
    bg: 'bg-[#F3F0FA]',
    border: 'border-[#DFD8F2]',
    bar: 'bg-[#4F4186]',
    labelColor: 'text-[#4F4186]',
    bodyFill: '#FFFFFF',
    bodyStroke: '#4F4186',
    cheekFill: '#EED0D9',
    leafFill: '#6B9975',
  },
  sleepy: {
    bg: 'bg-[#F8F3E8]',
    border: 'border-[#E6DAC2]',
    bar: 'bg-[#8C6D3B]',
    labelColor: 'text-[#6E5329]',
    bodyFill: '#FAF7F0',
    bodyStroke: '#6E5329',
    cheekFill: '#EEDBC2',
    leafFill: '#9AA36B',
  },
  fading: {
    bg: 'bg-[#FBF2F0]',
    border: 'border-[#E8CFC8]',
    bar: 'bg-[#9C3B28]',
    labelColor: 'text-[#7A2E20]',
    bodyFill: '#F9F5F3',
    bodyStroke: '#8A5B50',
    cheekFill: '#E9DCD8',
    leafFill: '#B08F6A',
  },
  deceased: {
    bg: 'bg-[#F2F1EE]',
    border: 'border-[#DBD8D0]',
    bar: 'bg-[#BDB9B0]',
    labelColor: 'text-[#6E6D68]',
    bodyFill: '#E9E7E2',
    bodyStroke: '#8C8A82',
    cheekFill: '#DFDCD6',
    leafFill: '#A8A49B',
  },
};

function PetIllustration({
  mood,
  popped,
}: {
  mood: PetMood;
  popped: boolean;
}) {
  const theme = MOOD_THEME[mood];
  const motionClass = popped
    ? 'pet-pop'
    : mood === 'thriving'
      ? 'pet-thrive'
      : mood === 'alive'
        ? 'pet-idle'
        : mood === 'deceased'
          ? 'pet-spirit'
          : 'pet-sleep';

  return (
    <svg
      viewBox="0 0 120 112"
      className="w-24 h-24 sm:w-28 sm:h-28 shrink-0 overflow-visible select-none"
      aria-hidden="true"
    >
      {/* Ground shadow */}
      <ellipse
        cx="60"
        cy="98"
        rx={mood === 'deceased' ? 20 : 28}
        ry="5"
        fill="#1A1A1A"
        opacity={mood === 'deceased' ? 0.06 : 0.1}
      />

      <g className={motionClass}>
        {/* Sparkles when thriving */}
        {mood === 'thriving' && (
          <g fill="#4C8B5C">
            <path
              className="pet-sparkle"
              d="M22 30 L24 24 L26 30 L32 32 L26 34 L24 40 L22 34 L16 32 Z"
            />
            <path
              className="pet-sparkle"
              style={{ animationDelay: '0.9s' }}
              d="M96 26 L97.5 22 L99 26 L103 27.5 L99 29 L97.5 33 L96 29 L92 27.5 Z"
            />
          </g>
        )}

        {/* Quiet spirit halo when deceased */}
        {mood === 'deceased' && (
          <ellipse
            cx="60"
            cy="22"
            rx="16"
            ry="4.5"
            fill="none"
            stroke="#8C8A82"
            strokeWidth="2"
            opacity="0.7"
          />
        )}

        {/* Sleepy Zs */}
        {mood === 'sleepy' && (
          <g fill="#8C6D3B" opacity="0.65" fontFamily="var(--font-mono)" fontWeight="600">
            <text x="86" y="34" fontSize="12">
              z
            </text>
            <text x="95" y="22" fontSize="9">
              z
            </text>
          </g>
        )}

        {/* Head sprout / leaf */}
        {mood === 'deceased' ? (
          <path
            d="M60 39 C60 33, 66 32, 70 37 C66 40, 62 40, 60 39 Z"
            fill={theme.leafFill}
            opacity="0.8"
          />
        ) : mood === 'fading' ? (
          <g>
            <path d="M60 38 Q62 29 70 33" fill="none" stroke={theme.leafFill} strokeWidth="2.4" strokeLinecap="round" />
            <ellipse cx="72" cy="36" rx="5.5" ry="3.2" transform="rotate(28 72 36)" fill={theme.leafFill} />
          </g>
        ) : (
          <g>
            <path
              d="M60 37 Q60 24 60 22"
              fill="none"
              stroke={theme.leafFill}
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <path
              d="M60 26 C53 16, 44 20, 48 27 C52 31, 57 29, 60 26 Z"
              fill={theme.leafFill}
            />
            {mood === 'thriving' && (
              <path
                d="M60 26 C67 15, 77 19, 73 27 C69 31, 63 29, 60 26 Z"
                fill="#69AA7A"
              />
            )}
          </g>
        )}

        {/* Cute rounded ears */}
        <path
          d="M36 47 C32 33, 45 34, 48 42"
          fill={theme.bodyFill}
          stroke={theme.bodyStroke}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M84 47 C88 33, 75 34, 72 42"
          fill={theme.bodyFill}
          stroke={theme.bodyStroke}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Soft body blob */}
        <path
          d={
            mood === 'deceased'
              ? 'M31 66 C31 44, 89 44, 89 66 C89 82, 81 88, 74 84 C69 81, 65 89, 60 89 C55 89, 51 81, 46 84 C39 88, 31 82, 31 66 Z'
              : 'M28 67 C28 43, 92 43, 92 67 C92 86, 80 94, 60 94 C40 94, 28 86, 28 67 Z'
          }
          fill={theme.bodyFill}
          stroke={theme.bodyStroke}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        {/* Rosy cheeks */}
        <ellipse cx="42" cy="70" rx="5.5" ry="3.2" fill={theme.cheekFill} opacity="0.85" />
        <ellipse cx="78" cy="70" rx="5.5" ry="3.2" fill={theme.cheekFill} opacity="0.85" />

        {/* Eyes & Mouth */}
        {mood === 'thriving' && (
          <g stroke={theme.bodyStroke} strokeWidth="2.4" strokeLinecap="round" fill="none">
            <path d="M44 63 Q48 58 52 63" />
            <path d="M68 63 Q72 58 76 63" />
            <path d="M54 71 Q60 77 66 71" />
          </g>
        )}

        {mood === 'alive' && (
          <g>
            <g className="pet-eye-blink">
              <circle cx="48" cy="63" r="3.4" fill={theme.bodyStroke} />
              <circle cx="72" cy="63" r="3.4" fill={theme.bodyStroke} />
              <circle cx="49.2" cy="61.8" r="1.1" fill="#FFFFFF" />
              <circle cx="73.2" cy="61.8" r="1.1" fill="#FFFFFF" />
            </g>
            <path
              d="M55 72 Q60 76 65 72"
              fill="none"
              stroke={theme.bodyStroke}
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </g>
        )}

        {mood === 'sleepy' && (
          <g stroke={theme.bodyStroke} strokeWidth="2.2" strokeLinecap="round" fill="none">
            <path d="M44 64 Q48 67 52 64" />
            <path d="M68 64 Q72 67 76 64" />
            <path d="M57 73 Q60 74.5 63 73" />
          </g>
        )}

        {mood === 'fading' && (
          <g stroke={theme.bodyStroke} strokeWidth="2.2" strokeLinecap="round" fill="none">
            <path d="M44 65 L52 63" />
            <path d="M68 63 L76 65" />
            <path d="M56 75 Q60 71 64 75" />
          </g>
        )}

        {mood === 'deceased' && (
          <g stroke={theme.bodyStroke} strokeWidth="2.2" strokeLinecap="round" fill="none">
            <path d="M44 62 L51 67 M51 62 L44 67" />
            <path d="M69 62 L76 67 M76 62 L69 67" />
            <path d="M56 75 L64 75" />
          </g>
        )}

        {/* Little feet when alive */}
        {mood !== 'deceased' && (
          <g fill={theme.bodyFill} stroke={theme.bodyStroke} strokeWidth="2.3">
            <ellipse cx="46" cy="92.5" rx="6" ry="3.2" />
            <ellipse cx="74" cy="92.5" rx="6" ry="3.2" />
          </g>
        )}
      </g>
    </svg>
  );
}

export function ArcPetCard({
  activities,
  goals,
  petName,
  onRenamePet,
  onLogActivity,
}: ArcPetCardProps) {
  const displayName = (petName ?? '').trim() || DEFAULT_PET_NAME;
  const [popped, setPopped] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(displayName);
  const [tapNote, setTapNote] = useState<string | null>(null);

  const status = useMemo(
    () => computePetStatus(activities, goals, new Date(), displayName),
    [activities, goals, displayName]
  );

  const theme = MOOD_THEME[status.mood];

  function handlePetTap() {
    setPopped(false);
    window.requestAnimationFrame(() => setPopped(true));
    window.setTimeout(() => setPopped(false), 460);

    if (status.mood === 'deceased') {
      setTapNote(`Complete one activity to revive ${displayName}.`);
    } else if (status.mood === 'thriving') {
      setTapNote(`${displayName} did a happy hop!`);
    } else if (status.mood === 'fading') {
      setTapNote(`${displayName} brightened slightly — a task helps it recover.`);
    } else if (status.mood === 'sleepy') {
      setTapNote(`${displayName} yawned softly.`);
    } else {
      setTapNote(`${displayName} says keep building.`);
    }
    window.setTimeout(() => setTapNote(null), 2600);
  }

  function commitName() {
    const clean = draftName.trim().slice(0, 20) || DEFAULT_PET_NAME;
    onRenamePet(clean);
    setDraftName(clean);
    setEditingName(false);
  }

  return (
    <section
      aria-label="Live companion pet"
      className={`rounded-3xl border shadow-[0_1px_6px_rgba(26,26,26,0.025)] p-5 sm:p-6 space-y-4 transition-colors duration-300 ${theme.bg} ${theme.border}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-0.5">
          {editingName ? (
            <div className="flex items-center gap-1.5">
              <label htmlFor="pet-name-input" className="sr-only">
                Companion pet name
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
                className="w-32 min-h-[30px] px-2.5 rounded-lg border border-[#CFCAC0] bg-white text-sm font-display font-semibold text-[#1A1A1A] focus:outline-none focus:border-[#4F4186]"
              />
              <button
                type="button"
                onClick={commitName}
                aria-label="Save companion name"
                className="min-h-[30px] min-w-[30px] rounded-lg bg-[#1A1A1A] text-white flex items-center justify-center"
              >
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <h2 className="font-display text-base font-semibold text-[#1A1A1A] truncate">
                {displayName}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setDraftName(displayName);
                  setEditingName(true);
                }}
                aria-label="Rename companion"
                className="p-1 rounded-md text-[#6E6D68] hover:text-[#1A1A1A] hover:bg-white/60 transition-colors"
              >
                <Pencil className="w-3 h-3" aria-hidden="true" />
              </button>
            </div>
          )}
          <p className={`text-xs font-medium ${theme.labelColor}`}>
            {status.statusLabel} · {status.stageLabel}
          </p>
        </div>

        <span className="font-mono text-xs text-[#575652] tabular-nums shrink-0">
          {status.vitality}% vitality
        </span>
      </div>

      {/* Interactive animated pet + message */}
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={handlePetTap}
          aria-label={`Interact with ${displayName}`}
          className="rounded-2xl bg-white/65 hover:bg-white/90 transition-colors p-1.5 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4F4186]"
        >
          <PetIllustration mood={status.mood} popped={popped} />
        </button>

        <div className="min-w-0 space-y-2.5 flex-1">
          <p className="text-xs sm:text-sm text-[#3F3E3A] leading-relaxed">
            {tapNote ?? status.message}
          </p>

          {/* Vitality progress bar */}
          <div
            role="progressbar"
            aria-valuenow={status.vitality}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${displayName} vitality`}
            className="w-full h-2 rounded-full bg-white/80 overflow-hidden"
          >
            <div
              className={`h-full rounded-full transition-all duration-500 ${theme.bar}`}
              style={{ width: `${status.vitality}%` }}
            />
          </div>

          <p className="text-[11px] text-[#6E6D68] tabular-nums">
            {status.isAlive ? (
              <>
                {status.completedLast7Days} done this week
                {status.completedGoalsCount > 0
                  ? ` · ${status.completedGoalsCount} ${status.completedGoalsCount === 1 ? 'goal' : 'goals'} met`
                  : ''}
                {status.daysSinceLastActivity !== null && status.daysSinceLastActivity >= 5
                  ? ` · ${status.daysUntilFadingOut}d left`
                  : ''}
              </>
            ) : (
              `${status.daysSinceLastActivity ?? 14}+ days with zero activity`
            )}
          </p>
        </div>
      </div>

      {/* Footer action matching state */}
      <div className="pt-1 flex items-center justify-between gap-2">
        <span className="text-[11px] text-[#6E6D68]">
          {status.isAlive ? 'Tap to say hi · Fades after 14 quiet days' : 'Revives automatically on activity'}
        </span>
        <button
          type="button"
          onClick={onLogActivity}
          className="min-h-[36px] px-3 rounded-xl bg-white hover:bg-[#FAF8F4] border border-[#DFDBD2] text-xs font-medium text-[#1A1A1A] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
        >
          {status.isAlive ? (
            <>
              <Plus className="w-3.5 h-3.5 text-[#4F4186]" aria-hidden="true" />
              <span>Feed with activity</span>
            </>
          ) : (
            <>
              <RotateCcw className="w-3.5 h-3.5 text-[#2D583A]" aria-hidden="true" />
              <span>Revive {displayName}</span>
            </>
          )}
        </button>
      </div>
    </section>
  );
}
