import {
  DashboardLayoutPreset,
  DashboardPreference,
  FounderProfileType,
  RandomReminderSettings,
  TimerPreset,
  VisualExperienceMode,
} from '../types/founder';
import {
  DEFAULT_LAYOUT_PRESETS,
  FOUNDER_PROFILE_OPTIONS,
} from '../constants/ecosystem';

export const VALID_VISUAL_MODES: VisualExperienceMode[] = [
  'glass',
  'minimal',
  'analytical',
  'garden',
];

export function normalizeVisualMode(
  mode: unknown,
  legacyPref?: DashboardPreference
): VisualExperienceMode {
  if (typeof mode === 'string' && VALID_VISUAL_MODES.includes(mode as VisualExperienceMode)) {
    return mode as VisualExperienceMode;
  }
  if (legacyPref === 'Analytical') return 'analytical';
  if (legacyPref === 'Colorful and Organized') return 'glass';
  if (legacyPref === 'Calendar-focused') return 'garden';
  return 'minimal';
}

export function getFounderProfileMeta(profile?: FounderProfileType) {
  return (
    FOUNDER_PROFILE_OPTIONS.find((item) => item.id === profile) ??
    FOUNDER_PROFILE_OPTIONS.find((item) => item.id === 'Generalist Founder')!
  );
}

export function getActiveLayoutPreset(
  savedLayouts?: DashboardLayoutPreset[],
  activeLayoutId?: string
): DashboardLayoutPreset {
  const pool = savedLayouts && savedLayouts.length > 0 ? savedLayouts : DEFAULT_LAYOUT_PRESETS;
  return pool.find((l) => l.id === activeLayoutId) ?? pool[0];
}

export function formatTimerClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getPresetInitialSeconds(preset: TimerPreset): number {
  if (preset.mode === 'stopwatch') return 0;
  return Math.max(1, preset.durationMinutes) * 60;
}

export function parseTimeToMinutes(hhmm: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec((hhmm || '').trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

export function isTimeInQuietHours(
  nowMinutes: number,
  quietStart?: string,
  quietEnd?: string
): boolean {
  if (!quietStart || !quietEnd) return false;
  const start = parseTimeToMinutes(quietStart);
  const end = parseTimeToMinutes(quietEnd);
  if (start === null || end === null || start === end) return false;
  if (start < end) {
    return nowMinutes >= start && nowMinutes < end;
  }
  // Overnight quiet window (e.g. 22:00 -> 07:30)
  return nowMinutes >= start || nowMinutes < end;
}

const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export function isRandomReminderWindowOpen(params: {
  settings?: RandomReminderSettings;
  now: Date;
  sentTodayCount: number;
  quietHoursStart?: string;
  quietHoursEnd?: string;
}): boolean {
  const { settings, now, sentTodayCount, quietHoursStart, quietHoursEnd } = params;
  if (!settings || !settings.enabled) return false;
  const maxPerDay = Math.min(5, Math.max(1, settings.maxPerDay || 1));
  if (sentTodayCount >= maxPerDay) return false;

  const dayLabel = WEEKDAY_NAMES[now.getDay()];
  if (settings.eligibleDays.length > 0 && !settings.eligibleDays.includes(dayLabel)) {
    return false;
  }

  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  if (isTimeInQuietHours(nowMinutes, quietHoursStart, quietHoursEnd)) {
    return false;
  }

  const start = parseTimeToMinutes(settings.startTime) ?? 9 * 60;
  const end = parseTimeToMinutes(settings.endTime) ?? 20 * 60;
  if (start <= end) {
    return nowMinutes >= start && nowMinutes <= end;
  }
  return nowMinutes >= start || nowMinutes <= end;
}
