import React, { useEffect, useMemo, useState } from 'react';
import { Check, RefreshCw, Sparkles, Trophy } from 'lucide-react';
import { GameKey } from '../types/founder';

interface ExtraGameProps {
  gameKey: Exclude<GameKey, 'memory_match' | 'pattern_recognition'>;
  bestScore: number;
  onFinish: (score: number, durationSeconds: number) => void;
}

const TYPING_PROMPTS = [
  'Ship small reliable increments every week and talk to real users early.',
  'Clarity beats cleverness when building products people return to daily.',
  'Measure what actually matters and keep your daily focus queue short.',
  'Great founders turn messy customer notes into calm, durable systems.',
];

const WORD_LINKS: { clue: string; options: string[]; answer: string }[] = [
  { clue: 'Backlog → Sprint → ___', options: ['Release', 'Invoice', 'Server', 'Font'], answer: 'Release' },
  { clue: 'Hypothesis → Test → ___', options: ['Evidence', 'Banner', 'Logo', 'Cable'], answer: 'Evidence' },
  { clue: 'Hook → Demo → ___', options: ['CTA', 'Database', 'Router', 'Audit'], answer: 'CTA' },
  { clue: 'Trigger → Filter → ___', options: ['Action', 'Margin', 'Color', 'Slide'], answer: 'Action' },
  { clue: 'Draft → Critique → ___', options: ['Polish', 'Firewall', 'Budget', 'Queue'], answer: 'Polish' },
  { clue: 'User → Interview → ___', options: ['Insight', 'Sprite', 'Kernel', 'Proxy'], answer: 'Insight' },
];

const DECISION_SCENARIOS = [
  {
    prompt: 'Three early users ask for different features before your first launch.',
    choices: [
      { label: 'Interview all three to find the shared root problem', pts: 100, note: 'Strong product judgment — solve the underlying bottleneck once.' },
      { label: 'Build all three simultaneously this week', pts: 30, note: 'Scope sprawl delays validation and increases bugs.' },
      { label: 'Ignore feedback and ship your original deck', pts: 20, note: 'Risky — early adopters reveal real friction.' },
    ],
  },
  {
    prompt: 'Your landing page has traffic, yet zero waitlist sign-ups.',
    choices: [
      { label: 'Buy more paid ads right away', pts: 15, note: 'Scaling traffic into a leaky page wastes budget.' },
      { label: 'Rewrite the headline around one concrete outcome & test', pts: 100, note: 'Fix positioning and clarity before spending on reach.' },
      { label: 'Add a full dark-mode settings page first', pts: 35, note: 'Polish helps later, not before problem-solution fit.' },
    ],
  },
  {
    prompt: 'You have 90 uninterrupted minutes left today.',
    choices: [
      { label: 'Ship the single riskiest user flow end-to-end', pts: 100, note: 'High-leverage progress that creates real learning.' },
      { label: 'Reorganize folders and tweak logo colors', pts: 35, note: 'Feels productive, rarely moves the arc.' },
      { label: 'Check five social feeds for inspiration', pts: 15, note: 'Easy drift — protect deep focus blocks.' },
    ],
  },
];

const IDEA_DOMAINS = ['Solo Creators', 'Local Cafes', 'Students', 'Indie Devs', 'Small Clinics', 'Designers'];
const IDEA_PAINS = ['forget follow-ups', 'repeat manual exports', 'lose research links', 'struggle with pricing', 'miss handoff context'];
const IDEA_FORMATS = ['micro-automation', 'one-page web tool', 'mobile companion', 'smart template pack', 'weekly digest bot'];

