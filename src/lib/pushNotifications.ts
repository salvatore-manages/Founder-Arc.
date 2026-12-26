import { supabase } from './supabase';

const VAPID_PUBLIC_KEY = String(import.meta.env.VITE_VAPID_PUBLIC_KEY ?? '').trim();

export function isPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export function isVapidConfigured(): boolean {
  return VAPID_PUBLIC_KEY.length > 20;
}

export function isInsideQuietHours(
  currentHHMM: string,
  quietStart?: string,
  quietEnd?: string
): boolean {
  if (!quietStart || !quietEnd) return false;
  if (!/^\d{2}:\d{2}$/.test(quietStart) || !/^\d{2}:\d{2}$/.test(quietEnd)) return false;
  if (quietStart === quietEnd) return false;
  if (quietStart < quietEnd) {
    return currentHHMM >= quietStart && currentHHMM < quietEnd;
  }
  // Overnight quiet window (e.g. 22:00 to 07:00)
  return currentHHMM >= quietStart || currentHHMM < quietEnd;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i++) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function subscribeToWebPush(userId: string): Promise<{
  ok: boolean;
  reason?: string;
}> {
  if (!isPushSupported()) {
    return { ok: false, reason: 'In-app reminders are active on this device.' };
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    return { ok: false, reason: 'Browser notification permission was not granted.' };
  }

  if (!isVapidConfigured()) {
    return {
      ok: true,
      reason: 'Browser alerts enabled while the app is open.',
    };
  }

  try {
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
    });

    if (supabase) {
      const json = subscription.toJSON();
      await supabase.from('push_subscriptions').upsert(
        {
          user_id: userId,
          endpoint: subscription.endpoint,
          p256dh: json.keys?.p256dh ?? '',
          auth_key: json.keys?.auth ?? '',
          user_agent: navigator.userAgent.slice(0, 180),
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        },
        { onConflict: 'endpoint' }
      );
    }

    return { ok: true, reason: 'Background notifications enabled on this device.' };
  } catch {
    return { ok: true, reason: 'Browser alerts enabled while the app is open.' };
  }
}

export async function unsubscribeFromWebPush(): Promise<void> {
  if (!isPushSupported()) return;
  try {
    const registration = await navigator.serviceWorker.ready;
    const sub = await registration.pushManager.getSubscription();
    if (sub) {
      if (supabase) {
        await supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint);
      }
      await sub.unsubscribe();
    }
  } catch {
    // Graceful fallback
  }
}
