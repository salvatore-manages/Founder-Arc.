import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { APP_ASSETS } from '../constants/founder';
import {
  ActivityRecord,
  DashboardPreference,
  GraphGranularity,
  GraphRange,
} from '../types/founder';
import {
  buildProgressBuckets,
  getGraphGranularity,
  getRangeUnitLabel,
} from '../utils/founderLogic';
import { SafeImage } from './SafeImage';

interface HeroProgressGraphProps {
  activities: ActivityRecord[];
  range: GraphRange;
  layoutStyle: DashboardPreference;
  chartStyle?: 'bars' | 'line' | 'area';
  accentColor?: string;
  activeStreakDays: number;
  completionRateToday: number;
  onChangeRange: (range: GraphRange) => void;
  onLogFirstActivity: () => void;
}

const GRANULARITY_TABS: { id: GraphGranularity; label: string; defaultRange: GraphRange }[] = [
  { id: 'daily', label: 'Daily', defaultRange: '14d' },
  { id: 'weekly', label: 'Weekly', defaultRange: '12w' },
  { id: 'monthly', label: 'Monthly', defaultRange: '12m' },
  { id: 'yearly', label: 'Yearly', defaultRange: 'yearly' },
];

const DAILY_WINDOWS: { id: GraphRange; label: string }[] = [
  { id: '7d', label: '7D' },
  { id: '14d', label: '14D' },
  { id: '30d', label: '30D' },
];