export const ExtraGamePlayer: React.FC<ExtraGameProps> = ({ gameKey, bestScore, onFinish }) => {
  // ---------------- Logic Grid (3x3 binary toggle puzzle) ----------------
  const [grid, setGrid] = useState<boolean[]>(() => [true, false, false, false, true, false, false, false, false]);
  const [gridMoves, setGridMoves] = useState(0);
  const [gridWon, setGridWon] = useState(false);

  const toggleGridCell = (idx: number) => {
    if (gridWon) return;
    const r = Math.floor(idx / 3);
    const c = idx % 3;
    const next = [...grid];
    const flip = (rr: number, cc: number) => {
      if (rr >= 0 && rr < 3 && cc >= 0 && cc < 3) next[rr * 3 + cc] = !next[rr * 3 + cc];
    };
    flip(r, c);
    flip(r - 1, c);
    flip(r + 1, c);
    flip(r, c - 1);
    flip(r, c + 1);
    setGrid(next);
    const m = gridMoves + 1;
    setGridMoves(m);
    if (next.every(Boolean)) {
      setGridWon(true);
      onFinish(Math.max(100, 600 - m * 25), Math.max(5, m * 3));
    }
  };

  // ---------------- Code Breaker (4-digit Mastermind) ----------------
  const [secret, setSecret] = useState<string>(() =>
    String(Math.floor(1000 + Math.random() * 9000))
  );
  const [guess, setGuess] = useState('');
  const [attempts, setAttempts] = useState<{ code: string; exact: number; close: number }[]>([]);
  const [codeSolved, setCodeSolved] = useState(false);

  const submitCodeGuess = () => {
    const clean = guess.replace(/\D/g, '').slice(0, 4);
    if (clean.length !== 4 || codeSolved) return;
    let exact = 0;
    let close = 0;
    const sUsed = [false, false, false, false];
    const gUsed = [false, false, false, false];
    for (let i = 0; i < 4; i++) {
      if (clean[i] === secret[i]) {
        exact += 1;
        sUsed[i] = true;
        gUsed[i] = true;
      }
    }
    for (let i = 0; i < 4; i++) {
      if (gUsed[i]) continue;
      for (let j = 0; j < 4; j++) {
        if (!sUsed[j] && clean[i] === secret[j]) {
          close += 1;
          sUsed[j] = true;
          break;
        }
      }
    }
    const next = [{ code: clean, exact, close }, ...attempts];
    setAttempts(next);
    setGuess('');
    if (exact === 4) {
      setCodeSolved(true);
      onFinish(Math.max(150, 900 - next.length * 70), next.length * 8);
    }
  };

  // ---------------- Speed Typing ----------------
  const [promptIdx, setPromptIdx] = useState(0);
  const [typed, setTyped] = useState('');
  const [typeStartedAt, setTypeStartedAt] = useState<number | null>(null);
  const [typeResult, setTypeResult] = useState<{ wpm: number; acc: number } | null>(null);
  const targetText = TYPING_PROMPTS[promptIdx % TYPING_PROMPTS.length];

  const handleTypingChange = (val: string) => {
    if (typeResult) return;
    const start = typeStartedAt ?? Date.now();
    if (!typeStartedAt) setTypeStartedAt(start);
    setTyped(val);
    if (val.length >= targetText.length) {
      const secs = Math.max(1, (Date.now() - start) / 1000);
      let correct = 0;
      for (let i = 0; i < targetText.length; i++) {
        if (val[i] === targetText[i]) correct += 1;
      }
      const acc = Math.round((correct / targetText.length) * 100);
      const words = targetText.split(' ').length;
      const wpm = Math.round((words / secs) * 60);
      setTypeResult({ wpm, acc });
      onFinish(Math.round(wpm * (acc / 100) * 5), Math.round(secs));
    }
  };

  // ---------------- Word Association ----------------
  const [wordStep, setWordStep] = useState(0);
  const [wordScore, setWordScore] = useState(0);
  const [wordDone, setWordDone] = useState(false);

  const pickWord = (choice: string) => {
    if (wordDone) return;
    const cur = WORD_LINKS[wordStep];
    const earned = choice === cur.answer ? 150 : 0;
    const nextScore = wordScore + earned;
    setWordScore(nextScore);
    if (wordStep + 1 >= WORD_LINKS.length) {
      setWordDone(true);
      onFinish(nextScore, 25);
    } else {
      setWordStep((s) => s + 1);
    }
  };

  // ---------------- Focus Quest (Find ascending numbers 1..12) ----------------
  const [questNums, setQuestNums] = useState<number[]>(() =>
    Array.from({ length: 12 }, (_, i) => i + 1).sort(() => Math.random() - 0.5)
  );
  const [nextTarget, setNextTarget] = useState(1);
  const [questStart, setQuestStart] = useState<number | null>(null);
  const [questDoneSec, setQuestDoneSec] = useState<number | null>(null);

  const tapQuestNum = (n: number) => {
    if (questDoneSec !== null || n !== nextTarget) return;
    const start = questStart ?? Date.now();
    if (!questStart) setQuestStart(start);
    if (n === 12) {
      const secs = Math.max(1, Math.round((Date.now() - start) / 1000));
      setQuestDoneSec(secs);
      onFinish(Math.max(100, 1000 - secs * 22), secs);
    } else {
      setNextTarget((t) => t + 1);
    }
  };

  // ---------------- Decision Simulator ----------------
  const [decIdx, setDecIdx] = useState(0);
  const [decScore, setDecScore] = useState(0);
  const [decNote, setDecNote] = useState<string | null>(null);
  const [decDone, setDecDone] = useState(false);

  const pickDecision = (pts: number, note: string) => {
    setDecNote(note);
    const total = decScore + pts;
    setDecScore(total);
    window.setTimeout(() => {
      if (decIdx + 1 >= DECISION_SCENARIOS.length) {
        setDecDone(true);
        onFinish(total * 3, 30);
      } else {
        setDecIdx((i) => i + 1);
        setDecNote(null);
      }
    }, 900);
  };

  // ---------------- Startup Architect (Budget Allocation) ----------------
  const [alloc, setAlloc] = useState({ product: 4, users: 3, growth: 2, buffer: 1 });
  const allocSum = alloc.product + alloc.users + alloc.growth + alloc.buffer;
  const [archScored, setArchScored] = useState<number | null>(null);

  const scoreArchitect = () => {
    if (allocSum !== 10) return;
    // Reward balanced validation-first allocation
    const pts = Math.round(
      1000 -
        Math.abs(alloc.product - 4) * 110 -
        Math.abs(alloc.users - 3) * 120 -
        Math.abs(alloc.growth - 2) * 90 -
        Math.abs(alloc.buffer - 1) * 80
    );
    const clamped = Math.max(200, pts);
    setArchScored(clamped);
    onFinish(clamped, 20);
  };

  // ---------------- Idea Machine ----------------
  const [seed, setSeed] = useState(0);
  const combo = useMemo(
    () => ({
      domain: IDEA_DOMAINS[(seed * 3) % IDEA_DOMAINS.length],
      pain: IDEA_PAINS[(seed * 5 + 1) % IDEA_PAINS.length],
      format: IDEA_FORMATS[(seed * 7 + 2) % IDEA_FORMATS.length],
    }),
    [seed]
  );
  const [savedIdeas, setSavedIdeas] = useState<string[]>([]);

  useEffect(() => {
    setDecNote(null);
  }, [gameKey]);

  const cardShell = 'fa-surface border p-5 sm:p-7 space-y-5 max-w-2xl';

  if (gameKey === 'logic_grid') {
    return (
      <section className={cardShell}>
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-xl font-bold">Logic Grid</h3>
            <p className="text-xs text-[#6D6961]">Light up every tile. Tapping flips itself and neighbors. Best: {bestScore}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setGrid([true, false, false, false, true, false, false, false, false]);
              setGridMoves(0);
              setGridWon(false);
            }}
            className="px-3 py-1.5 rounded-lg border border-[#CFC6B6] bg-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
        <div className="grid grid-cols-3 gap-2.5 max-w-xs mx-auto">
          {grid.map((on, i) => (
            <button
              key={i}
              type="button"
              onClick={() => toggleGridCell(i)}
              aria-label={`Tile ${i + 1} ${on ? 'lit' : 'dim'}`}
              className={`h-20 rounded-2xl border transition-all cursor-pointer ${
                on ? 'bg-[#2B5939] border-[#2B5939] text-white' : 'bg-[#FBF8F1] border-[#CFC6B6]'
              }`}
            >
              {on ? '●' : ''}
            </button>
          ))}
        </div>
        <p className="text-xs text-center text-[#524F49] fa-metric-num">Moves: {gridMoves}</p>
        {gridWon && (
          <div className="rounded-xl bg-[#E4F0E6] text-[#275435] p-3 text-sm font-medium flex items-center gap-2">
            <Trophy className="w-4 h-4" /> Solved in {gridMoves} moves! Score saved.
          </div>
        )}
      </section>
    );
  }

  if (gameKey === 'code_breaker') {
    return (
      <section className={cardShell}>
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-xl font-bold">Code Breaker</h3>
            <p className="text-xs text-[#6D6961]">Crack the secret 4-digit pin using Exact / Close hints. Best: {bestScore}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSecret(String(Math.floor(1000 + Math.random() * 9000)));
              setAttempts([]);
              setGuess('');
              setCodeSolved(false);
            }}
            className="px-3 py-1.5 rounded-lg border border-[#CFC6B6] bg-white text-xs font-medium cursor-pointer"
          >
            New Pin
          </button>
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            inputMode="numeric"
            maxLength={4}
            value={guess}
            onChange={(e) => setGuess(e.target.value.replace(/\D/g, '').slice(0, 4))}
            placeholder="4 digits (e.g. 4281)"
            className="flex-1 px-3 py-2 rounded-xl border border-[#CFC6B6] bg-white fa-metric-num tracking-widest"
          />
          <button
            type="button"
            onClick={submitCodeGuess}
            className="px-4 py-2 rounded-xl bg-[#181715] text-white text-xs font-semibold cursor-pointer"
          >
            Check
          </button>
        </div>
        {codeSolved && (
          <div className="rounded-xl bg-[#E4F0E6] text-[#275435] p-3 text-sm font-medium">
            Cracked! The pin was {secret} ({attempts.length} tries).
          </div>
        )}
        <div className="space-y-1.5 max-h-48 overflow-y-auto">
          {attempts.map((a, i) => (
            <div key={i} className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#FBF8F1] border border-[#E2DBCF] text-xs fa-metric-num">
              <span className="font-bold tracking-widest">{a.code}</span>
              <span>{a.exact} exact · {a.close} misplaced</span>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (gameKey === 'speed_typing') {
    return (
      <section className={cardShell}>
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-xl font-bold">Speed Typing</h3>
            <p className="text-xs text-[#6D6961]">Type the founder mantra accurately. Best: {bestScore}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setPromptIdx((i) => i + 1);
              setTyped('');
              setTypeStartedAt(null);
              setTypeResult(null);
            }}
            className="px-3 py-1.5 rounded-lg border border-[#CFC6B6] bg-white text-xs font-medium cursor-pointer"
          >
            New line
          </button>
        </div>
        <p className="p-4 rounded-xl bg-[#FBF8F1] border border-[#E2DBCF] font-mono text-sm leading-relaxed">
          {targetText}
        </p>
        <input
          type="text"
          value={typed}
          onChange={(e) => handleTypingChange(e.target.value)}
          placeholder="Start typing here..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFC6B6] bg-white font-mono text-sm"
        />
        {typeResult && (
          <div className="rounded-xl bg-[#E4F0E6] text-[#275435] p-3 text-sm font-medium fa-metric-num">
            {typeResult.wpm} WPM · {typeResult.acc}% accuracy — score recorded!
          </div>
        )}
      </section>
    );
  }

  if (gameKey === 'word_association') {
    const item = WORD_LINKS[wordStep];
    return (
      <section className={cardShell}>
        <h3 className="font-display text-xl font-bold">Word Association</h3>
        <p className="text-xs text-[#6D6961]">Complete the builder mental model chain. Best: {bestScore}</p>
        {wordDone ? (
          <div className="space-y-3">
            <div className="rounded-xl bg-[#E4F0E6] text-[#275435] p-4 text-sm font-semibold">
              Finished! Score: {wordScore} / {WORD_LINKS.length * 150}
            </div>
            <button
              type="button"
              onClick={() => {
                setWordStep(0);
                setWordScore(0);
                setWordDone(false);
              }}
              className="px-4 py-2 rounded-xl bg-[#181715] text-white text-xs font-semibold cursor-pointer"
            >
              Play again
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="p-4 rounded-xl bg-[#FBF8F1] border border-[#E2DBCF] font-display text-lg font-bold text-center">
              {item.clue}
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {item.options.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => pickWord(opt)}
                  className="p-3 rounded-xl border border-[#CFC6B6] bg-white hover:bg-[#181715] hover:text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  {opt}
                </button>
              ))}
            </div>
            <p className="text-xs text-[#6D6961] fa-metric-num">Step {wordStep + 1}/{WORD_LINKS.length} · Score {wordScore}</p>
          </div>
        )}
      </section>
    );
  }

  if (gameKey === 'focus_quest') {
    return (
      <section className={cardShell}>
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-xl font-bold">Focus Quest</h3>
            <p className="text-xs text-[#6D6961]">Tap numbers 1 to 12 in order as fast as you stay calm. Best: {bestScore}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setQuestNums(Array.from({ length: 12 }, (_, i) => i + 1).sort(() => Math.random() - 0.5));
              setNextTarget(1);
              setQuestStart(null);
              setQuestDoneSec(null);
            }}
            className="px-3 py-1.5 rounded-lg border border-[#CFC6B6] bg-white text-xs font-medium cursor-pointer"
          >
            Shuffle
          </button>
        </div>
        <div className="grid grid-cols-4 gap-2.5">
          {questNums.map((n) => {
            const cleared = n < nextTarget || questDoneSec !== null;
            return (
              <button
                key={n}
                type="button"
                onClick={() => tapQuestNum(n)}
                className={`h-14 rounded-xl border font-display text-lg font-bold fa-metric-num cursor-pointer ${
                  cleared
                    ? 'bg-[#E4F0E6] border-[#92BD9B] text-[#275435]'
                    : 'bg-white border-[#CFC6B6] hover:border-[#181715]'
                }`}
              >
                {n}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-[#524F49] fa-metric-num">
          {questDoneSec !== null ? `Cleared in ${questDoneSec}s!` : `Next number: ${nextTarget}`}
        </p>
      </section>
    );
  }

  if (gameKey === 'decision_simulator') {
    const s = DECISION_SCENARIOS[decIdx];
    return (
      <section className={cardShell}>
        <h3 className="font-display text-xl font-bold">Decision Simulator</h3>
        <p className="text-xs text-[#6D6961]">Practice high-leverage founder tradeoffs. Best: {bestScore}</p>
        {decDone ? (
          <div className="space-y-3">
            <div className="rounded-xl bg-[#E4F0E6] text-[#275435] p-4 text-sm font-semibold">
              Scenario run complete! Judgment score: {decScore * 3}
            </div>
            <button
              type="button"
              onClick={() => {
                setDecIdx(0);
                setDecScore(0);
                setDecDone(false);
                setDecNote(null);
              }}
              className="px-4 py-2 rounded-xl bg-[#181715] text-white text-xs font-semibold cursor-pointer"
            >
              Play again
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="p-4 rounded-xl bg-[#FBF8F1] border border-[#E2DBCF] font-medium text-sm">{s.prompt}</p>
            <div className="space-y-2">
              {s.choices.map((ch) => (
                <button
                  key={ch.label}
                  type="button"
                  disabled={Boolean(decNote)}
                  onClick={() => pickDecision(ch.pts, ch.note)}
                  className="w-full text-left p-3.5 rounded-xl border border-[#CFC6B6] bg-white hover:border-[#181715] text-sm cursor-pointer disabled:opacity-70"
                >
                  {ch.label}
                </button>
              ))}
            </div>
            {decNote && <p className="text-xs text-[#275435] bg-[#E4F0E6] p-3 rounded-xl">{decNote}</p>}
          </div>
        )}
      </section>
    );
  }

  if (gameKey === 'startup_architect') {
    return (
      <section className={cardShell}>
        <h3 className="font-display text-xl font-bold">Startup Architect</h3>
        <p className="text-xs text-[#6D6961]">Allocate exactly 10 points across your early-stage runway. Best: {bestScore}</p>
        <div className="space-y-3">
          {([
            { k: 'product', label: 'Core Product' },
            { k: 'users', label: 'User Discovery' },
            { k: 'growth', label: 'Distribution' },
            { k: 'buffer', label: 'Learning Buffer' },
          ] as const).map(({ k, label }) => (
            <label key={k} className="block space-y-1">
              <div className="flex justify-between text-xs font-semibold">
                <span>{label}</span>
                <span className="fa-metric-num">{alloc[k]} pts</span>
              </div>
              <input
                type="range"
                min={0}
                max={10}
                value={alloc[k]}
                onChange={(e) => setAlloc((a) => ({ ...a, [k]: Number(e.target.value) }))}
                className="w-full accent-[#181715]"
              />
            </label>
          ))}
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className={`text-xs font-semibold fa-metric-num ${allocSum === 10 ? 'text-[#275435]' : 'text-[#96411C]'}`}>
            Allocated: {allocSum} / 10
          </span>
          <button
            type="button"
            disabled={allocSum !== 10}
            onClick={scoreArchitect}
            className="px-4 py-2 rounded-xl bg-[#181715] text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
          >
            Evaluate plan
          </button>
        </div>
        {archScored !== null && (
          <p className="rounded-xl bg-[#E4F0E6] text-[#275435] p-3 text-sm font-medium">
            Architecture score: {archScored} — balanced validation keeps runway healthy!
          </p>
        )}
      </section>
    );
  }

  // Idea Machine
  const line = `A ${combo.format} for ${combo.domain} who ${combo.pain}.`;
  return (
    <section className={cardShell}>
      <h3 className="font-display text-xl font-bold">Idea Machine</h3>
      <p className="text-xs text-[#6D6961]">Spin constrained startup concepts and bookmark the sparks worth testing.</p>
      <div className="p-5 rounded-2xl bg-[#FBF8F1] border border-[#E2DBCF] text-center space-y-2">
        <Sparkles className="w-5 h-5 text-[#96411C] mx-auto" />
        <p className="font-display text-lg font-bold text-[#181715]">{line}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSeed((s) => s + 1)}
          className="px-4 py-2 rounded-xl bg-[#181715] text-white text-xs font-semibold cursor-pointer"
        >
          Spin another idea
        </button>
        <button
          type="button"
          onClick={() => {
            if (!savedIdeas.includes(line)) {
              const next = [line, ...savedIdeas];
              setSavedIdeas(next);
              onFinish(next.length * 100, 10);
            }
          }}
          className="px-4 py-2 rounded-xl border border-[#CFC6B6] bg-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
        >
          <Check className="w-3.5 h-3.5" /> Save spark
        </button>
      </div>
      {savedIdeas.length > 0 && (
        <ul className="space-y-1.5 text-xs text-[#524F49] pt-2 border-t border-[#ECE6DB]">
          {savedIdeas.map((idea) => (
            <li key={idea}>· {idea}</li>
          ))}
        </ul>
      )}
    </section>
  );
};
