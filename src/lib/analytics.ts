// Privacy-first product analytics integration (Vercel Analytics & Google Analytics 4).
// - Strict allowlist of non-sensitive product events only.
// - Never sends memo content, journal text, private goals, reminder text, URLs, emails, tokens, or IDs.
// - Disabled until measurement configuration is present AND user consent is granted.

const viteEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
const gaMeasurementId = (viteEnv.VITE_GA_MEASUREMENT_ID ?? '').trim();
const vercelAnalyticsEnabled =
  String(viteEnv.VITE_VERCEL_ANALYTICS_ENABLED ?? 'false').toLowerCase() === 'true';

const GA_ID_PATTERN = /^G-[A-Z0-9]{4,16}$/i;
const validGaId = GA_ID_PATTERN.test(gaMeasurementId) ? gaMeasurementId : null;

export const ALLOWED_ANALYTICS_EVENTS = [
  'sign_up',
  'login',
  'onboarding_completed',
  'goal_created',
  'activity_completed',
  'memo_created',
  'reminder_created',
  'game_played',
  'tool_directory_visited',
] as const;

export type AnalyticsEventName = (typeof ALLOWED_ANALYTICS_EVENTS)[number];

const ALLOWED_PARAM_KEYS = new Set([
  'dashboard_style',
  'category',
  'game_key',
  'duration_bucket',
  'method',
  'has_goal',
  'is_milestone',
  'cadence',
]);

const ALLOWED_EVENTS_SET = new Set<string>(ALLOWED_ANALYTICS_EVENTS);

export const analyticsConfig = {
  vercelAnalyticsEnabled,
  gaMeasurementId: validGaId,
  isConfigured: vercelAnalyticsEnabled || validGaId !== null,
};

let consentGranted = false;
let gaInitialized = false;
const recentEventTimestamps = new Map<string, number>();
const DEDUPE_WINDOW_MS = 3000;

export function setAnalyticsConsent(granted: boolean): void {
  consentGranted = granted;
  if (granted) {
    initAnalyticsIfConsented();
  }
}

export function getAnalyticsConsent(): boolean {
  return consentGranted;
}

/**
 * Pure sanitizer ensuring only allowlisted events and bounded non-sensitive
 * metadata parameters can ever leave the browser.
 */
export function sanitizeAnalyticsEvent(
  eventName: string,
  params?: Record<string, string | number | boolean>
): { name: AnalyticsEventName; params: Record<string, string | number | boolean> } | null {
  if (!ALLOWED_EVENTS_SET.has(eventName)) return null;

  const cleanParams: Record<string, string | number | boolean> = {};
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (!ALLOWED_PARAM_KEYS.has(key)) continue;
      if (typeof value === 'boolean' || typeof value === 'number') {
        if (Number.isFinite(Number(value))) {
          cleanParams[key] = value;
        }
      } else if (typeof value === 'string') {
        const trimmed = value.trim();
        // Reject emails, URLs, or overly long strings defensively
        if (
          trimmed.length === 0 ||
          trimmed.length > 48 ||
          trimmed.includes('@') ||
          /https?:\/\//i.test(trimmed)
        ) {
          continue;
        }
        cleanParams[key] = trimmed;
      }
    }
  }

  return { name: eventName as AnalyticsEventName, params: cleanParams };
}

function initAnalyticsIfConsented(): void {
  if (typeof window === 'undefined' || !consentGranted || !validGaId || gaInitialized) return;
  gaInitialized = true;

  const win = window as unknown as {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  };
  win.dataLayer = win.dataLayer || [];
  win.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    win.dataLayer?.push(arguments);
  };
  win.gtag('js', new Date());
  win.gtag('config', validGaId, { anonymize_ip: true, send_page_view: false });

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(validGaId)}`;
  script.referrerPolicy = 'strict-origin-when-cross-origin';
  document.head.appendChild(script);
}

export function trackEvent(
  eventName: AnalyticsEventName,
  params?: Record<string, string | number | boolean>,
  nowMs: number = Date.now()
): boolean {
  if (typeof window === 'undefined' || !consentGranted || !analyticsConfig.isConfigured) {
    return false;
  }

  const sanitized = sanitizeAnalyticsEvent(eventName, params);
  if (!sanitized) return false;

  const dedupeKey = `${sanitized.name}:${JSON.stringify(sanitized.params)}`;
  const lastSent = recentEventTimestamps.get(dedupeKey);
  if (typeof lastSent === 'number' && nowMs - lastSent < DEDUPE_WINDOW_MS) {
    return false;
  }
  recentEventTimestamps.set(dedupeKey, nowMs);

  // Prevent unbounded map growth in long sessions
  if (recentEventTimestamps.size > 100) {
    const oldestKey = recentEventTimestamps.keys().next().value;
    if (oldestKey) recentEventTimestamps.delete(oldestKey);
  }

  const win = window as unknown as {
    gtag?: (command: string, name: string, payload?: Record<string, unknown>) => void;
    va?: (command: string, payload: Record<string, unknown>) => void;
  };

  if (validGaId && typeof win.gtag === 'function') {
    win.gtag('event', sanitized.name, sanitized.params);
  }
  if (analyticsConfig.vercelAnalyticsEnabled && typeof win.va === 'function') {
    win.va('event', { name: sanitized.name, ...sanitized.params });
  }
  return true;
}
