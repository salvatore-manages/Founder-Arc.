import { createClient, SupabaseClient } from '@supabase/supabase-js';

function cleanEnvValue(value: unknown): string {
  return String(value ?? '')
    .trim()
    .replace(/^['"]|['"]$/g, '')
    .trim();
}

const supabaseUrl = cleanEnvValue(import.meta.env.VITE_SUPABASE_URL);
const supabasePublishableKey = cleanEnvValue(
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY
);

function isValidKey(value: string): boolean {
  return value.length > 10 && !value.includes('YOUR_');
}

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return (parsed.protocol === 'https:' || parsed.protocol === 'http:') && parsed.hostname.length > 0;
  } catch {
    return false;
  }
}

export const isSupabaseConfigured: boolean =
  isValidKey(supabaseUrl) &&
  isValidKey(supabasePublishableKey) &&
  isValidHttpUrl(supabaseUrl);

let clientInstance: SupabaseClient | null = null;

if (isSupabaseConfigured) {
  clientInstance = createClient(supabaseUrl, supabasePublishableKey, {
    auth: {
      // Explicit PKCE flow paired with our dedicated /auth/callback exchangeCodeForSession handler.
      // detectSessionInUrl is disabled so the callback route exchanges the single-use code exactly once.
      flowType: 'pkce',
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });
}

export const supabase: SupabaseClient | null = clientInstance;
