// FOUNDER ARC. — Scheduled Web Push Reminder Dispatcher (Supabase Edge Function)
// Deploy with: supabase functions deploy send-reminders --no-verify-jwt
// Required Edge Function secrets (never commit or expose in frontend):
//   SUPABASE_URL
//   SUPABASE_SERVICE_ROLE_KEY
//   VAPID_PUBLIC_KEY
//   VAPID_PRIVATE_KEY
//   VAPID_SUBJECT (e.g. mailto:support@yourdomain.com)
//   CRON_SECRET (shared bearer secret verified on every HTTP call)

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import webpush from 'npm:web-push@3.6.7';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const VAPID_PUBLIC_KEY = Deno.env.get('VAPID_PUBLIC_KEY') ?? '';
const VAPID_PRIVATE_KEY = Deno.env.get('VAPID_PRIVATE_KEY') ?? '';
const VAPID_SUBJECT = Deno.env.get('VAPID_SUBJECT') ?? 'mailto:noreply@founderarc.app';
const CRON_SECRET = Deno.env.get('CRON_SECRET') ?? '';

const TONE_MESSAGES: Record<string, string[]> = {
  playful: [
    'Bro, your goals are not going to complete themselves.',
    'Wake up, founder. We have things to build.',
    'Okay, main character, back to building.',
    'Small W. Big plans.',
  ],
  gentle: [
    'Whenever you are ready, pick one calm step for today.',
    'Small steady steps compound quietly.',
    'Your workspace is quiet and ready when you are.',
  ],
  direct: [
    'Check-in time: review your top priority and start.',
    'Open your daily list and complete one planned task.',
    'Progress check: log what you shipped today.',
  ],
};

function getLocalClock(date: Date, timeZone: string): { hhmm: string; dayShort: string; dateKey: string } {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(date);
    const map = new Map(parts.map((p) => [p.type, p.value]));
    const hh = map.get('hour') === '24' ? '00' : map.get('hour') ?? '00';
    const mm = map.get('minute') ?? '00';
    const yyyy = map.get('year') ?? '1970';
    const mo = map.get('month') ?? '01';
    const dd = map.get('day') ?? '01';
    return {
      hhmm: `${hh}:${mm}`,
      dayShort: (map.get('weekday') ?? 'Mon').slice(0, 3),
      dateKey: `${yyyy}-${mo}-${dd}`,
    };
  } catch {
    const hh = String(date.getUTCHours()).padStart(2, '0');
    const mm = String(date.getUTCMinutes()).padStart(2, '0');
    return {
      hhmm: `${hh}:${mm}`,
      dayShort: date.toUTCString().slice(0, 3),
      dateKey: date.toISOString().slice(0, 10),
    };
  }
}

function isInsideQuietHours(currentHHMM: string, start?: string, end?: string): boolean {
  if (!start || !end || start === end) return false;
  if (start < end) return currentHHMM >= start && currentHHMM < end;
  return currentHHMM >= start || currentHHMM < end;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 });
  }

  // Enforce shared cron secret so arbitrary public callers cannot trigger pushes
  const authHeader = req.headers.get('authorization') ?? '';
  if (!CRON_SECRET || authHeader !== `Bearer ${CRON_SECRET}`) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
    return new Response(JSON.stringify({ error: 'Missing required server secrets' }), { status: 500 });
  }

  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
  const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });

  const now = new Date();
  const { data: reminders, error: remError } = await admin
    .from('reminders')
    .select('id, user_id, title, message, remind_at, timezone, recurrence, enabled')
    .eq('enabled', true);

  if (remError || !reminders) {
    return new Response(JSON.stringify({ error: 'Failed to load reminders' }), { status: 500 });
  }

  let sent = 0;
  let skipped = 0;
  let expiredCleaned = 0;

  for (const rem of reminders) {
    const userTz = rem.timezone || 'UTC';
    const localNow = getLocalClock(now, userTz);
    const remindDt = new Date(rem.remind_at);
    const remindClock = getLocalClock(remindDt, userTz);

    if (remindClock.hhmm !== localNow.hhmm) {
      skipped++;
      continue;
    }

    // Check recurrence days if encoded as CSV after '|'
    const rec = String(rem.recurrence ?? '');
    const parts = rec.split('|');
    if (parts[1]) {
      const allowedDays = parts[1].split(',').map((d) => d.trim());
      if (allowedDays.length > 0 && !allowedDays.includes(localNow.dayShort)) {
        skipped++;
        continue;
      }
    }

    // Respect user's quiet hours & reminder tone preference
    const { data: prefRow } = await admin
      .from('dashboard_preferences')
      .select('preferences')
      .eq('user_id', rem.user_id)
      .maybeSingle();

    const prefs = (prefRow?.preferences ?? {}) as Record<string, string | undefined>;
    const quietStart = prefs.quietHoursStart ?? '22:00';
    const quietEnd = prefs.quietHoursEnd ?? '07:00';
    const tone = prefs.reminderTone && TONE_MESSAGES[prefs.reminderTone] ? prefs.reminderTone : 'playful';

    const { data: subs } = await admin
      .from('push_subscriptions')
      .select('id, endpoint, p256dh, auth_key')
      .eq('user_id', rem.user_id);

    if (!subs || subs.length === 0) {
      skipped++;
      continue;
    }

    const deliverySlot = `${localNow.dateKey}T${localNow.hhmm}`;
    const quiet = isInsideQuietHours(localNow.hhmm, quietStart, quietEnd);

    for (const sub of subs) {
      if (quiet) {
        await admin.from('notification_delivery_logs').upsert(
          {
            user_id: rem.user_id,
            reminder_id: rem.id,
            subscription_id: sub.id,
            delivery_slot: deliverySlot,
            status: 'skipped_quiet_hours',
          },
          { onConflict: 'reminder_id,subscription_id,delivery_slot', ignoreDuplicates: true }
        );
        skipped++;
        continue;
      }

      // Dedupe check via unique constraint
      const { error: logErr } = await admin.from('notification_delivery_logs').insert({
        user_id: rem.user_id,
        reminder_id: rem.id,
        subscription_id: sub.id,
        delivery_slot: deliverySlot,
        status: 'sent',
      });
      if (logErr) {
        skipped++;
        continue;
      }

      const pool = TONE_MESSAGES[tone];
      const fallbackText = pool[Math.floor(Math.random() * pool.length)];
      const payload = JSON.stringify({
        title: rem.title,
        body: rem.message || fallbackText,
        url: '/',
      });

      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth_key },
          },
          payload
        );
        sent++;
      } catch (err: unknown) {
        const statusCode =
          typeof err === 'object' && err !== null && 'statusCode' in err
            ? Number((err as { statusCode?: number }).statusCode)
            : 0;
        if (statusCode === 404 || statusCode === 410) {
          await admin.from('push_subscriptions').delete().eq('id', sub.id);
          expiredCleaned++;
          await admin
            .from('notification_delivery_logs')
            .update({ status: 'expired', http_status: statusCode })
            .match({ reminder_id: rem.id, subscription_id: sub.id, delivery_slot: deliverySlot });
        } else {
          await admin
            .from('notification_delivery_logs')
            .update({ status: 'failed', http_status: statusCode || null })
            .match({ reminder_id: rem.id, subscription_id: sub.id, delivery_slot: deliverySlot });
        }
      }
    }
  }

  return new Response(JSON.stringify({ sent, skipped, expiredCleaned }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
});
