/**
 * Maps internal authentication and data-layer errors to calm, plain-language
 * messages so raw SQL, provider identifiers, or stack traces never reach the UI.
 */

export function toFriendlyAuthError(raw: unknown, fallback = 'Unable to sign in right now. Please try again.'): string {
  const message =
    typeof raw === 'string'
      ? raw
      : raw && typeof raw === 'object' && 'message' in raw && typeof raw.message === 'string'
        ? raw.message
        : '';

  const lower = message.toLowerCase();

  if (lower.includes('invalid login credentials') || lower.includes('invalid email or password')) {
    return 'Incorrect email address or password. Please check and try again.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Please confirm your email address using the link sent to your inbox before signing in.';
  }
  if (lower.includes('already registered') || lower.includes('user already exists')) {
    return 'An account already exists with this email address. Try signing in instead.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Too many attempts in a short time. Please wait a moment and try again.';
  }
  if (lower.includes('password') && (lower.includes('weak') || lower.includes('least'))) {
    return 'Please choose a stronger password (at least 6 characters).';
  }
  if (lower.includes('provider is not enabled') || lower.includes('unsupported provider')) {
    return 'Google sign-in is not available right now. Please sign in with email or try again later.';
  }
  if (lower.includes('network') || lower.includes('failed to fetch')) {
    return 'Connection lost. Please check your internet connection and try again.';
  }

  return fallback;
}

export function toFriendlySaveError(
  raw: unknown,
  fallback = "We couldn't save your changes. Please try again."
): string {
  if (raw && typeof raw === 'object' && 'message' in raw && typeof raw.message === 'string') {
    const msg = raw.message;
    // Allow our own short friendly error strings created inside dataService
    if (
      msg.length < 110 &&
      !/postgres|supabase|pgrst|sql|rls|jwt|token|schema|relation|column|constraint|policy|fetch|http/i.test(
        msg
      )
    ) {
      return msg;
    }
  }
  return fallback;
}
