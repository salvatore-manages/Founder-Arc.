import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Pause, Play, Sparkles, X } from 'lucide-react';
import {
  AchievementRecord,
  ActivityRecord,
  CompanionBehaviorState,
  CompanionProfile,
  MemoRecord,
  UserGoal,
} from '../types/founder';
import { computeCompanionStatus, getSpeciesMeta } from '../utils/petLogic';
import { CompanionArtwork } from './CompanionArtwork';

interface FloatingCompanionProps {
  profile: CompanionProfile;
  activities: ActivityRecord[];
  goals: UserGoal[];
  memos: MemoRecord[];
  achievements: AchievementRecord[];
  celebrateTrigger: number;
  celebrationMessage?: string | null;
  onInteract: () => void;
  onFeed?: () => void;
  onTogglePause: () => void;
  onOpenCollection: () => void;
  onHideFloating: () => void;
}

export function FloatingCompanion({
  profile,
  activities,
  goals,
  memos,
  achievements,
  celebrateTrigger,
  celebrationMessage,
  onInteract,
  onFeed,
  onTogglePause,
  onOpenCollection,
  onHideFloating,
}: FloatingCompanionProps) {
  const status = useMemo(
    () => computeCompanionStatus({ activities, goals, memos, achievements, profile }),
    [activities, goals, memos, achievements, profile]
  );
  const speciesMeta = getSpeciesMeta(profile.species);

  const [panelOpen, setPanelOpen] = useState(false);
  const [liveState, setLiveState] = useState<CompanionBehaviorState>(status.state);
  const [facing, setFacing] = useState<'left' | 'right'>('right');
  const [xPercent, setXPercent] = useState(82);
  const [bubbleText, setBubbleText] = useState<string | null>(null);
  const bubbleTimeoutRef = useRef<number | null>(null);
  const lastCelebrateRef = useRef(0);

  function showBubble(msg: string, ms = 3200) {
    setBubbleText(msg);
    if (bubbleTimeoutRef.current) window.clearTimeout(bubbleTimeoutRef.current);
    bubbleTimeoutRef.current = window.setTimeout(() => setBubbleText(null), ms);
  }

  // React to task / goal / memo celebrations
  useEffect(() => {
    if (celebrateTrigger > lastCelebrateRef.current) {
      lastCelebrateRef.current = celebrateTrigger;
      setLiveState('CELEBRATING');
      showBubble(celebrationMessage || 'nice win! +xp earned', 3600);
      const timer = window.setTimeout(() => setLiveState(status.state), 2600);
      return () => window.clearTimeout(timer);
    }
  }, [celebrateTrigger, celebrationMessage, status.state]);

  // Smooth autonomous state-machine wandering along the bottom edge (never teleports!)
  useEffect(() => {
    if (profile.reducedMotion || status.isPaused || panelOpen) {
      setLiveState(status.isPaused ? 'RESTING' : status.state);
      return;
    }

    setLiveState(status.state);
    const intervalMs =
      status.state === 'SLEEPING' || status.state === 'RESTING' ? 9000 : 5400;

    const timer = window.setInterval(() => {
      if (status.state === 'SLEEPING' || status.state === 'RESTING') {
        setLiveState((prev) => (prev === 'SLEEPING' ? 'RESTING' : 'SLEEPING'));
        return;
      }

      const roll = Math.random();
      if (roll < 0.42) {
        // Walk gently to a nearby spot along the screen edge
        setXPercent((prev) => {
          const isMobile = window.innerWidth < 768;
          const minX = isMobile ? 10 : 8;
          const maxX = isMobile ? 76 : 88;
          const delta = (Math.random() > 0.5 ? 1 : -1) * (10 + Math.random() * 18);
          let next = prev + delta;
          if (next < minX) next = prev + Math.abs(delta);
          if (next > maxX) next = prev - Math.abs(delta);
          const clamped = Math.max(minX, Math.min(maxX, next));
          setFacing(clamped >= prev ? 'right' : 'left');
          return clamped;
        });
        setLiveState('WALKING');
        window.setTimeout(() => {
          setLiveState((curr) => (curr === 'WALKING' ? 'IDLE' : curr));
        }, 2800);
      } else if (roll < 0.65) {
        setLiveState('SITTING');
      } else if (roll < 0.82) {
        setLiveState('CURIOUS');
      } else {
        setLiveState('IDLE');
      }
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [profile.reducedMotion, status.isPaused, status.state, panelOpen]);

  useEffect(() => {
    return () => {
      if (bubbleTimeoutRef.current) window.clearTimeout(bubbleTimeoutRef.current);
    };
  }, []);

  if (!profile.floatingEnabled) return null;

  const isCelebrating = liveState === 'CELEBRATING';

  function handleTap() {
    onInteract();
    if (!panelOpen) {
      const pool = status.speechBubbles.length > 0 ? status.speechBubbles : speciesMeta.greetings;
      const line = pool[Math.floor(Math.random() * pool.length)];
      showBubble(line, 2800);
      if (!status.isPaused) {
        setLiveState('HAPPY');
        window.setTimeout(() => setLiveState(status.state), 1800);
      }
    }
    setPanelOpen((prev) => !prev);
  }

  return (
    <div
      aria-live="polite"
      className="fixed inset-x-0 bottom-[66px] md:bottom-3 z-30 pointer-events-none h-0"
    >
      <motion.div
        animate={{ left: `${xPercent}%` }}
        transition={{
          duration: profile.reducedMotion ? 0 : 2.8,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="absolute bottom-0 -translate-x-1/2 flex flex-col items-center pointer-events-none"
      >
        {/* Interactive Companion Quick Panel */}
        <AnimatePresence>
          {panelOpen && (
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-auto mb-2 w-64 rounded-2xl bg-[#FBF8F1] border border-[#CFC6B6] shadow-[0_10px_28px_rgba(24,23,21,0.14)] p-4 space-y-3"
              role="dialog"
              aria-label={`${status.name} companion panel`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-display font-semibold text-base text-[#181715] leading-tight truncate">
                    {status.name}
                  </p>
                  <p className="text-xs text-[#524F49]">
                    {speciesMeta.label} · Lv. {status.level} · {status.statusLabel}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPanelOpen(false)}
                  aria-label="Close companion panel"
                  className="min-h-[30px] min-w-[30px] rounded-lg flex items-center justify-center text-[#6D6961] hover:text-[#181715] hover:bg-[#EFEAE0]"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="space-y-2">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-[#524F49] tabular-nums">
                    <span>Level {status.level} progress</span>
                    <span>
                      {status.xpIntoLevel}/{status.xpForNextLevel} XP
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#E6DFD1] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#4B3E7F] transition-all duration-300"
                      style={{ width: `${status.levelProgressPct}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1.5 text-[11px] text-[#524F49] tabular-nums">
                  <div className="rounded-xl bg-white px-2 py-1.5 border border-[#E2DBCF]">
                    <span className="block text-[#6D6961]">Happy</span>
                    <span className="font-semibold text-[#181715]">{status.happiness}%</span>
                  </div>
                  <div className="rounded-xl bg-white px-2 py-1.5 border border-[#E2DBCF]">
                    <span className="block text-[#6D6961]">Energy</span>
                    <span className="font-semibold text-[#181715]">{status.energy}%</span>
                  </div>
                  <div className="rounded-xl bg-white px-2 py-1.5 border border-[#E2DBCF]">
                    <span className="block text-[#6D6961]">Snacks</span>
                    <span className="font-semibold text-[#96411C]">{status.foodInventory}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                {onFeed && (
                  <button
                    type="button"
                    disabled={status.foodInventory <= 0}
                    onClick={() => {
                      onFeed();
                      setLiveState('CELEBRATING');
                      showBubble('yum! happy crunch +XP!', 2600);
                      window.setTimeout(() => setLiveState(status.state), 2200);
                    }}
                    className="w-full min-h-[34px] rounded-xl bg-[#E8835A] hover:bg-[#D57249] disabled:opacity-45 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <span>
                      {status.foodInventory > 0
                        ? `Feed snack (${status.foodInventory} left)`
                        : 'Earn snacks by shipping'}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setPanelOpen(false);
                    onOpenCollection();
                  }}
                  className="w-full min-h-[36px] rounded-xl bg-[#181715] hover:bg-[#312F2B] text-white text-xs font-medium flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Open companion home</span>
                </button>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={onTogglePause}
                    className="min-h-[34px] rounded-xl bg-white hover:bg-[#F3EEE3] border border-[#DFD8CB] text-xs font-medium text-[#181715] flex items-center justify-center gap-1"
                  >
                    {status.isPaused ? (
                      <>
                        <Play className="w-3 h-3" aria-hidden="true" />
                        <span>Resume</span>
                      </>
                    ) : (
                      <>
                        <Pause className="w-3 h-3" aria-hidden="true" />
                        <span>Pause</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPanelOpen(false);
                      onHideFloating();
                    }}
                    className="min-h-[34px] rounded-xl bg-white hover:bg-[#F3EEE3] border border-[#DFD8CB] text-xs font-medium text-[#524F49]"
                  >
                    Hide for now
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Speech Bubble */}
        <AnimatePresence>
          {bubbleText && !panelOpen && (
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="mb-1 px-3 py-1.5 rounded-2xl bg-[#181715] text-[#FBF8F1] text-[11px] font-medium whitespace-nowrap shadow-md"
            >
              {bubbleText}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tiny celebration confetti particles */}
        {isCelebrating && !profile.reducedMotion && (
          <div className="relative h-0 w-0" aria-hidden="true">
            {[
              { color: '#E8835A', dx: '-36px', dy: '-54px' },
              { color: '#699E76', dx: '34px', dy: '-50px' },
              { color: '#E4C977', dx: '-18px', dy: '-66px' },
              { color: '#7C6FB0', dx: '18px', dy: '-62px' },
            ].map((p, idx) => (
              <span
                key={idx}
                className="celebrate-burst absolute left-0 bottom-12 w-2.5 h-2.5 rounded-sm"
                style={
                  {
                    backgroundColor: p.color,
                    '--dx': p.dx,
                    '--dy': p.dy,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
        )}

        {/* Clickable Floating Living Companion */}
        <button
          type="button"
          onClick={handleTap}
          aria-label={`Interact with your companion ${status.name}`}
          className="pointer-events-auto relative rounded-full p-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4B3E7F] cursor-pointer active:scale-95 transition-transform drop-shadow-[0_6px_12px_rgba(24,23,21,0.14)]"
        >
          <CompanionArtwork
            species={profile.species}
            state={liveState}
            accessory={profile.equippedAccessory}
            facing={facing}
            size={68}
          />
        </button>
      </motion.div>
    </div>
  );
}
