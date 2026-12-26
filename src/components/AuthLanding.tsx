import { useState } from 'react';
import { ArrowRight, Loader2 } from 'lucide-react';
import { APP_ASSETS } from '../constants/founder';
import { trackEvent } from '../lib/analytics';
import { toFriendlyAuthError } from '../lib/errorMessages';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { PWAInstallButton } from './PWAInstallBanner';
import { SafeImage } from './SafeImage';

interface AuthLandingProps {
  authError: string | null;
  onClearError: () => void;
  onEnterLocalPreview: (nameInput: string) => void;
}

type AuthFormMode = 'signin' | 'signup';

function GoogleGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

export function AuthLanding({
  authError,
  onClearError,
  onEnterLocalPreview,
}: AuthLandingProps) {
  const [formMode, setFormMode] = useState<AuthFormMode>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [localName, setLocalName] = useState('');
  const [loadingProvider, setLoadingProvider] = useState<'google' | 'email' | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const displayError = errorMessage ?? authError;

  async function handleGoogleSignIn() {
    onClearError();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!isSupabaseConfigured || !supabase) {
      setErrorMessage('Sign-in is temporarily unavailable. Please try again in a moment.');
      return;
    }

    setLoadingProvider('google');
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) {
        setErrorMessage(toFriendlyAuthError(error, 'Unable to start Google sign-in. Please try again.'));
        setLoadingProvider(null);
      } else {
        trackEvent('login', { method: 'google' });
      }
    } catch {
      setErrorMessage('Unable to start Google sign-in. Please try again.');
      setLoadingProvider(null);
    }
  }

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    onClearError();
    setErrorMessage(null);
    setSuccessMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
      return;
    }
    if (formMode === 'signup' && fullName.trim().length < 2) {
      setErrorMessage('Please enter your name to create an account.');
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      setErrorMessage('Account sign-in is temporarily unavailable. Please try again later.');
      return;
    }

    setLoadingProvider('email');
    try {
      if (formMode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              full_name: fullName.trim(),
            },
          },
        });
        if (error) {
          setErrorMessage(toFriendlyAuthError(error, 'Unable to create your account right now. Please try again.'));
        } else {
          trackEvent('sign_up', { method: 'email' });
          if (!data.session) {
            setSuccessMessage(
              'Account created. Check your inbox to confirm your email address, then sign in.'
            );
            setFormMode('signin');
            setPassword('');
          }
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (error) {
          setErrorMessage(toFriendlyAuthError(error));
        } else {
          trackEvent('login', { method: 'email' });
        }
      }
    } catch {
      setErrorMessage('Unable to complete sign-in. Please try again.');
    } finally {
      setLoadingProvider(null);
    }
  }

  return (
    <div className="min-h-screen bg-[#F6F2EA] text-[#181715] flex flex-col paper-dots">
      <main className="flex-1 w-full max-w-6xl mx-auto px-5 py-8 sm:px-8 lg:py-12 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <section className="lg:col-span-7 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <h1
                className="font-display font-bold tracking-[-0.035em] text-[#181715] leading-[0.98] inline-flex items-baseline gap-2"
                style={{ fontSize: 'clamp(2.5rem, 5vw, 4.25rem)' }}
              >
                <span>FOUNDER ARC</span>
                <span aria-hidden="true" className="w-3 h-3 rounded-full bg-[#E8835A] inline-block" />
              </h1>
              <p className="text-lg sm:text-xl text-[#4B4B48] max-w-xl leading-relaxed">
                Build your days. Remember your journey.
              </p>
              <p className="text-sm sm:text-base text-[#575652] max-w-lg leading-relaxed">
                A quiet personal operating system for founders, students, creators, developers, and
                independent builders to organize goals, track daily focus, and keep a living record
                of progress.
              </p>
            </div>

            <div className="relative rounded-3xl overflow-hidden">
              <SafeImage
                src={APP_ASSETS.loginHero}
                alt="Three friendly independent builders sketching, carrying a notebook and plant, and placing milestones along an arc"
                className="w-full h-auto object-cover aspect-[4/3] mix-blend-multiply"
                fallbackLabel="FOUNDER ARC. — Builders collaborating along an arc"
              />
            </div>

            <p className="text-xs text-[#6E6D68]">
              Industry-neutral workspace · AI · Software · Design · Filmmaking · Hardware · Research
            </p>
          </section>

          <section className="lg:col-span-5 flex flex-col justify-center">
            <div className="w-full bg-[#FBF8F1] rounded-[28px] border border-[#181715]/12 shadow-[0_12px_32px_rgba(24,23,21,0.05)] p-6 sm:p-8 space-y-6">
              <div className="space-y-1.5">
                <h2 className="font-display text-2xl font-semibold tracking-tight text-[#1A1A1A]">
                  {formMode === 'signin' ? 'Welcome back' : 'Start your arc'}
                </h2>
                <p className="text-sm text-[#575652]">
                  {formMode === 'signin'
                    ? 'Sign in to resume your daily focus and personal archive.'
                    : 'Create an account to personalize your workspace in 10 quick steps.'}
                </p>
              </div>

              {displayError && (
                <div
                  role="alert"
                  className="rounded-2xl bg-[#FBF2F0] border border-[#E7C6BF] px-4 py-3 text-sm text-[#7A2E20]"
                >
                  {displayError}
                </div>
              )}

              {successMessage && (
                <div
                  role="status"
                  className="rounded-2xl bg-[#E6F0E8] border border-[#C3DAC8] px-4 py-3 text-sm text-[#2D583A]"
                >
                  {successMessage}
                </div>
              )}

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loadingProvider !== null}
                className="w-full min-h-[48px] px-5 py-3 rounded-2xl border border-[#D9D4CA] bg-white hover:bg-[#FAF8F4] active:scale-[0.99] transition-all flex items-center justify-center gap-3 text-sm font-medium text-[#1A1A1A] disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4F4186]"
              >
                {loadingProvider === 'google' ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <GoogleGlyph />
                )}
                <span>Sign in with Google</span>
              </button>

              <div className="flex items-center gap-3 text-xs text-[#6E6D68]" aria-hidden="true">
                <div className="h-px flex-1 bg-[#E6E2D9]" />
                <span>or use email</span>
                <div className="h-px flex-1 bg-[#E6E2D9]" />
              </div>

              <form onSubmit={handleEmailSubmit} className="space-y-4" noValidate>
                <div
                  role="tablist"
                  aria-label="Account mode"
                  className="grid grid-cols-2 p-1 rounded-xl bg-[#F4F1EA]"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={formMode === 'signin'}
                    onClick={() => {
                      setFormMode('signin');
                      setErrorMessage(null);
                      setSuccessMessage(null);
                    }}
                    className={`min-h-[40px] rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                      formMode === 'signin'
                        ? 'bg-white text-[#1A1A1A] shadow-[0_1px_2px_rgba(26,26,26,0.06)]'
                        : 'text-[#575652] hover:text-[#1A1A1A]'
                    }`}
                  >
                    Sign in
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={formMode === 'signup'}
                    onClick={() => {
                      setFormMode('signup');
                      setErrorMessage(null);
                      setSuccessMessage(null);
                    }}
                    className={`min-h-[40px] rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                      formMode === 'signup'
                        ? 'bg-white text-[#1A1A1A] shadow-[0_1px_2px_rgba(26,26,26,0.06)]'
                        : 'text-[#575652] hover:text-[#1A1A1A]'
                    }`}
                  >
                    Create account
                  </button>
                </div>

                {formMode === 'signup' && (
                  <div className="space-y-1.5">
                    <label htmlFor="auth-name" className="block text-sm font-medium text-[#1A1A1A]">
                      Full name
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Maya Lin"
                      className="w-full min-h-[46px] px-4 rounded-xl border border-[#DDD8CE] bg-[#FAF8F4] text-sm text-[#1A1A1A] placeholder:text-[#8C8A82] focus:bg-white focus:border-[#4F4186] focus:outline-none transition-colors"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="auth-email" className="block text-sm font-medium text-[#1A1A1A]">
                    Email address
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full min-h-[46px] px-4 rounded-xl border border-[#DDD8CE] bg-[#FAF8F4] text-sm text-[#1A1A1A] placeholder:text-[#8C8A82] focus:bg-white focus:border-[#4F4186] focus:outline-none transition-colors"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-password"
                    className="block text-sm font-medium text-[#1A1A1A]"
                  >
                    Password
                  </label>
                  <input
                    id="auth-password"
                    type="password"
                    autoComplete={formMode === 'signin' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full min-h-[46px] px-4 rounded-xl border border-[#DDD8CE] bg-[#FAF8F4] text-sm text-[#1A1A1A] placeholder:text-[#8C8A82] focus:bg-white focus:border-[#4F4186] focus:outline-none transition-colors"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loadingProvider !== null}
                  className="w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#1A1A1A] hover:bg-[#30302E] active:scale-[0.99] transition-all flex items-center justify-center gap-2 text-sm font-medium text-white disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4F4186]"
                >
                  {loadingProvider === 'email' && (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  )}
                  <span>{formMode === 'signin' ? 'Sign in' : 'Create account'}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </form>

              <div className="pt-4 border-t border-[#E6E2D9] space-y-2.5">
                <p className="text-xs text-[#6E6D68]">
                  Prefer to explore first? Start a temporary preview on this device.
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <label htmlFor="local-preview-name" className="sr-only">
                    Your first name for preview
                  </label>
                  <input
                    id="local-preview-name"
                    type="text"
                    value={localName}
                    onChange={(e) => setLocalName(e.target.value)}
                    placeholder="Your first name"
                    className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-[#DDD8CE] bg-[#FAF8F4] text-sm text-[#1A1A1A] placeholder:text-[#8C8A82] focus:bg-white focus:border-[#4F4186] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => onEnterLocalPreview(localName.trim() || 'Builder')}
                    className="min-h-[44px] px-4 rounded-xl bg-[#ECE8F8] hover:bg-[#E0D9F4] text-[#4F4186] text-sm font-medium transition-colors whitespace-nowrap shrink-0"
                  >
                    Preview workspace
                  </button>
                </div>
                <div className="pt-2">
                  <PWAInstallButton />
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
