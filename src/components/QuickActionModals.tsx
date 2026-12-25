import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { TRACK_OPTIONS, WEEKDAYS } from '../constants/founder';
import {
  ActivityRecord,
  OnboardingAnswers,
  PriorityLevel,
  ReminderRecord,
  UserGoal,
} from '../types/founder';
import { formatLocalDateKey } from '../utils/founderLogic';
import { buildPersonalizedReminderMessage } from '../utils/insightsLogic';

export type ActiveModalType =
  | null
  | { kind: 'activity'; defaultDate: string; editItem?: ActivityRecord }
  | { kind: 'goal'; editItem?: UserGoal }
  | { kind: 'achievement' }
  | { kind: 'reminder'; editItem?: ReminderRecord };

interface QuickActionModalsProps {
  activeModal: ActiveModalType;
  goals: UserGoal[];
  onboarding: OnboardingAnswers;
  onClose: () => void;
  onSaveActivity: (payload: {
    id?: string;
    title: string;
    category: string;
    activityDate: string;
    activityTime?: string;
    priority: PriorityLevel;
    isMilestone: boolean;
    durationMinutes?: number;
    goalId?: string;
    notes?: string;
    completedNow: boolean;
  }) => Promise<void>;
  onSaveGoal: (payload: {
    id?: string;
    title: string;
    description?: string;
    category: string;
    priority: PriorityLevel;
    targetDate?: string;
  }) => Promise<void>;
  onSaveAchievement: (payload: {
    title: string;
    description?: string;
    achievedOn: string;
  }) => Promise<void>;
  onSaveReminder: (payload: {
    id?: string;
    title: string;
    message?: string;
    timeOfDay: string;
    cadence: 'daily' | 'weekdays' | 'once';
    recurringDays: string[];
  }) => Promise<void>;
}

