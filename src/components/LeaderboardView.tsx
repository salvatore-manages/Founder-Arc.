import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Trophy,
} from 'lucide-react';
import {
  fetchLeaderboard,
  fetchMyDiveData,
  fetchMyLeaderboardEvents,
  refreshMyLeaderboardScore,
  saveMyPublicProfile,
} from '../lib/diveService';
import {
  FounderProject,
  LeaderboardEntry,
  LeaderboardEvent,
  LeaderboardPeriod,
  PublicProfile,
} from '../types/dive';
import { StorageMode, WorkspaceData } from '../types/founder';
import { computeBalancedLeaderboardScore } from '../utils/diveLogic';

interface LeaderboardViewProps {
  storageMode: StorageMode;
  workspace: WorkspaceData;
  onOpenMyProfile: () => void;
  onNotify: (msg: string) => void;
}

const PERIOD_TABS: { id: LeaderboardPeriod; label: string }[] = [
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'all_time', label: 'All-time' },
];

export function LeaderboardView({
  storageMode,
  workspace,
  onOpenMyProfile,
  onNotify,
}: LeaderboardViewProps) {
  const [period, setPeriod] = useState<LeaderboardPeriod>('weekly');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [events, setEvents] = useState<LeaderboardEvent[]>([]);
  const [myProfile, setMyProfile] = useState<PublicProfile | null>(null);
  const [myProjects, setMyProjects] = useState<FounderProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [schemaReady, setSchemaReady] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    const [boardRes, mineRes, evRes] = await Promise.all([
      fetchLeaderboard(period),
      fetchMyDiveData(storageMode, workspace.profile.id, workspace.profile.fullName, workspace.profile.email),
      fetchMyLeaderboardEvents(storageMode, workspace.profile.id),
    ]);
    setSchemaReady(boardRes.schemaReady && mineRes.schemaReady);
    if (boardRes.error) setErrorMsg(boardRes.error);
    setEntries(boardRes.data);
    setMyProfile(mineRes.data.profile);
    setMyProjects(mineRes.data.projects);
    setEvents(evRes.data);
    setLoading(false);
  }, [period, storageMode, workspace.profile.id, workspace.profile.fullName, workspace.profile.email]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const personalPreview = useMemo(
    () =>
      computeBalancedLeaderboardScore({
        activities: workspace.activities,
        goals: workspace.goals,
        achievements: workspace.achievements,
        projects: myProjects,
        totalMealsFed: workspace.preferences.companion?.totalMealsFed ?? 0,
        period,
      }),
    [workspace.activities, workspace.goals, workspace.achievements, myProjects, workspace.preferences.companion?.totalMealsFed, period]
  );

  const myRankIndex = entries.findIndex((e) => e.userId === workspace.profile.id);

  const handleRecalculate = async () => {
    setRefreshing(true);
    setErrorMsg(null);
    const res = await refreshMyLeaderboardScore(storageMode);
    setRefreshing(false);
    setSchemaReady(res.schemaReady);
    if (!res.ok) {
      onNotify(
        res.schemaReady
          ? res.error ?? 'Could not recalculate score right now.'
          : 'Trusted score sync awaits the DIVE SQL migration in FOUNDO.'
      );
      return;
    }
    onNotify('Balanced score recalculated from your real records.');
    loadData();
  };

  const handleToggleOptIn = async () => {
    if (!myProfile) return;
    const nextOptIn = !myProfile.leaderboardOptIn;
    const updated: PublicProfile = { ...myProfile, leaderboardOptIn: nextOptIn };
    const res = await saveMyPublicProfile(storageMode, updated, myProjects);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Could not update leaderboard preference.');
      return;
    }
    setMyProfile(res.profile);
    onNotify(nextOptIn ? 'Opted in to public rankings (requires Public profile).' : 'Opted out of public rankings.');
    loadData();
  };

  const formatEventLabel = (type: LeaderboardEvent['eventType']) => {
    switch (type) {
      case 'consistency_day': return 'Steady active day';
      case 'goal_completed': return 'Completed goal';
      case 'learning_milestone': return 'Learning milestone';
      case 'project_milestone': return 'Public project milestone';
      case 'achievement_earned': return 'Achievement recorded';
      case 'companion_care': return 'Companion care';
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#181715]/10 pb-5">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#6D6960]">
            <Trophy className="w-3.5 h-3.5 text-[#E8835A]" aria-hidden="true" />
            <span>Balanced Progress Rankings</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#181715]">
            Leaderboard
          </h1>
          <p className="text-sm text-[#524F49] max-w-xl">
            Optional rankings celebrating steady progress, learning, and shipped milestones — rest days are never penalized and task spam is capped.
          </p>
        </div>

        <button
          type="button"
          disabled={refreshing}
          onClick={handleRecalculate}
          className="self-start sm:self-auto inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#181715] hover:bg-[#2F2D29] text-[#FBF8F1] text-xs sm:text-sm font-medium disabled:opacity-60"
        >
          {refreshing ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          <span>Refresh my score</span>
        </button>
      </header>

      {/* Period Tabs + Opt-In Control */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Leaderboard timeframe" className="inline-flex p-1 rounded-xl bg-[#EFEAE0]">
          {PERIOD_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={period === t.id}
              onClick={() => setPeriod(t.id)}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                period === t.id ? 'bg-white text-[#181715] shadow-xs' : 'text-[#6D6960] hover:text-[#181715]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <label className="inline-flex items-center gap-2.5 rounded-xl border border-[#E2DBCF] bg-white px-3.5 py-2 cursor-pointer text-xs font-medium text-[#181715]">
          <input
            type="checkbox"
            checked={Boolean(myProfile?.leaderboardOptIn)}
            onChange={handleToggleOptIn}
            className="w-4 h-4 accent-[#181715]"
          />
          <span>Participate publicly</span>
        </label>
      </div>

      {!schemaReady && (
        <div className="rounded-2xl bg-[#FBF6E8] border border-[#E6D7A8] px-4 py-3 text-xs text-[#5E4A16]">
          Public rankings will go live once the DIVE database update is applied. Below is your real score preview calculated strictly from your own records — no placeholder ranks are shown.
        </div>
      )}

      {errorMsg && (
        <div role="alert" className="rounded-2xl bg-[#FBF2F0] border border-[#E7C6BF] px-4 py-3 text-sm text-[#7A2E20]">
          {errorMsg}
        </div>
      )}

      {/* Personal Rank & Transparent Breakdown */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 fa-surface border p-5 sm:p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Your Standing</h2>
            <span className="font-mono text-xs text-[#6D6960] capitalize">{period.replace('_', ' ')}</span>
          </div>
          <div className="flex items-baseline gap-4">
            <div>
              <p className="font-display fa-metric-num text-4xl font-bold text-[#181715]">
                {myRankIndex >= 0 ? `#${myRankIndex + 1}` : '—'}
              </p>
              <p className="text-xs text-[#6D6960]">
                {myProfile?.leaderboardOptIn && myProfile.visibility === 'public'
                  ? 'Public rank'
                  : 'Private preview'}
              </p>
            </div>
            <div className="pl-4 border-l border-[#E2DBCF]">
              <p className="font-display fa-metric-num text-4xl font-bold text-[#4B3E7F]">
                {personalPreview.total}
              </p>
              <p className="text-xs text-[#6D6960]">Balanced points</p>
            </div>
          </div>
          {myProfile?.visibility !== 'public' && (
            <button
              type="button"
              onClick={onOpenMyProfile}
              className="text-xs font-medium text-[#284D74] hover:underline"
            >
              Set profile to Public in My Profile to join rankings →
            </button>
          )}
        </div>

        <div className="lg:col-span-7 fa-surface border p-5 sm:p-6 space-y-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#1F4229]" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold">Fair Scoring Breakdown</h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
            {[
              { label: 'Consistency', val: personalPreview.consistency, note: '10 pts/day (cap 50/wk)' },
              { label: 'Goals', val: personalPreview.goals, note: '25 pts/goal (cap 100/wk)' },
              { label: 'Learning', val: personalPreview.learning, note: '15 pts/day (cap 60/wk)' },
              { label: 'Projects', val: personalPreview.projects, note: 'Public milestones' },
              { label: 'Achievements', val: personalPreview.achievements, note: '20 pts each' },
              { label: 'Companion care', val: personalPreview.companion, note: '5 pts/meal (cap 15/wk)' },
            ].map((item) => (
              <div key={item.label} className="rounded-xl bg-[#FBF8F1] border border-[#E6DFD3] p-3">
                <p className="text-[#6D6960]">{item.label}</p>
                <p className="font-display fa-metric-num text-xl font-bold text-[#181715] mt-0.5">{item.val}</p>
                <p className="text-[10px] text-[#8C867C] mt-0.5">{item.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Public Rankings Table */}
      <section className="fa-surface border overflow-hidden">
        <div className="px-5 py-4 border-b border-[#181715]/8 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Community Standings</h2>
          <span className="font-mono text-xs text-[#6D6960]">{entries.length} opted in</span>
        </div>

        {loading ? (
          <div className="p-10 flex items-center justify-center gap-2 text-[#6D6960] text-sm">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading standings…
          </div>
        ) : entries.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Award className="w-7 h-7 text-[#9C968B] mx-auto" aria-hidden="true" />
            <p className="font-display text-base font-bold text-[#181715]">No public rankings yet</p>
            <p className="text-xs sm:text-sm text-[#6D6960] max-w-md mx-auto">
              Only founders with a Public profile and explicit leaderboard opt-in appear here. Rankings are computed server-side to prevent duplicate or spoofed points.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#ECE6DB]">
            {entries.map((entry, idx) => {
              const isMe = entry.userId === workspace.profile.id;
              return (
                <div
                  key={entry.id}
                  className={`px-5 py-3.5 flex items-center justify-between gap-4 ${
                    isMe ? 'bg-[#F3EEFA]/60' : ''
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-sm font-bold text-[#6D6960] w-7 shrink-0">
                      #{idx + 1}
                    </span>
                    <div className="w-9 h-9 rounded-xl bg-[#181715] text-white font-display font-bold text-sm flex items-center justify-center overflow-hidden shrink-0">
                      {entry.avatarUrl ? (
                        <img src={entry.avatarUrl} alt={entry.displayName} loading="lazy" className="w-full h-full object-cover" />
                      ) : (
                        entry.displayName.slice(0, 1).toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-[#181715] truncate">
                        {entry.displayName} {isMe && <span className="text-xs text-[#4B3E7F]">(You)</span>}
                      </p>
                      <p className="font-mono text-[11px] text-[#6D6960] truncate">@{entry.username}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-display fa-metric-num text-lg font-bold text-[#181715]">{entry.score}</p>
                    <p className="text-[10px] text-[#6D6960]">pts</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Verified Points History Ledger */}
      <section className="fa-surface border p-5 sm:p-6 space-y-3">
        <h2 className="font-display text-lg font-bold">Points History</h2>
        {events.length === 0 ? (
          <p className="text-sm text-[#6D6960]">
            No validated server scoring events logged yet. Tap <strong>Refresh my score</strong> after completing activities or milestones once DIVE tables are active.
          </p>
        ) : (
          <div className="divide-y divide-[#ECE6DB]">
            {events.map((ev) => (
              <div key={ev.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                <div>
                  <p className="font-medium text-[#181715]">{formatEventLabel(ev.eventType)}</p>
                  <p className="text-[11px] text-[#6D6960] font-mono">
                    {ev.sourceReference} · {new Date(ev.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <span className="font-mono text-xs font-bold text-[#1F4229]">+{ev.points} pts</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
