import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Clock } from 'lucide-react';
import {
  CHALLENGE_OPTIONS,
  DASHBOARD_PREFERENCE_OPTIONS,
  INTEREST_OPTIONS,
  ROLE_OPTIONS,
  TRACK_OPTIONS,
  TYPICAL_DAY_OPTIONS,
} from '../constants/founder';
import {
  ChallengeOption,
  DashboardPreference,
  InterestOption,
  OnboardingAnswers,
  RoleOption,
  TrackOption,
  TypicalDayOption,
} from '../types/founder';
import { TOTAL_ONBOARDING_STEPS, validateOnboardingStep } from '../utils/founderLogic';

interface OnboardingSurveyProps {
  initialAnswers: OnboardingAnswers;
  mode: 'onboarding' | 'edit';
  isSaving: boolean;
  saveError: string | null;
  onSaveProgress: (updated: OnboardingAnswers) => void;
  onComplete: (completed: OnboardingAnswers) => Promise<void>;
  onCancelEdit?: () => void;
}

export function OnboardingSurvey({
  initialAnswers,
  mode,
  isSaving,
  saveError,
  onSaveProgress,
  onComplete,
  onCancelEdit,
}: OnboardingSurveyProps) {
  const [answers, setAnswers] = useState<OnboardingAnswers>(() => ({
    ...initialAnswers,
    currentStep: mode === 'edit' ? 1 : Math.min(Math.max(initialAnswers.currentStep || 1, 1), TOTAL_ONBOARDING_STEPS),
    biggestGoals: [
      initialAnswers.biggestGoals[0] ?? '',
      initialAnswers.biggestGoals[1] ?? '',
      initialAnswers.biggestGoals[2] ?? '',
    ],
  }));
  const [validationError, setValidationError] = useState<string | null>(null);

  const step = answers.currentStep;
  const progressRatio = step / TOTAL_ONBOARDING_STEPS;

  function updateAnswers(patch: Partial<OnboardingAnswers>) {
    setValidationError(null);
    const next: OnboardingAnswers = {
      ...answers,
      ...patch,
    };
    setAnswers(next);
    onSaveProgress(next);
  }

  function toggleInterest(item: InterestOption) {
    const exists = answers.primaryInterests.includes(item);
    const next = exists
      ? answers.primaryInterests.filter((x) => x !== item)
      : [...answers.primaryInterests, item];
    updateAnswers({ primaryInterests: next });
  }

  function toggleTrack(item: TrackOption) {
    const exists = answers.trackingFocus.includes(item);
    const next = exists
      ? answers.trackingFocus.filter((x) => x !== item)
      : [...answers.trackingFocus, item];
    updateAnswers({ trackingFocus: next });
  }

  function updateGoalSlot(index: 0 | 1 | 2, value: string) {
    const copy: [string, string, string] = [...answers.biggestGoals] as [string, string, string];
    copy[index] = value;
    updateAnswers({ biggestGoals: copy });
  }

  function handleBack() {
    if (step <= 1) return;
    setValidationError(null);
    const prev = { ...answers, currentStep: step - 1 };
    setAnswers(prev);
    onSaveProgress(prev);
  }

  async function handleNext() {
    const check = validateOnboardingStep(step, answers);
    if (!check.valid) {
      setValidationError(check.error ?? 'Please complete this question before continuing.');
      return;
    }

    if (step < TOTAL_ONBOARDING_STEPS) {
      const next = { ...answers, currentStep: step + 1 };
      setAnswers(next);
      onSaveProgress(next);
      return;
    }

    const completed: OnboardingAnswers = {
      ...answers,
      currentStep: TOTAL_ONBOARDING_STEPS,
      completed: true,
      completedAt: new Date().toISOString(),
    };
    await onComplete(completed);
  }

  const questionHeading = (() => {
    switch (step) {
      case 1:
        return 'What best describes you?';
      case 2:
        return 'What are your primary interests?';
      case 3:
        return 'What are you currently building or learning?';
      case 4:
        return 'What are your three biggest goals?';
      case 5:
        return 'What is your biggest challenge?';
      case 6:
        return 'What does your typical day look like?';
      case 7:
        return 'When should Founder ARC send your daily reminder?';
      case 8:
        return 'What do you want to track?';
      case 9:
        return 'What kind of dashboard do you prefer?';
      case 10:
        return 'What would make Founder ARC genuinely useful to you?';
      default:
        return '';
    }
  })();

  const questionSubtitle = (() => {
    switch (step) {
      case 1:
        return 'Choose the path closest to your current season.';
      case 2:
        return 'Select all that apply so Discover resources stay relevant.';
      case 3:
        return 'A single sentence is enough. You can update this anytime.';
      case 4:
        return 'Add up to three priorities. At least one is required.';
      case 5:
        return 'This shapes how your daily focus view supports you.';
      case 6:
        return 'Pick the rhythm where your energy feels sharpest.';
      case 7:
        return 'Your reminder time will be scheduled on your Home dashboard.';
      case 8:
        return 'Select all modules you care about keeping front and center.';
      case 9:
        return 'You can switch layout styles anytime from More.';
      case 10:
        return 'Optional — share any workflow or habit you hope to build.';
      default:
        return '';
    }
  })();

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#1A1A1A] flex flex-col">
      {/* Minimal Progress Top Bar */}
      <header className="w-full max-w-2xl mx-auto px-5 pt-6 pb-4 flex items-center justify-between gap-4">
        <span className="font-display font-bold text-lg tracking-tight whitespace-nowrap shrink-0">
          FOUNDER ARC.
        </span>
        <div className="flex items-center gap-4">
          {mode === 'edit' && onCancelEdit && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="min-h-[40px] px-3 rounded-lg text-sm font-medium text-[#575652] hover:text-[#1A1A1A] hover:bg-[#EFECE4] transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
          )}
          <span
            aria-label={`Question ${step} of ${TOTAL_ONBOARDING_STEPS}`}
            className="font-mono text-sm text-[#575652] tabular-nums whitespace-nowrap"
          >
            {step}/{TOTAL_ONBOARDING_STEPS}
          </span>
        </div>
      </header>

      {/* Smooth Compositor Progress Bar */}
      <div className="w-full max-w-2xl mx-auto px-5">
        <div className="h-1.5 w-full rounded-full bg-[#E8E4DB] overflow-hidden">
          <div
            className="h-full w-full bg-[#4F4186] origin-left transition-transform duration-300 ease-out"
            style={{ transform: `scaleX(${progressRatio})` }}
          />
        </div>
      </div>

      {/* Main Question Card */}
      <main className="flex-1 w-full max-w-2xl mx-auto px-5 py-8 sm:py-12 flex flex-col justify-center">
        <div
          key={step}
          className="animate-fade-slide bg-white rounded-3xl border border-[#E6E2D9] shadow-[0_2px_12px_rgba(26,26,26,0.03)] p-6 sm:p-9 space-y-7"
        >
          <div className="space-y-2">
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#1A1A1A] [text-wrap:balance]">
              {questionHeading}
            </h1>
            <p className="text-sm sm:text-base text-[#575652] leading-relaxed">
              {questionSubtitle}
            </p>
          </div>

          {/* Step Input Area */}
          <div className="space-y-3">
            {step === 1 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Role">
                {ROLE_OPTIONS.map((option: RoleOption) => {
                  const selected = answers.roleDescription === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => updateAnswers({ roleDescription: option })}
                      className={`min-h-[52px] px-4 py-3 rounded-2xl border text-left text-sm font-medium transition-all flex items-center justify-between gap-2 ${
                        selected
                          ? 'bg-[#ECE8F8] border-[#B9AEDB] text-[#1A1A1A]'
                          : 'bg-[#FAF8F4] border-[#E6E2D9] text-[#4B4B48] hover:border-[#CBC5B8] hover:bg-white'
                      }`}
                    >
                      <span>{option}</span>
                      {selected && <Check className="w-4 h-4 text-[#4F4186] shrink-0" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            )}

            {step === 2 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {INTEREST_OPTIONS.map((option: InterestOption) => {
                  const selected = answers.primaryInterests.includes(option);
                  return (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleInterest(option)}
                      className={`min-h-[48px] px-3.5 py-2.5 rounded-xl border text-sm font-medium transition-all flex items-center justify-between gap-2 text-left ${
                        selected
                          ? 'bg-[#E6EFF8] border-[#8FAFD0] text-[#1A1A1A]'
                          : 'bg-[#FAF8F4] border-[#E6E2D9] text-[#4B4B48] hover:border-[#CBC5B8] hover:bg-white'
                      }`}
                    >
                      <span className="truncate">{option}</span>
                      {selected && <Check className="w-4 h-4 text-[#2C5178] shrink-0" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            )}

            {step === 3 && (
              <div className="space-y-2">
                <label htmlFor="currently-building" className="sr-only">
                  What are you currently building or learning?
                </label>
                <textarea
                  id="currently-building"
                  rows={4}
                  value={answers.currentlyBuilding}
                  onChange={(e) => updateAnswers({ currentlyBuilding: e.target.value })}
                  placeholder="Example: Building a small automation tool for local studios while learning systems design."
                  className="w-full p-4 rounded-2xl border border-[#DDD8CE] bg-[#FAF8F4] text-sm sm:text-base text-[#1A1A1A] placeholder:text-[#8C8A82] focus:bg-white focus:border-[#4F4186] focus:outline-none resize-none leading-relaxed"
                />
              </div>
            )}

            {step === 4 && (
              <div className="space-y-3">
                {([0, 1, 2] as const).map((idx) => (
                  <div key={idx} className="space-y-1">
                    <label
                      htmlFor={`goal-slot-${idx}`}
                      className="text-xs font-medium text-[#575652]"
                    >
                      Goal {idx + 1} {idx === 0 ? '(required)' : '(optional)'}
                    </label>
                    <input
                      id={`goal-slot-${idx}`}
                      type="text"
                      value={answers.biggestGoals[idx]}
                      onChange={(e) => updateGoalSlot(idx, e.target.value)}
                      placeholder={
                        idx === 0
                          ? 'Launch my first public prototype'
                          : idx === 1
                            ? 'Keep a steady 5-day deep work rhythm'
                            : 'Interview 10 early users'
                      }
                      className="w-full min-h-[48px] px-4 rounded-xl border border-[#DDD8CE] bg-[#FAF8F4] text-sm text-[#1A1A1A] placeholder:text-[#8C8A82] focus:bg-white focus:border-[#4F4186] focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            )}

            {step === 5 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Biggest challenge">
                {CHALLENGE_OPTIONS.map((option: ChallengeOption) => {
                  const selected = answers.biggestChallenge === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => updateAnswers({ biggestChallenge: option })}
                      className={`min-h-[52px] px-4 py-3 rounded-2xl border text-left text-sm font-medium transition-all flex items-center justify-between gap-2 ${
                        selected
                          ? 'bg-[#F4ECDD] border-[#DFC8A2] text-[#1A1A1A]'
                          : 'bg-[#FAF8F4] border-[#E6E2D9] text-[#4B4B48] hover:border-[#CBC5B8] hover:bg-white'
                      }`}
                    >
                      <span>{option}</span>
                      {selected && <Check className="w-4 h-4 text-[#6E5329] shrink-0" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            )}

            {step === 6 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Typical day">
                {TYPICAL_DAY_OPTIONS.map((option: TypicalDayOption) => {
                  const selected = answers.typicalDay === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => updateAnswers({ typicalDay: option })}
                      className={`min-h-[56px] px-4 py-3 rounded-2xl border text-left text-sm font-medium transition-all flex items-center justify-between gap-2 ${
                        selected
                          ? 'bg-[#E6F0E8] border-[#9EC0A7] text-[#1A1A1A]'
                          : 'bg-[#FAF8F4] border-[#E6E2D9] text-[#4B4B48] hover:border-[#CBC5B8] hover:bg-white'
                      }`}
                    >
                      <span>{option}</span>
                      {selected && <Check className="w-4 h-4 text-[#2D583A] shrink-0" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            )}

            {step === 7 && (
              <div className="space-y-4">
                <div className="flex items-center gap-3 p-4 rounded-2xl border border-[#DDD8CE] bg-[#FAF8F4]">
                  <Clock className="w-5 h-5 text-[#4F4186] shrink-0" aria-hidden="true" />
                  <label htmlFor="daily-reminder-time" className="sr-only">
                    Daily reminder time
                  </label>
                  <input
                    id="daily-reminder-time"
                    type="time"
                    value={answers.dailyReminderTime}
                    onChange={(e) => updateAnswers({ dailyReminderTime: e.target.value })}
                    className="bg-transparent font-mono text-lg font-medium text-[#1A1A1A] focus:outline-none tabular-nums"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  {(['07:30', '09:00', '13:00', '19:30'] as const).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => updateAnswers({ dailyReminderTime: preset })}
                      className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-mono tabular-nums transition-colors ${
                        answers.dailyReminderTime === preset
                          ? 'bg-[#1A1A1A] border-[#1A1A1A] text-white'
                          : 'bg-white border-[#E6E2D9] text-[#575652] hover:border-[#CBC5B8]'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 8 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {TRACK_OPTIONS.map((option: TrackOption) => {
                  const selected = answers.trackingFocus.includes(option);
                  return (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleTrack(option)}
                      className={`min-h-[50px] px-4 py-3 rounded-2xl border text-left text-sm font-medium transition-all flex items-center justify-between gap-2 ${
                        selected
                          ? 'bg-[#ECE8F8] border-[#B9AEDB] text-[#1A1A1A]'
                          : 'bg-[#FAF8F4] border-[#E6E2D9] text-[#4B4B48] hover:border-[#CBC5B8] hover:bg-white'
                      }`}
                    >
                      <span>{option}</span>
                      {selected && <Check className="w-4 h-4 text-[#4F4186] shrink-0" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            )}

            {step === 9 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Dashboard style">
                {DASHBOARD_PREFERENCE_OPTIONS.map((opt) => {
                  const selected = answers.dashboardPreference === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() =>
                        updateAnswers({ dashboardPreference: opt.value as DashboardPreference })
                      }
                      className={`min-h-[96px] p-4 rounded-2xl border text-left transition-all flex flex-col justify-between gap-2 ${
                        selected
                          ? 'bg-[#E6EFF8] border-[#8FAFD0] text-[#1A1A1A]'
                          : 'bg-[#FAF8F4] border-[#E6E2D9] text-[#4B4B48] hover:border-[#CBC5B8] hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#1A1A1A]">{opt.value}</span>
                        {selected && <Check className="w-4 h-4 text-[#2C5178] shrink-0" aria-hidden="true" />}
                      </div>
                      <p className="text-xs text-[#575652] leading-relaxed">{opt.summary}</p>
                    </button>
                  );
                })}
              </div>
            )}

            {step === 10 && (
              <div className="space-y-2">
                <label htmlFor="useful-note" className="sr-only">
                  What would make Founder ARC genuinely useful to you?
                </label>
                <textarea
                  id="useful-note"
                  rows={4}
                  value={answers.usefulNote}
                  onChange={(e) => updateAnswers({ usefulNote: e.target.value })}
                  placeholder="Example: A calm daily check-in that shows what actually moved forward this week without overwhelming checklists."
                  className="w-full p-4 rounded-2xl border border-[#DDD8CE] bg-[#FAF8F4] text-sm sm:text-base text-[#1A1A1A] placeholder:text-[#8C8A82] focus:bg-white focus:border-[#4F4186] focus:outline-none resize-none leading-relaxed"
                />
              </div>
            )}
          </div>

          {/* Inline Validation / Save Errors */}
          {(validationError || saveError) && (
            <div
              role="alert"
              className="rounded-xl bg-[#FBF2F0] border border-[#E7C6BF] px-4 py-3 text-sm text-[#7A2E20]"
            >
              {validationError ?? saveError}
            </div>
          )}

          {/* Footer Navigation Controls */}
          <div className="pt-2 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleBack}
              disabled={step === 1 || isSaving}
              className="min-h-[48px] px-5 py-2.5 rounded-2xl border border-[#DDD8CE] bg-white hover:bg-[#FAF8F4] text-sm font-medium text-[#1A1A1A] flex items-center gap-2 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Previous</span>
            </button>

            <button
              type="button"
              onClick={handleNext}
              disabled={isSaving}
              className="min-h-[48px] px-6 py-2.5 rounded-2xl bg-[#1A1A1A] hover:bg-[#30302E] text-white text-sm font-medium flex items-center gap-2 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <span>
                {step === TOTAL_ONBOARDING_STEPS
                  ? isSaving
                    ? 'Saving...'
                    : mode === 'edit'
                      ? 'Save changes'
                      : 'Open my dashboard'
                  : 'Next'}
              </span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
