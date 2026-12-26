import { useEffect, useMemo, useState } from 'react';
import { RotateCcw, Trophy } from 'lucide-react';
import { GameKey, GameScoreRecord } from '../types/founder';
import { ExtraGamePlayer } from './ExtraGames';
import {
  createMemoryDeck,
  generatePatternSequence,
  MemoryCard,
  scoreMemoryMatch,
} from '../utils/insightsLogic';

interface GamesViewProps {
  scores: GameScoreRecord[];
  onSaveScore: (payload: { gameKey: GameKey; score: number; durationSeconds: number }) => Promise<void>;
}

const PAD_COLORS = [
  { id: 0, label: 'Lavender', idle: 'bg-[#ECE8F8] border-[#C9BFE6]', active: 'bg-[#4F4186] border-[#4F4186] text-white' },
  { id: 1, label: 'Blue', idle: 'bg-[#E6EFF8] border-[#B4CCE4]', active: 'bg-[#2C5178] border-[#2C5178] text-white' },
  { id: 2, label: 'Sage', idle: 'bg-[#E6F0E8] border-[#B8D2BE]', active: 'bg-[#2D583A] border-[#2D583A] text-white' },
  { id: 3, label: 'Sand', idle: 'bg-[#F4ECDD] border-[#E0CEAE]', active: 'bg-[#8C6D3B] border-[#8C6D3B] text-white' },
];

const ALL_GAMES: { key: GameKey; title: string; tag: string; difficulty: string }[] = [
  { key: 'memory_match', title: 'Memory Matrix', tag: 'Recall', difficulty: 'Easy' },
  { key: 'pattern_recognition', title: 'Pattern Detective', tag: 'Sequence', difficulty: 'Medium' },
  { key: 'logic_grid', title: 'Logic Grid', tag: 'Deduction', difficulty: 'Medium' },
  { key: 'code_breaker', title: 'Code Breaker', tag: 'Signals', difficulty: 'Hard' },
  { key: 'speed_typing', title: 'Speed Typing', tag: 'Velocity', difficulty: 'Easy' },
  { key: 'word_association', title: 'Word Association', tag: 'Concepts', difficulty: 'Easy' },
  { key: 'focus_quest', title: 'Focus Quest', tag: 'Attention', difficulty: 'Medium' },
  { key: 'decision_simulator', title: 'Decision Simulator', tag: 'Judgment', difficulty: 'Medium' },
  { key: 'startup_architect', title: 'Startup Architect', tag: 'Strategy', difficulty: 'Hard' },
  { key: 'idea_machine', title: 'Idea Machine', tag: 'Creative', difficulty: 'Open' },
];

