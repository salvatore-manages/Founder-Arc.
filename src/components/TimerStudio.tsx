import React, { useEffect, useState } from 'react';
import {
  Bell,
  Clock,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  Volume2,
  VolumeX,
  CheckCircle2,
} from 'lucide-react';
import { FocusSessionRecord, TimerMode, TimerPreset, UserGoal } from '../types/founder';
import { DEFAULT_TIMER_PRESETS } from '../constants/ecosystem';
import { formatTimerClock, getPresetInitialSeconds } from '../utils/ecosystemLogic';

interface TimerStudioProps {
  presets: TimerPreset[];
  sessions: FocusSessionRecord[];
  goals: UserGoal[];
  onSavePresets: (presets: TimerPreset[]) => void;
  onRecordSession: (session: FocusSessionRecord) => void;
}

function playGentleChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(659.25, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.7);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.72);
  } catch {
    // Ignore autoplay errors silently
  }
}

export const TimerStudio: React.FC<TimerStudioProps> = ({
  presets,
  sessions,
  goals,
  onSavePresets,
  onRecordSession,
}) => {
  const pool = presets.length > 0 ? presets : DEFAULT_TIMER_PRESETS;
  const [selectedId, setSelectedId] = useState<string>(pool[0].id);
  const activePreset = pool.find((p) => p.id === selectedId) ?? pool[0];

  const [phase, setPhase] = useState<'focus' | 'break'>('focus');
  const [round, setRound] = useState<number>(1);
  const [running, setRunning] = useState<boolean>(false);
  const [secondsLeft, setSecondsLeft] = useState<number>(getPresetInitialSeconds(activePreset));
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  // Create preset form state
  const [showNewForm, setShowNewForm] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftMode, setDraftMode] = useState<TimerMode>('pomodoro');
  const [draftDuration, setDraftDuration] = useState(25);
  const [draftBreak, setDraftBreak] = useState(5);
  const [draftLongBreak, setDraftLongBreak] = useState(15);
  const [draftReps, setDraftReps] = useState(2);
  const [draftSound, setDraftSound] = useState(true);
  const [draftNotify, setDraftNotify] = useState(true);
  const [draftColor, setDraftColor] = useState('#4B3E7F');
  const [draftGoalId, setDraftGoalId] = useState('');

  const selectPreset = (preset: TimerPreset) => {
    setSelectedId(preset.id);
    setRunning(false);
    setPhase('focus');
    setRound(1);
    setElapsedSeconds(0);
    setSecondsLeft(getPresetInitialSeconds(preset));
    setStatusNote(null);
  };

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      if (activePreset.mode === 'stopwatch') {
        setElapsedSeconds((s) => s + 1);
        return;
      }
      setElapsedSeconds((s) => s + 1);
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          if (activePreset.soundEnabled) playGentleChime();
          if (activePreset.notifyEnabled && 'Notification' in window && Notification.permission === 'granted') {
            new Notification(`${activePreset.name}`, {
              body: phase === 'focus' ? 'Focus block complete! Great work.' : 'Break finished — ready when you are.',
            });
          }

          if (phase === 'focus') {
            const sessionSeconds = Math.max(1, activePreset.durationMinutes * 60);
            onRecordSession({
              id: `sess-${Date.now()}`,
              presetName: activePreset.name,
              mode: activePreset.mode,
              durationSeconds: sessionSeconds,
              completedAt: new Date().toISOString(),
              linkedGoalId: activePreset.linkedGoalId,
            });
            setStatusNote(`Saved ${activePreset.durationMinutes} min "${activePreset.name}" focus session.`);

            if ((activePreset.mode === 'pomodoro' || activePreset.mode === 'interval') && activePreset.breakMinutes > 0 && round < activePreset.repetitions) {
              setPhase('break');
              return activePreset.breakMinutes * 60;
            }
          } else {
            setPhase('focus');
            setRound((r) => r + 1);
            return Math.max(1, activePreset.durationMinutes) * 60;
          }
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, activePreset, phase, round, onRecordSession]);

  const handleReset = () => {
    setRunning(false);
    setPhase('focus');
    setRound(1);
    setElapsedSeconds(0);
    setSecondsLeft(getPresetInitialSeconds(activePreset));
    setStatusNote(null);
  };

  const handleLogStopwatch = () => {
    if (elapsedSeconds < 5) {
      setStatusNote('Run the stopwatch for at least 5 seconds to save a session.');
      return;
    }
    onRecordSession({
      id: `sess-${Date.now()}`,
      presetName: activePreset.name,
      mode: activePreset.mode,
      durationSeconds: elapsedSeconds,
      completedAt: new Date().toISOString(),
      linkedGoalId: activePreset.linkedGoalId,
    });
    setStatusNote(`Logged ${formatTimerClock(elapsedSeconds)} for "${activePreset.name}".`);
    setRunning(false);
    setElapsedSeconds(0);
  };

  const handleCreatePreset = () => {
    const name = draftName.trim();
    if (!name) return;
    if (pool.length >= 50) {
      setStatusNote('Limit reached (50 presets). Remove an unused preset first.');
      return;
    }
    const created: TimerPreset = {
      id: `timer-${Date.now()}`,
      name,
      mode: draftMode,
      durationMinutes: draftMode === 'stopwatch' ? 0 : Math.max(1, Math.min(240, Number(draftDuration) || 25)),
      breakMinutes: Math.max(0, Math.min(60, Number(draftBreak) || 0)),
      longBreakMinutes: Math.max(0, Math.min(90, Number(draftLongBreak) || 0)),
      repetitions: Math.max(1, Math.min(12, Number(draftReps) || 1)),
      soundEnabled: draftSound,
      notifyEnabled: draftNotify,
      color: draftColor,
      linkedGoalId: draftGoalId || undefined,
    };
    const next = [...pool, created];
    onSavePresets(next);
    selectPreset(created);
    setDraftName('');
    setShowNewForm(false);
    setStatusNote(`Created "${created.name}" timer preset.`);
  };

  const handleDeletePreset = (id: string) => {
    if (pool.length <= 1) return;
    const next = pool.filter((p) => p.id !== id);
    onSavePresets(next);
    if (selectedId === id) selectPreset(next[0]);
  };

  const totalTarget =
    activePreset.mode === 'stopwatch'
      ? 0
      : Math.max(1, (phase === 'focus' ? activePreset.durationMinutes : activePreset.breakMinutes) * 60);
  const pct = totalTarget > 0 ? Math.min(100, Math.round(((totalTarget - secondsLeft) / totalTarget) * 100)) : 0;
  const totalLoggedMinutes = Math.round(sessions.reduce((acc, s) => acc + s.durationSeconds, 0) / 60);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#524F49] max-w-2xl">
          Countdown, stopwatch, Pomodoro, and custom intervals — every completed block logs to your real focus history.
        </p>
        <button
          type="button"
          onClick={() => setShowNewForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#181715] text-white text-xs font-semibold cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> New timer preset
        </button>
      </div>

      {/* Live timer stage */}
      <div className="fa-surface border p-6 sm:p-8 text-center space-y-5">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#524F49]">
          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: activePreset.color }} />
          {activePreset.name} · {activePreset.mode}
          {(activePreset.mode === 'pomodoro' || activePreset.mode === 'interval') && (
            <span>· Round {round}/{activePreset.repetitions} ({phase})</span>
          )}
        </div>

        <div
          className="font-display fa-metric-num text-6xl sm:text-7xl font-bold tracking-tight"
          style={{ color: activePreset.color }}
        >
          {activePreset.mode === 'stopwatch'
            ? formatTimerClock(elapsedSeconds)
            : formatTimerClock(secondsLeft)}
        </div>

        {activePreset.mode !== 'stopwatch' && (
          <div className="max-w-sm mx-auto h-2 rounded-full bg-[#ECE6DB] overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${pct}%`, backgroundColor: activePreset.color }}
            />
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#181715] text-white text-sm font-semibold cursor-pointer"
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {running ? 'Pause' : 'Start'}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#CFC6B6] bg-white text-sm font-medium cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" /> Reset
          </button>
          {activePreset.mode === 'stopwatch' && elapsedSeconds >= 5 && (
            <button
              type="button"
              onClick={handleLogStopwatch}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#2B5939] text-white text-sm font-semibold cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" /> Save session
            </button>
          )}
        </div>

        <div className="flex items-center justify-center gap-4 text-xs text-[#6D6961]">
          <span className="inline-flex items-center gap-1">
            {activePreset.soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            {activePreset.soundEnabled ? 'Chime on' : 'Muted'}
          </span>
          <span className="inline-flex items-center gap-1">
            <Bell className="w-3.5 h-3.5" />
            {activePreset.notifyEnabled ? 'Alerts on' : 'Alerts off'}
          </span>
          {activePreset.linkedGoalId && (
            <span>
              Linked: {goals.find((g) => g.id === activePreset.linkedGoalId)?.title ?? 'Goal'}
            </span>
          )}
        </div>

        {statusNote && (
          <p className="text-xs font-medium text-[#275435] bg-[#E4F0E6] inline-block px-3.5 py-1.5 rounded-full">
            {statusNote}
          </p>
        )}
      </div>

      {/* Create preset drawer */}
      {showNewForm && (
        <div className="fa-surface border p-5 space-y-4">
          <h3 className="font-display text-base font-bold">Create Custom Timer Preset</h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <input
              type="text"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              placeholder="Name (e.g. Morning Writing)"
              className="px-3 py-2 text-sm rounded-xl border border-[#CFC6B6] bg-white"
            />
            <select
              value={draftMode}
              onChange={(e) => setDraftMode(e.target.value as TimerMode)}
              className="px-3 py-2 text-sm rounded-xl border border-[#CFC6B6] bg-white"
            >
              <option value="countdown">Countdown</option>
              <option value="pomodoro">Pomodoro</option>
              <option value="interval">Custom Interval</option>
              <option value="stopwatch">Stopwatch</option>
            </select>
            <select
              value={draftGoalId}
              onChange={(e) => setDraftGoalId(e.target.value)}
              className="px-3 py-2 text-sm rounded-xl border border-[#CFC6B6] bg-white"
            >
              <option value="">No linked goal</option>
              {goals.filter((g) => g.status === 'active').map((g) => (
                <option key={g.id} value={g.id}>{g.title}</option>
              ))}
            </select>
            {draftMode !== 'stopwatch' && (
              <>
                <label className="text-xs text-[#524F49] space-y-1">
                  <span>Focus minutes</span>
                  <input type="number" min={1} max={240} value={draftDuration} onChange={(e) => setDraftDuration(Number(e.target.value))} className="w-full px-3 py-2 text-sm rounded-xl border border-[#CFC6B6] bg-white" />
                </label>
                <label className="text-xs text-[#524F49] space-y-1">
                  <span>Break minutes</span>
                  <input type="number" min={0} max={60} value={draftBreak} onChange={(e) => setDraftBreak(Number(e.target.value))} className="w-full px-3 py-2 text-sm rounded-xl border border-[#CFC6B6] bg-white" />
                </label>
                <label className="text-xs text-[#524F49] space-y-1">
                  <span>Repetitions</span>
                  <input type="number" min={1} max={12} value={draftReps} onChange={(e) => setDraftReps(Number(e.target.value))} className="w-full px-3 py-2 text-sm rounded-xl border border-[#CFC6B6] bg-white" />
                </label>
                <label className="text-xs text-[#524F49] space-y-1">
                  <span>Long break (min)</span>
                  <input type="number" min={0} max={90} value={draftLongBreak} onChange={(e) => setDraftLongBreak(Number(e.target.value))} className="w-full px-3 py-2 text-sm rounded-xl border border-[#CFC6B6] bg-white" />
                </label>
              </>
            )}
            <label className="text-xs text-[#524F49] space-y-1">
              <span>Accent color</span>
              <input type="color" value={draftColor} onChange={(e) => setDraftColor(e.target.value)} className="w-full h-9 rounded-xl border border-[#CFC6B6] bg-white p-1" />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-[#524F49]">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={draftSound} onChange={(e) => setDraftSound(e.target.checked)} />
              Completion chime
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={draftNotify} onChange={(e) => setDraftNotify(e.target.checked)} />
              Browser notification
            </label>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={handleCreatePreset} className="px-4 py-2 rounded-xl bg-[#181715] text-white text-xs font-semibold cursor-pointer">
              Save preset
            </button>
            <button type="button" onClick={() => setShowNewForm(false)} className="px-4 py-2 rounded-xl border border-[#CFC6B6] bg-white text-xs font-medium cursor-pointer">
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Preset library */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {pool.map((preset) => {
          const isSelected = preset.id === activePreset.id;
          return (
            <div
              key={preset.id}
              className={`fa-surface border p-4 flex items-start justify-between gap-2 transition-all ${
                isSelected ? 'border-[#181715] ring-1 ring-[#181715]/15' : ''
              }`}
            >
              <button
                type="button"
                onClick={() => selectPreset(preset)}
                className="text-left flex-1 cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: preset.color }} />
                  <span className="font-display font-bold text-sm">{preset.name}</span>
                </div>
                <p className="text-xs text-[#6D6961] mt-1 capitalize">
                  {preset.mode === 'stopwatch'
                    ? 'Open elapsed timer'
                    : `${preset.durationMinutes}m focus${preset.breakMinutes ? ` · ${preset.breakMinutes}m break` : ''} · ${preset.mode}`}
                </p>
              </button>
              {pool.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleDeletePreset(preset.id)}
                  className="p-1.5 text-[#6D6961] hover:text-[#A63A32] cursor-pointer"
                  aria-label={`Delete ${preset.name}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Real Focus History Log */}
      <section className="fa-surface border p-5 sm:p-6 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#524F49]" />
            <h3 className="font-display text-lg font-bold">Focus Session History</h3>
          </div>
          <span className="text-xs font-semibold text-[#524F49] fa-metric-num">
            {sessions.length} logged · {totalLoggedMinutes} min total
          </span>
        </div>
        {sessions.length === 0 ? (
          <p className="text-sm text-[#6D6961] py-3">
            No completed focus sessions recorded yet. Finish a countdown or save a stopwatch run to start your real history.
          </p>
        ) : (
          <div className="divide-y divide-[#ECE6DB]">
            {sessions.slice(0, 12).map((s) => (
              <div key={s.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                <div>
                  <p className="font-semibold text-[#181715]">{s.presetName}</p>
                  <p className="text-xs text-[#6D6961] capitalize">
                    {s.mode} · {new Date(s.completedAt).toLocaleString()}
                  </p>
                </div>
                <span className="fa-metric-num font-bold text-[#275435]">
                  {formatTimerClock(s.durationSeconds)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