export function QuickActionModals({
  activeModal,
  goals,
  onboarding,
  onClose,
  onSaveActivity,
  onSaveGoal,
  onSaveAchievement,
  onSaveReminder,
}: QuickActionModalsProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>('Projects');
  const [priority, setPriority] = useState<PriorityLevel>('medium');
  const [activityDate, setActivityDate] = useState(formatLocalDateKey(new Date()));
  const [activityTime, setActivityTime] = useState('09:00');
  const [duration, setDuration] = useState('30');
  const [goalId, setGoalId] = useState('');
  const [isMilestone, setIsMilestone] = useState(false);
  const [completedNow, setCompletedNow] = useState(false);
  const [targetDate, setTargetDate] = useState('');
  const [achievedOn, setAchievedOn] = useState(formatLocalDateKey(new Date()));
  const [timeOfDay, setTimeOfDay] = useState('09:00');
  const [cadence, setCadence] = useState<'daily' | 'weekdays' | 'once'>('daily');
  const [recurringDays, setRecurringDays] = useState<string[]>([...WEEKDAYS]);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!activeModal) return;
    setFormError(null);
    if (activeModal.kind === 'activity') {
      const item = activeModal.editItem;
      setTitle(item?.title ?? '');
      setDescription(item?.notes ?? '');
      setCategory(item?.category ?? 'Projects');
      setPriority(item?.priority ?? 'medium');
      setActivityDate(item?.activityDate ?? activeModal.defaultDate);
      setActivityTime(item?.activityTime ?? '09:00');
      setDuration(item?.durationMinutes ? String(item.durationMinutes) : '30');
      setGoalId(item?.goalId ?? '');
      setIsMilestone(Boolean(item?.isMilestone));
      setCompletedNow(Boolean(item?.completed));
    } else if (activeModal.kind === 'goal') {
      const item = activeModal.editItem;
      setTitle(item?.title ?? '');
      setDescription(item?.description ?? '');
      setCategory(item?.category ?? 'Projects');
      setPriority(item?.priority ?? 'medium');
      setTargetDate(item?.targetDate ?? '');
    } else if (activeModal.kind === 'achievement') {
      setTitle('');
      setDescription('');
      setAchievedOn(formatLocalDateKey(new Date()));
    } else if (activeModal.kind === 'reminder') {
      const item = activeModal.editItem;
      setTitle(item?.title ?? '');
      setDescription(item?.message ?? '');
      setTimeOfDay(item?.timeOfDay ?? onboarding.dailyReminderTime ?? '09:00');
      setCadence(item?.cadence ?? 'daily');
      setRecurringDays(item?.recurringDays ?? [...WEEKDAYS]);
    }
  }, [activeModal, onboarding.dailyReminderTime]);

  if (!activeModal) return null;

  function toggleDay(day: string) {
    setRecurringDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!activeModal) return;

    if (title.trim().length < 2) {
      setFormError('Please enter a title.');
      return;
    }

    setSubmitting(true);
    try {
      if (activeModal.kind === 'activity') {
        const parsedMinutes = duration.trim() ? Number(duration) : undefined;
        await onSaveActivity({
          id: activeModal.editItem?.id,
          title: title.trim(),
          category,
          activityDate,
          activityTime: activityTime || undefined,
          priority,
          isMilestone,
          durationMinutes:
            parsedMinutes && Number.isFinite(parsedMinutes) && parsedMinutes > 0
              ? Math.round(parsedMinutes)
              : undefined,
          goalId: goalId || undefined,
          notes: description.trim() || undefined,
          completedNow,
        });
      } else if (activeModal.kind === 'goal') {
        await onSaveGoal({
          id: activeModal.editItem?.id,
          title: title.trim(),
          description: description.trim() || undefined,
          category,
          priority,
          targetDate: targetDate || undefined,
        });
      } else if (activeModal.kind === 'achievement') {
        await onSaveAchievement({
          title: title.trim(),
          description: description.trim() || undefined,
          achievedOn,
        });
      } else if (activeModal.kind === 'reminder') {
        await onSaveReminder({
          id: activeModal.editItem?.id,
          title: title.trim(),
          message: description.trim() || undefined,
          timeOfDay,
          cadence,
          recurringDays: cadence === 'daily' ? recurringDays : cadence === 'weekdays' ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] : [],
        });
      }
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1A1A1A]/35 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-3xl border border-[#E6E2D9] shadow-[0_12px_40px_rgba(26,26,26,0.12)] p-6 space-y-5 animate-fade-slide"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-xl font-semibold text-[#1A1A1A]">
            {activeModal.kind === 'activity' &&
              (activeModal.editItem ? 'Edit activity' : 'Add activity')}
            {activeModal.kind === 'goal' && (activeModal.editItem ? 'Edit goal' : 'Add goal')}
            {activeModal.kind === 'achievement' && 'Log achievement'}
            {activeModal.kind === 'reminder' &&
              (activeModal.editItem ? 'Edit reminder' : 'New reminder')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#575652] hover:bg-[#F4F1EA]"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label htmlFor="modal-title" className="block text-sm font-medium text-[#1A1A1A]">
              Title
            </label>
            <input
              id="modal-title"
              type="text"
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                activeModal.kind === 'activity'
                  ? 'Draft onboarding copy'
                  : activeModal.kind === 'goal'
                    ? 'Ship first public beta'
                    : activeModal.kind === 'achievement'
                      ? 'Completed first user interview'
                      : 'Morning focus check-in'
              }
              className="w-full min-h-[46px] px-4 rounded-xl border border-[#DDD8CE] bg-[#FAF8F4] text-sm text-[#1A1A1A] placeholder:text-[#8C8A82] focus:bg-white focus:border-[#4F4186] focus:outline-none"
            />
          </div>

          {activeModal.kind === 'activity' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="modal-category" className="block text-sm font-medium text-[#1A1A1A]">
                    Category
                  </label>
                  <select
                    id="modal-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#DDD8CE] bg-[#FAF8F4] text-sm text-[#1A1A1A] focus:bg-white focus:border-[#4F4186] focus:outline-none"
                  >
                    {TRACK_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="modal-priority" className="block text-sm font-medium text-[#1A1A1A]">
                    Priority
                  </label>
                  <select
                    id="modal-priority"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#DDD8CE] bg-[#FAF8F4] text-sm text-[#1A1A1A] focus:bg-white focus:border-[#4F4186] focus:outline-none"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="modal-date" className="block text-sm font-medium text-[#1A1A1A]">
                    Date
                  </label>
                  <input
                    id="modal-date"
                    type="date"
                    value={activityDate}
                    onChange={(e) => setActivityDate(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#DDD8CE] bg-[#FAF8F4] font-mono text-xs text-[#1A1A1A] tabular-nums focus:bg-white focus:border-[#4F4186] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="modal-time" className="block text-sm font-medium text-[#1A1A1A]">
                    Time
                  </label>
                  <input
                    id="modal-time"
                    type="time"
                    value={activityTime}
                    onChange={(e) => setActivityTime(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#DDD8CE] bg-[#FAF8F4] font-mono text-xs text-[#1A1A1A] tabular-nums focus:bg-white focus:border-[#4F4186] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5 col-span-2 sm:col-span-1">
                  <label htmlFor="modal-duration" className="block text-sm font-medium text-[#1A1A1A]">
                    Minutes
                  </label>
                  <input
                    id="modal-duration"
                    type="number"
                    min={0}
                    max={600}
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#DDD8CE] bg-[#FAF8F4] font-mono text-sm text-[#1A1A1A] tabular-nums focus:bg-white focus:border-[#4F4186] focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="modal-goal" className="block text-sm font-medium text-[#1A1A1A]">
                  Linked goal
                </label>
                <select
                  id="modal-goal"
                  value={goalId}
                  onChange={(e) => setGoalId(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#DDD8CE] bg-[#FAF8F4] text-sm text-[#1A1A1A] focus:bg-white focus:border-[#4F4186] focus:outline-none"
                >
                  <option value="">None</option>
                  {goals.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="modal-notes" className="block text-sm font-medium text-[#1A1A1A]">
                  Notes (optional)
                </label>
                <textarea
                  id="modal-notes"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Context or key detail for this task"
                  className="w-full p-3 rounded-xl border border-[#DDD8CE] bg-[#FAF8F4] text-sm text-[#1A1A1A] placeholder:text-[#8C8A82] focus:bg-white focus:border-[#4F4186] focus:outline-none resize-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-1">
                <label className="flex items-center gap-2.5 min-h-[36px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isMilestone}
                    onChange={(e) => setIsMilestone(e.target.checked)}
                    className="w-4 h-4 accent-[#8C6D3B] rounded"
                  />
                  <span className="text-sm text-[#4B4B48]">Personal milestone</span>
                </label>
                <label className="flex items-center gap-2.5 min-h-[36px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={completedNow}
                    onChange={(e) => setCompletedNow(e.target.checked)}
                    className="w-4 h-4 accent-[#2D583A] rounded"
                  />
                  <span className="text-sm text-[#4B4B48]">Mark completed</span>
                </label>
              </div>
            </>
          )}

          {activeModal.kind === 'goal' && (
            <>
              <div className="space-y-1.5">
                <label htmlFor="goal-desc" className="block text-sm font-medium text-[#1A1A1A]">
                  Why it matters (optional)
                </label>
                <textarea
                  id="goal-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What does progress on this goal look like?"
                  className="w-full p-3 rounded-xl border border-[#DDD8CE] bg-[#FAF8F4] text-sm text-[#1A1A1A] placeholder:text-[#8C8A82] focus:bg-white focus:border-[#4F4186] focus:outline-none resize-none"
                />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="goal-category" className="block text-sm font-medium text-[#1A1A1A]">
                    Area
                  </label>
                  <select
                    id="goal-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#DDD8CE] bg-[#FAF8F4] text-sm text-[#1A1A1A] focus:bg-white focus:border-[#4F4186] focus:outline-none"
                  >
                    {TRACK_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="goal-priority" className="block text-sm font-medium text-[#1A1A1A]">
                    Priority
                  </label>
                  <select
                    id="goal-priority"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#DDD8CE] bg-[#FAF8F4] text-sm text-[#1A1A1A] focus:bg-white focus:border-[#4F4186] focus:outline-none"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <div className="space-y-1.5 col-span-2 sm:col-span-1">
                  <label htmlFor="goal-target" className="block text-sm font-medium text-[#1A1A1A]">
                    Target date
                  </label>
                  <input
                    id="goal-target"
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#DDD8CE] bg-[#FAF8F4] font-mono text-xs text-[#1A1A1A] focus:bg-white focus:border-[#4F4186] focus:outline-none"
                  />
                </div>
              </div>
            </>
          )}

          {activeModal.kind === 'achievement' && (
            <>
              <div className="space-y-1.5">
                <label htmlFor="ach-date" className="block text-sm font-medium text-[#1A1A1A]">
                  Date achieved
                </label>
                <input
                  id="ach-date"
                  type="date"
                  value={achievedOn}
                  onChange={(e) => setAchievedOn(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#DDD8CE] bg-[#FAF8F4] font-mono text-xs text-[#1A1A1A] focus:bg-white focus:border-[#4F4186] focus:outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="ach-desc" className="block text-sm font-medium text-[#1A1A1A]">
                  Note (optional)
                </label>
                <textarea
                  id="ach-desc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What made this moment meaningful?"
                  className="w-full p-3 rounded-xl border border-[#DDD8CE] bg-[#FAF8F4] text-sm text-[#1A1A1A] placeholder:text-[#8C8A82] focus:bg-white focus:border-[#4F4186] focus:outline-none resize-none"
                />
              </div>
            </>
          )}

          {activeModal.kind === 'reminder' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="reminder-time" className="block text-sm font-medium text-[#1A1A1A]">
                    Time
                  </label>
                  <input
                    id="reminder-time"
                    type="time"
                    value={timeOfDay}
                    onChange={(e) => setTimeOfDay(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#DDD8CE] bg-[#FAF8F4] font-mono text-sm text-[#1A1A1A] tabular-nums focus:bg-white focus:border-[#4F4186] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="reminder-cadence" className="block text-sm font-medium text-[#1A1A1A]">
                    Repeat
                  </label>
                  <select
                    id="reminder-cadence"
                    value={cadence}
                    onChange={(e) => setCadence(e.target.value as 'daily' | 'weekdays' | 'once')}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#DDD8CE] bg-[#FAF8F4] text-sm text-[#1A1A1A] focus:bg-white focus:border-[#4F4186] focus:outline-none"
                  >
                    <option value="daily">Selected days</option>
                    <option value="weekdays">Weekdays</option>
                    <option value="once">Once</option>
                  </select>
                </div>
              </div>

              {cadence === 'daily' && (
                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-[#575652]">Days</span>
                  <div className="grid grid-cols-7 gap-1.5">
                    {WEEKDAYS.map((day) => {
                      const active = recurringDays.includes(day);
                      return (
                        <button
                          key={day}
                          type="button"
                          aria-pressed={active}
                          onClick={() => toggleDay(day)}
                          className={`min-h-[38px] rounded-lg text-xs font-medium border transition-colors ${
                            active
                              ? 'bg-[#1A1A1A] border-[#1A1A1A] text-white'
                              : 'bg-[#FAF8F4] border-[#E6E2D9] text-[#575652] hover:bg-white'
                          }`}
                        >
                          {day.slice(0, 2)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="reminder-msg" className="block text-sm font-medium text-[#1A1A1A]">
                    Custom message
                  </label>
                  <button
                    type="button"
                    onClick={() => setDescription(buildPersonalizedReminderMessage(onboarding, goals))}
                    className="text-xs font-medium text-[#4F4186] hover:underline"
                  >
                    Suggest message
                  </button>
                </div>
                <textarea
                  id="reminder-msg"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Write a calm note to greet you at reminder time"
                  className="w-full p-3 rounded-xl border border-[#DDD8CE] bg-[#FAF8F4] text-sm text-[#1A1A1A] placeholder:text-[#8C8A82] focus:bg-white focus:border-[#4F4186] focus:outline-none resize-none"
                />
              </div>
            </>
          )}

          {formError && (
            <div
              role="alert"
              className="rounded-xl bg-[#FBF2F0] border border-[#E7C6BF] px-3.5 py-2.5 text-sm text-[#7A2E20]"
            >
              {formError}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 rounded-xl border border-[#DDD8CE] text-sm font-medium text-[#575652] hover:bg-[#FAF8F4]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] px-5 rounded-xl bg-[#1A1A1A] hover:bg-[#30302E] text-white text-sm font-medium disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