export function GamesView({ scores, onSaveScore }: GamesViewProps) {
  const [selectedGame, setSelectedGame] = useState<GameKey>('memory_match');

  const statsByGame = useMemo(() => {
    const map: Record<string, { best: number; plays: number }> = {};
    for (const g of ALL_GAMES) {
      map[g.key] = { best: 0, plays: 0 };
    }
    for (const s of scores) {
      if (!map[s.gameKey]) map[s.gameKey] = { best: 0, plays: 0 };
      map[s.gameKey].plays += 1;
      if (s.score > map[s.gameKey].best) map[s.gameKey].best = s.score;
    }
    return map;
  }, [scores]);

  const bestScores = {
    memory_match: statsByGame.memory_match?.best ?? 0,
    pattern_recognition: statsByGame.pattern_recognition?.best ?? 0,
  };

  // ---------------- Memory Match state ----------------
  const [deck, setDeck] = useState<MemoryCard[]>(() => createMemoryDeck(101));
  const [flippedIds, setFlippedIds] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [memStartedAt, setMemStartedAt] = useState<number | null>(null);
  const [memElapsed, setMemElapsed] = useState(0);
  const [memFinishedScore, setMemFinishedScore] = useState<number | null>(null);
  const [memLocked, setMemLocked] = useState(false);

  const memCompleted = useMemo(() => deck.every((c) => c.matched), [deck]);

  useEffect(() => {
    if (!memStartedAt || memCompleted) return;
    const timer = window.setInterval(() => {
      setMemElapsed(Math.floor((Date.now() - memStartedAt) / 1000));
    }, 500);
    return () => window.clearInterval(timer);
  }, [memStartedAt, memCompleted]);

  function resetMemory() {
    setDeck(createMemoryDeck(Date.now()));
    setFlippedIds([]);
    setMoves(0);
    setMemStartedAt(null);
    setMemElapsed(0);
    setMemFinishedScore(null);
    setMemLocked(false);
  }

  function handleFlipCard(card: MemoryCard) {
    if (memLocked || card.flipped || card.matched || flippedIds.includes(card.id)) return;
    const started = memStartedAt ?? Date.now();
    if (!memStartedAt) setMemStartedAt(started);

    const nextDeck = deck.map((c) => (c.id === card.id ? { ...c, flipped: true } : c));
    const nextFlipped = [...flippedIds, card.id];
    setDeck(nextDeck);
    setFlippedIds(nextFlipped);

    if (nextFlipped.length === 2) {
      const nextMoves = moves + 1;
      setMoves(nextMoves);
      const first = nextDeck.find((c) => c.id === nextFlipped[0]);
      const second = nextDeck.find((c) => c.id === nextFlipped[1]);
      if (first && second && first.pairKey === second.pairKey) {
        const matchedDeck = nextDeck.map((c) =>
          c.pairKey === first.pairKey ? { ...c, matched: true, flipped: true } : c
        );
        setDeck(matchedDeck);
        setFlippedIds([]);
        if (matchedDeck.every((c) => c.matched)) {
          const secs = Math.max(1, Math.floor((Date.now() - started) / 1000));
          const finalScore = scoreMemoryMatch(nextMoves, secs);
          setMemElapsed(secs);
          setMemFinishedScore(finalScore);
          onSaveScore({ gameKey: 'memory_match', score: finalScore, durationSeconds: secs }).catch(() => {});
        }
      } else {
        setMemLocked(true);
        window.setTimeout(() => {
          setDeck((curr) =>
            curr.map((c) =>
              nextFlipped.includes(c.id) && !c.matched ? { ...c, flipped: false } : c
            )
          );
          setFlippedIds([]);
          setMemLocked(false);
        }, 650);
      }
    }
  }

  // ---------------- Pattern Recognition state ----------------
  const [patPhase, setPatPhase] = useState<'idle' | 'showing' | 'input' | 'gameover'>('idle');
  const [sequence, setSequence] = useState<number[]>([]);
  const [userInput, setUserInput] = useState<number[]>([]);
  const [activePad, setActivePad] = useState<number | null>(null);
  const [patScore, setPatScore] = useState(0);
  const [patStart, setPatStart] = useState<number | null>(null);

  function playSequence(seq: number[]) {
    setPatPhase('showing');
    setUserInput([]);
    seq.forEach((padId, index) => {
      window.setTimeout(() => {
        setActivePad(padId);
        window.setTimeout(() => setActivePad(null), 320);
      }, 450 + index * 560);
    });
    window.setTimeout(() => {
      setPatPhase('input');
    }, 450 + seq.length * 560);
  }

  function startPatternGame() {
    const firstSeq = generatePatternSequence(2, Date.now());
    setSequence(firstSeq);
    setPatScore(0);
    setPatStart(Date.now());
    playSequence(firstSeq);
  }

  function handlePadPress(padId: number) {
    if (patPhase !== 'input') return;
    setActivePad(padId);
    window.setTimeout(() => setActivePad(null), 180);

    const nextInput = [...userInput, padId];
    const stepIndex = nextInput.length - 1;
    if (sequence[stepIndex] !== padId) {
      setPatPhase('gameover');
      const secs = patStart ? Math.max(1, Math.floor((Date.now() - patStart) / 1000)) : 0;
      if (patScore > 0) {
        onSaveScore({ gameKey: 'pattern_recognition', score: patScore, durationSeconds: secs }).catch(() => {});
      }
      return;
    }

    setUserInput(nextInput);
    if (nextInput.length === sequence.length) {
      const nextScore = sequence.length * 100;
      setPatScore(nextScore);
      const nextSeq = [...sequence, Math.floor(Math.random() * 4)];
      setSequence(nextSeq);
      window.setTimeout(() => playSequence(nextSeq), 450);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6D6961]">
          Thinking &amp; Strategy Arcade · 10 Games
        </p>
        <p className="text-xs text-[#524F49] mt-1">
          Short calm brain breaks with personal bests — zero gambling, zero purchases. Total runs logged: {scores.length}.
        </p>
      </div>

      {/* 10-Game Selector Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2" role="tablist" aria-label="Select game">
        {ALL_GAMES.map((g) => {
          const active = selectedGame === g.key;
          const st = statsByGame[g.key] ?? { best: 0, plays: 0 };
          return (
            <button
              key={g.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedGame(g.key)}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                active
                  ? 'bg-[#181715] text-white border-[#181715]'
                  : 'fa-surface border-[#E2DBCF] text-[#181715] hover:border-[#CFC6B6]'
              }`}
            >
              <div className="flex items-center justify-between gap-1 text-[10px] uppercase tracking-wider opacity-75">
                <span>{g.tag}</span>
                <span>{g.difficulty}</span>
              </div>
              <p className="font-display font-bold text-xs sm:text-sm mt-1 truncate">{g.title}</p>
              <p className="text-[10px] mt-1 fa-metric-num opacity-80">
                Best: {st.best} · {st.plays}x
              </p>
            </button>
          );
        })}
      </div>

      {selectedGame !== 'memory_match' && selectedGame !== 'pattern_recognition' ? (
        <ExtraGamePlayer
          gameKey={selectedGame}
          bestScore={statsByGame[selectedGame]?.best ?? 0}
          onFinish={(score, durationSeconds) => {
            onSaveScore({ gameKey: selectedGame, score, durationSeconds }).catch(() => {});
          }}
        />
      ) : selectedGame === 'memory_match' ? (
        <section className="bg-white rounded-3xl border border-[#E6E2D9] p-5 sm:p-7 space-y-5 max-w-2xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#1A1A1A]">Memory Match</h2>
              <p className="text-xs text-[#6E6D68] tabular-nums mt-0.5">
                Moves: {moves} · Time: {memElapsed}s · Personal best: {bestScores.memory_match}
              </p>
            </div>
            <button
              type="button"
              onClick={resetMemory}
              className="min-h-[40px] px-3.5 rounded-xl border border-[#DDD8CE] hover:bg-[#FAF8F4] text-xs font-medium flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Restart</span>
            </button>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 sm:gap-3">
            {deck.map((card) => {
              const revealed = card.flipped || card.matched;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => handleFlipCard(card)}
                  aria-label={revealed ? `Card ${card.symbol}` : 'Hidden memory card'}
                  className={`min-h-[76px] sm:min-h-[88px] rounded-2xl border text-sm font-display font-semibold transition-all ${
                    card.matched
                      ? 'bg-[#E6F0E8] border-[#9EC0A7] text-[#2D583A]'
                      : revealed
                        ? 'bg-[#ECE8F8] border-[#B9AEDB] text-[#4F4186]'
                        : 'bg-[#FAF8F4] border-[#E6E2D9] text-[#A29E95] hover:border-[#CBC5B8]'
                  }`}
                >
                  {revealed ? card.symbol : '·'}
                </button>
              );
            })}
          </div>

          {memFinishedScore !== null && (
            <div
              role="status"
              className="rounded-2xl bg-[#E6F0E8] border border-[#C3DAC8] p-4 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2 text-sm text-[#2D583A] font-medium">
                <Trophy className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="tabular-nums">
                  Cleared in {moves} moves ({memElapsed}s) · Score {memFinishedScore}
                </span>
              </div>
              <button
                type="button"
                onClick={resetMemory}
                className="text-xs font-semibold text-[#2D583A] underline underline-offset-4 whitespace-nowrap"
              >
                Play again
              </button>
            </div>
          )}
        </section>
      ) : (
        <section className="bg-white rounded-3xl border border-[#E6E2D9] p-5 sm:p-7 space-y-5 max-w-xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#1A1A1A]">
                Pattern Recognition
              </h2>
              <p className="text-xs text-[#6E6D68] tabular-nums mt-0.5">
                Score: {patScore} · Best: {bestScores.pattern_recognition}
              </p>
            </div>
            <button
              type="button"
              onClick={startPatternGame}
              className="min-h-[40px] px-4 rounded-xl bg-[#1A1A1A] hover:bg-[#30302E] text-white text-xs font-medium"
            >
              {patPhase === 'idle' ? 'Start round' : 'Play again'}
            </button>
          </div>

          <p className="text-sm text-[#575652]">
            {patPhase === 'idle' && 'Watch the calm sequence light up, then tap the tiles in the same order.'}
            {patPhase === 'showing' && 'Watch carefully...'}
            {patPhase === 'input' && `Your turn (${userInput.length}/${sequence.length})`}
            {patPhase === 'gameover' && `Round complete. Final score: ${patScore}.`}
          </p>

          <div className="grid grid-cols-2 gap-3">
            {PAD_COLORS.map((pad) => {
              const isLit = activePad === pad.id;
              return (
                <button
                  key={pad.id}
                  type="button"
                  disabled={patPhase !== 'input'}
                  onClick={() => handlePadPress(pad.id)}
                  className={`min-h-[108px] rounded-3xl border text-sm font-medium transition-all active:scale-[0.98] disabled:cursor-default ${
                    isLit ? pad.active : pad.idle
                  }`}
                >
                  {pad.label}
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