export function HeroProgressGraph({
  activities,
  range,
  layoutStyle,
  chartStyle = 'bars',
  accentColor = '#4F4186',
  activeStreakDays,
  completionRateToday,
  onChangeRange,
  onLogFirstActivity,
}: HeroProgressGraphProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const granularity = getGraphGranularity(range);
  const unitLabel = getRangeUnitLabel(range);

  const buckets = useMemo(() => buildProgressBuckets(activities, range), [activities, range]);

  const totalCompletedInRange = buckets.reduce((sum, b) => sum + b.completedCount, 0);
  const totalPlannedInRange = buckets.reduce((sum, b) => sum + b.plannedCount, 0);
  const totalMinutesInRange = buckets.reduce((sum, b) => sum + b.totalMinutes, 0);
  const maxVal = Math.max(1, ...buckets.map((b) => Math.max(b.completedCount, b.plannedCount)));
  const hasRealActivity = totalCompletedInRange > 0 || totalPlannedInRange > 0;

  const activeBucket = hoveredIndex !== null ? buckets[hoveredIndex] : null;

  const chartW = 720;
  const chartH = 200;
  const padX = 34;
  const padTop = 20;
  const padBottom = 34;
  const plotW = chartW - padX * 2;
  const plotH = chartH - padTop - padBottom;
  const stepX = buckets.length > 1 ? plotW / (buckets.length - 1) : plotW;

  const polylinePoints = buckets
    .map((b, i) => {
      const x = buckets.length > 1 ? padX + i * stepX : padX + plotW / 2;
      const y = padTop + plotH - (b.completedCount / maxVal) * plotH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const areaPath = (() => {
    if (buckets.length === 0) return '';
    const firstX = buckets.length > 1 ? padX : padX + plotW / 2;
    const lastX = buckets.length > 1 ? padX + (buckets.length - 1) * stepX : padX + plotW / 2;
    const baseY = padTop + plotH;
    return `M ${firstX},${baseY} L ${polylinePoints.replace(/ /g, ' L ')} L ${lastX},${baseY} Z`;
  })();

  const labelStep =
    range === '30d' ? 5 : range === '14d' ? 2 : range === '12w' ? 2 : range === '12m' ? 1 : 1;

  const rangeSubtitle = (() => {
    if (range === '7d') return 'Last 7 days';
    if (range === '14d') return 'Last 14 days';
    if (range === '30d') return 'Last 30 days';
    if (range === '12w') return 'Last 12 weeks';
    if (range === '12m') return 'Last 12 months';
    return 'Year by year';
  })();

  return (
    <section
      aria-label="Activity progress graph"
      className="fa-surface border p-5 sm:p-7 space-y-5 transition-colors duration-200"
    >
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#1A1A1A]">
            Activity & Consistency
          </h2>
          {hasRealActivity ? (
            <p className="text-xs sm:text-sm text-[#575652] tabular-nums">
              <span>{rangeSubtitle}</span>
              <span aria-hidden="true"> · </span>
              <span>{totalCompletedInRange} completed</span>
              <span aria-hidden="true"> · </span>
              <span>{activeStreakDays} day streak</span>
              {totalMinutesInRange > 0 && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span>{totalMinutesInRange} min focused</span>
                </>
              )}
              {layoutStyle === 'Analytical' && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span>{completionRateToday}% today</span>
                </>
              )}
            </p>
          ) : (
            <p className="text-xs sm:text-sm text-[#6E6D68]">
              {rangeSubtitle} · Quiet periods happen — your recorded steps show up here as you log them.
            </p>
          )}
        </div>

        {/* Granularity & Window Controls */}
        <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
          <div
            role="tablist"
            aria-label="Graph timeframe"
            className="inline-flex items-center p-1 rounded-xl bg-[#F4F1EA]"
          >
            {GRANULARITY_TABS.map((tab) => {
              const active = granularity === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setHoveredIndex(null);
                    onChangeRange(tab.defaultRange);
                  }}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-medium transition-all duration-200 whitespace-nowrap ${
                    active
                      ? 'bg-white text-[#1A1A1A] shadow-[0_1px_2px_rgba(26,26,26,0.06)]'
                      : 'text-[#6E6D68] hover:text-[#1A1A1A]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {granularity === 'daily' && (
            <div
              role="group"
              aria-label="Daily window"
              className="inline-flex items-center p-1 rounded-xl bg-[#F4F1EA]"
            >
              {DAILY_WINDOWS.map((opt) => {
                const active = range === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setHoveredIndex(null);
                      onChangeRange(opt.id);
                    }}
                    className={`min-h-[34px] px-2.5 rounded-lg text-xs font-mono font-medium transition-all duration-200 whitespace-nowrap ${
                      active
                        ? 'bg-white text-[#1A1A1A] shadow-[0_1px_2px_rgba(26,26,26,0.06)]'
                        : 'text-[#6E6D68] hover:text-[#1A1A1A]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Empty State vs Real Live SVG Chart */}
      {!hasRealActivity ? (
        <div
          data-testid="graph-empty-state"
          className="rounded-2xl bg-white/80 border border-[#E6E2D9] p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6"
        >
          <SafeImage
            src={APP_ASSETS.emptyState}
            alt="Calm illustration of a builder drawing the very first dot on a grid"
            className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl object-cover shrink-0 mix-blend-multiply"
            fallbackLabel="First step"
          />
          <div className="space-y-2.5 text-center sm:text-left">
            <h3 className="font-display text-base sm:text-lg font-semibold text-[#1A1A1A]">
              No activities recorded in this window
            </h3>
            <p className="text-sm text-[#575652] max-w-md leading-relaxed">
              Your rhythm evolves over seasons, and a blank chart never defines your progress.
              Log a real activity whenever you are ready to see your arc grow here.
            </p>
            <button
              type="button"
              onClick={onLogFirstActivity}
              className="mt-1 inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-xl bg-[#1A1A1A] hover:bg-[#30302E] text-white text-sm font-medium transition-colors"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Log activity</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3 animate-fade-slide" key={range}>
          {/* Interactive readout line */}
          <div className="min-h-[20px] flex items-center justify-between gap-3 text-xs text-[#575652] tabular-nums">
            <span className="truncate">
              {activeBucket ? (
                `${activeBucket.label}: ${activeBucket.completedCount} completed / ${activeBucket.plannedCount} planned${
                  activeBucket.totalMinutes > 0 ? ` · ${activeBucket.totalMinutes} min` : ''
                }`
              ) : (
                <>
                  <span className="sm:hidden">Tap a bar to inspect</span>
                  <span className="hidden sm:inline">
                    Hover or tap any point to inspect completed vs planned activities
                  </span>
                </>
              )}
            </span>
            <span className="font-mono text-[#6E6D68] whitespace-nowrap shrink-0">
              Max {maxVal}/{unitLabel}
            </span>
          </div>

          <div className="w-full overflow-hidden">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full h-44 sm:h-52 block"
              role="img"
              aria-label={`Activity completion graph showing ${totalCompletedInRange} completed activities for ${rangeSubtitle.toLowerCase()}`}
            >
              {/* Subtle horizontal hairlines */}
              {[0, 0.5, 1].map((frac) => {
                const y = padTop + plotH * frac;
                return (
                  <line
                    key={frac}
                    x1={padX}
                    y1={y}
                    x2={chartW - padX}
                    y2={y}
                    stroke="#E6E2D9"
                    strokeDasharray={frac === 1 ? undefined : '3 4'}
                    strokeWidth="1"
                  />
                );
              })}

              {/* Soft area fill for area/bars mode */}
              {(chartStyle === 'area' || chartStyle === 'bars') && (
                <path
                  d={areaPath}
                  fill={accentColor}
                  opacity={chartStyle === 'area' ? 0.2 : 0.1}
                  className="transition-all duration-300 ease-out"
                />
              )}

              {/* Vertical planned/completed bars (bars mode) & hit targets */}
              {buckets.map((b, i) => {
                const x = buckets.length > 1 ? padX + i * stepX : padX + plotW / 2;
                const barW = Math.max(8, Math.min(28, plotW / Math.max(buckets.length, 4) - 8));
                const plannedH = (b.plannedCount / maxVal) * plotH;
                const completedH = (b.completedCount / maxVal) * plotH;
                const isHovered = hoveredIndex === i;

                return (
                  <g
                    key={b.date}
                    onMouseEnter={() => setHoveredIndex(i)}
                    onMouseLeave={() => setHoveredIndex(null)}
                    onClick={() => setHoveredIndex(isHovered ? null : i)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={x - Math.max(12, barW / 2 + 4)}
                      y={padTop}
                      width={Math.max(24, barW + 8)}
                      height={plotH + padBottom}
                      fill="transparent"
                    />
                    {chartStyle === 'bars' && b.plannedCount > 0 && (
                      <rect
                        x={x - barW / 2}
                        y={padTop + plotH - plannedH}
                        width={barW}
                        height={plannedH}
                        rx={4}
                        fill="#DFDBD2"
                        opacity={isHovered ? 0.95 : 0.55}
                        className="transition-all duration-300 ease-out"
                      />
                    )}
                    {chartStyle === 'bars' && b.completedCount > 0 && (
                      <rect
                        x={x - barW / 2}
                        y={padTop + plotH - completedH}
                        width={barW}
                        height={completedH}
                        rx={4}
                        fill={accentColor}
                        opacity={isHovered ? 1 : 0.85}
                        className="transition-all duration-300 ease-out"
                      />
                    )}
                    {(i === buckets.length - 1 ||
                      (i % labelStep === 0 && buckets.length - 1 - i >= labelStep)) && (
                      <text
                        x={x}
                        y={chartH - 8}
                        textAnchor="middle"
                        className="fill-[#6E6D68] text-[15px]"
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        {b.label}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Crisp connecting line */}
              <polyline
                points={polylinePoints}
                fill="none"
                stroke={accentColor}
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="transition-all duration-300 ease-out"
              />

              {/* Dots on active buckets */}
              {buckets.map((b, i) => {
                if (b.completedCount === 0 && hoveredIndex !== i) return null;
                const x = buckets.length > 1 ? padX + i * stepX : padX + plotW / 2;
                const y = padTop + plotH - (b.completedCount / maxVal) * plotH;
                return (
                  <circle
                    key={`dot-${b.date}`}
                    cx={x}
                    cy={y}
                    r={hoveredIndex === i ? 5 : 3.5}
                    fill="#FFFFFF"
                    stroke={accentColor}
                    strokeWidth="2"
                    className="transition-all duration-200"
                  />
                );
              })}
            </svg>
          </div>
          <p className="text-[11px] text-[#6E6D68] leading-relaxed">
            This chart reflects recorded activities only — dips simply reflect quieter stretches or unlogged days.
          </p>
        </div>
      )}
    </section>
  );
}
