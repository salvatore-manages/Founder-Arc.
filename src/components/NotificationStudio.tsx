import React, { useState } from 'react';
import { Bell, Plus, Shuffle, Sparkles, Trash2, Check } from 'lucide-react';
import {
  NotificationRule,
  RandomReminderSettings,
  ReminderTone,
  UserGoal,
} from '../types/founder';
import { ALL_REMINDER_TONES } from '../constants/ecosystem';
import { WEEKDAYS } from '../constants/founder';

interface NotificationStudioProps {
  rules: NotificationRule[];
  randomSettings: RandomReminderSettings;
  reminderTone: ReminderTone;
  customToneMessage: string;
  quietHoursStart: string;
  quietHoursEnd: string;
  timezone: string;
  petRemindersEnabled: boolean;
  browserNotificationsEnabled: boolean;
  goals: UserGoal[];
  onSaveRules: (rules: NotificationRule[]) => void;
  onSaveRandomSettings: (settings: RandomReminderSettings) => void;
  onSaveTone: (tone: ReminderTone, customMsg: string) => void;
  onSaveQuietHours: (start: string, end: string, timezone: string) => void;
  onTogglePetReminders: (enabled: boolean) => void;
  onToggleBrowserPush: () => void;
}

const TONE_KEYS: ReminderTone[] = [
  'friendly',
  'genz',
  'playful',
  'gentle',
  'professional',
  'direct',
  'motivational',
  'peaceful',
  'funny',
  'custom',
];

export const NotificationStudio: React.FC<NotificationStudioProps> = ({
  rules,
  randomSettings,
  reminderTone,
  customToneMessage,
  quietHoursStart,
  quietHoursEnd,
  timezone,
  petRemindersEnabled,
  browserNotificationsEnabled,
  goals,
  onSaveRules,
  onSaveRandomSettings,
  onSaveTone,
  onSaveQuietHours,
  onTogglePetReminders,
  onToggleBrowserPush,
}) => {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [timeOfDay, setTimeOfDay] = useState('09:30');
  const [repeat, setRepeat] = useState<'daily' | 'weekdays' | 'weekly' | 'once'>('daily');
  const [ruleTone, setRuleTone] = useState<ReminderTone>(reminderTone);
  const [linkedGoalId, setLinkedGoalId] = useState('');
  const [customMsgDraft, setCustomMsgDraft] = useState(customToneMessage);
  const [savedToast, setSavedToast] = useState<string | null>(null);

  const flash = (msg: string) => {
    setSavedToast(msg);
    setTimeout(() => setSavedToast((c) => (c === msg ? null : c)), 2200);
  };

  const handleAddRule = () => {
    const cleanTitle = title.trim();
    if (!cleanTitle) return;
    const sample = ALL_REMINDER_TONES[ruleTone].samples[0];
    const next: NotificationRule[] = [
      ...rules,
      {
        id: `nrule-${Date.now()}`,
        title: cleanTitle,
        message: message.trim() || sample,
        timeOfDay,
        days: repeat === 'weekdays' ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] : [...WEEKDAYS],
        timezone,
        repeat,
        linkedGoalId: linkedGoalId || undefined,
        tone: ruleTone,
        enabled: true,
      },
    ];
    onSaveRules(next);
    setTitle('');
    setMessage('');
    flash('Notification rule created');
  };

  const toggleDay = (day: string) => {
    const exists = randomSettings.eligibleDays.includes(day);
    const nextDays = exists
      ? randomSettings.eligibleDays.filter((d) => d !== day)
      : [...randomSettings.eligibleDays, day];
    onSaveRandomSettings({ ...randomSettings, eligibleDays: nextDays });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#524F49] max-w-2xl">
          Pick your voice across 10 tones, schedule custom reminders, set quiet hours, or enable optional randomized check-ins.
        </p>
        {savedToast && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#181715] text-white px-3.5 py-1.5 text-xs font-medium">
            <Check className="w-3.5 h-3.5" /> {savedToast}
          </span>
        )}
      </div>

      {/* 1. Device Alerts & Quiet Hours */}
      <section className="fa-surface border p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#524F49]" />
            <h3 className="font-display text-lg font-bold">Delivery &amp; Quiet Hours</h3>
          </div>
          <button
            type="button"
            onClick={onToggleBrowserPush}
            className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              browserNotificationsEnabled
                ? 'bg-[#E4F0E6] text-[#275435]'
                : 'bg-[#181715] text-white'
            }`}
          >
            {browserNotificationsEnabled ? 'Device alerts active' : 'Enable device alerts'}
          </button>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          <label className="text-xs text-[#524F49] space-y-1">
            <span>Quiet Hours Start</span>
            <input
              type="time"
              value={quietHoursStart}
              onChange={(e) => onSaveQuietHours(e.target.value, quietHoursEnd, timezone)}
              className="w-full px-3 py-2 text-sm rounded-xl border border-[#CFC6B6] bg-white"
            />
          </label>
          <label className="text-xs text-[#524F49] space-y-1">
            <span>Quiet Hours End</span>
            <input
              type="time"
              value={quietHoursEnd}
              onChange={(e) => onSaveQuietHours(quietHoursStart, e.target.value, timezone)}
              className="w-full px-3 py-2 text-sm rounded-xl border border-[#CFC6B6] bg-white"
            />
          </label>
          <label className="text-xs text-[#524F49] space-y-1">
            <span>Timezone</span>
            <input
              type="text"
              value={timezone}
              onChange={(e) => onSaveQuietHours(quietHoursStart, quietHoursEnd, e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-xl border border-[#CFC6B6] bg-white"
            />
          </label>
        </div>

        <label className="flex items-center justify-between gap-3 pt-2 border-t border-[#ECE6DB] cursor-pointer">
          <div>
            <p className="text-sm font-semibold text-[#181715] inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#96411C]" /> Companion Playful Nudges
            </p>
            <p className="text-xs text-[#6D6961]">
              Opt-in to occasional encouraging speech bubbles from your living companion. Off by default.
            </p>
          </div>
          <input
            type="checkbox"
            checked={petRemindersEnabled}
            onChange={(e) => {
              onTogglePetReminders(e.target.checked);
              flash(e.target.checked ? 'Companion nudges enabled' : 'Companion nudges muted');
            }}
            className="w-4 h-4 accent-[#181715]"
          />
        </label>
      </section>

      {/* 2. 10 Notification Tones */}
      <section className="fa-surface border p-5 sm:p-6 space-y-4">
        <h3 className="font-display text-lg font-bold">Choose Your Reminder Voice (10 Tones)</h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2">
          {TONE_KEYS.map((tone) => {
            const active = reminderTone === tone;
            return (
              <button
                key={tone}
                type="button"
                onClick={() => {
                  onSaveTone(tone, customMsgDraft);
                  flash(`Tone: ${ALL_REMINDER_TONES[tone].label}`);
                }}
                className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#181715] text-white border-[#181715]'
                    : 'bg-white text-[#181715] border-[#E2DBCF] hover:border-[#CFC6B6]'
                }`}
              >
                <p className="text-xs font-semibold">{ALL_REMINDER_TONES[tone].label}</p>
                <p className={`text-[11px] mt-1 line-clamp-2 ${active ? 'text-white/75' : 'text-[#6D6961]'}`}>
                  {ALL_REMINDER_TONES[tone].samples[0]}
                </p>
              </button>
            );
          })}
        </div>
        {reminderTone === 'custom' && (
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={customMsgDraft}
              onChange={(e) => setCustomMsgDraft(e.target.value)}
              placeholder="Write your own custom reminder message..."
              className="flex-1 min-w-[220px] px-3 py-2 text-sm rounded-xl border border-[#CFC6B6] bg-white"
            />
            <button
              type="button"
              onClick={() => {
                onSaveTone('custom', customMsgDraft.trim());
                flash('Custom message saved');
              }}
              className="px-4 py-2 rounded-xl bg-[#181715] text-white text-xs font-semibold cursor-pointer"
            >
              Save voice
            </button>
          </div>
        )}
      </section>

      {/* 3. Optional Randomized Reminders */}
      <section className="fa-surface border p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Shuffle className="w-4 h-4 text-[#524F49]" />
            <h3 className="font-display text-lg font-bold">Optional Randomized Reminders</h3>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={randomSettings.enabled}
              onChange={(e) => onSaveRandomSettings({ ...randomSettings, enabled: e.target.checked })}
              className="w-4 h-4 accent-[#181715]"
            />
            {randomSettings.enabled ? 'Enabled' : 'Disabled'}
          </label>
        </div>

        <p className="text-xs text-[#524F49]">
          Receive up to your chosen max gentle nudges at random moments strictly inside your allowed window and outside quiet hours.
        </p>

        <div className="grid sm:grid-cols-4 gap-3">
          <label className="text-xs text-[#524F49] space-y-1">
            <span>Window Start</span>
            <input
              type="time"
              value={randomSettings.startTime}
              onChange={(e) => onSaveRandomSettings({ ...randomSettings, startTime: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-xl border border-[#CFC6B6] bg-white"
            />
          </label>
          <label className="text-xs text-[#524F49] space-y-1">
            <span>Window End</span>
            <input
              type="time"
              value={randomSettings.endTime}
              onChange={(e) => onSaveRandomSettings({ ...randomSettings, endTime: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-xl border border-[#CFC6B6] bg-white"
            />
          </label>
          <label className="text-xs text-[#524F49] space-y-1">
            <span>Max Per Day</span>
            <input
              type="number"
              min={1}
              max={5}
              value={randomSettings.maxPerDay}
              onChange={(e) =>
                onSaveRandomSettings({
                  ...randomSettings,
                  maxPerDay: Math.min(5, Math.max(1, Number(e.target.value) || 1)),
                })
              }
              className="w-full px-3 py-2 text-sm rounded-xl border border-[#CFC6B6] bg-white"
            />
          </label>
          <label className="text-xs text-[#524F49] space-y-1">
            <span>Message Style</span>
            <select
              value={randomSettings.style}
              onChange={(e) =>
                onSaveRandomSettings({ ...randomSettings, style: e.target.value as ReminderTone })
              }
              className="w-full px-3 py-2 text-sm rounded-xl border border-[#CFC6B6] bg-white"
            >
              {TONE_KEYS.map((t) => (
                <option key={t} value={t}>{ALL_REMINDER_TONES[t].label}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {WEEKDAYS.map((day) => {
            const active = randomSettings.eligibleDays.includes(day);
            return (
              <button
                key={day}
                type="button"
                onClick={() => toggleDay(day)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  active ? 'bg-[#181715] text-white border-[#181715]' : 'bg-white text-[#524F49] border-[#E2DBCF]'
                }`}
              >
                {day}
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. Scheduled Notification Rules CRUD */}
      <section className="fa-surface border p-5 sm:p-6 space-y-4">
        <h3 className="font-display text-lg font-bold">Custom Scheduled Rules</h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Rule title..."
            className="px-3 py-2 text-sm rounded-xl border border-[#CFC6B6] bg-white lg:col-span-2"
          />
          <input
            type="time"
            value={timeOfDay}
            onChange={(e) => setTimeOfDay(e.target.value)}
            className="px-3 py-2 text-sm rounded-xl border border-[#CFC6B6] bg-white"
          />
          <select
            value={repeat}
            onChange={(e) => setRepeat(e.target.value as 'daily' | 'weekdays' | 'weekly' | 'once')}
            className="px-3 py-2 text-sm rounded-xl border border-[#CFC6B6] bg-white"
          >
            <option value="daily">Daily</option>
            <option value="weekdays">Weekdays</option>
            <option value="weekly">Weekly</option>
            <option value="once">Once</option>
          </select>
          <select
            value={ruleTone}
            onChange={(e) => setRuleTone(e.target.value as ReminderTone)}
            className="px-3 py-2 text-sm rounded-xl border border-[#CFC6B6] bg-white"
          >
            {TONE_KEYS.map((t) => (
              <option key={t} value={t}>{ALL_REMINDER_TONES[t].label}</option>
            ))}
          </select>
        </div>
        <div className="grid sm:grid-cols-3 gap-2.5">
          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Optional custom message..."
            className="px-3 py-2 text-sm rounded-xl border border-[#CFC6B6] bg-white sm:col-span-2"
          />
          <select
            value={linkedGoalId}
            onChange={(e) => setLinkedGoalId(e.target.value)}
            className="px-3 py-2 text-sm rounded-xl border border-[#CFC6B6] bg-white"
          >
            <option value="">No linked goal</option>
            {goals.filter((g) => g.status === 'active').map((g) => (
              <option key={g.id} value={g.id}>{g.title}</option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={handleAddRule}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#181715] text-white text-xs font-semibold cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Add scheduled rule
        </button>

        {rules.length === 0 ? (
          <p className="text-sm text-[#6D6961] pt-1">
            No custom rules added yet. Create one above to tailor your daily founder rhythm.
          </p>
        ) : (
          <div className="space-y-2 pt-2">
            {rules.map((r) => (
              <div key={r.id} className="p-3.5 rounded-xl border border-[#E2DBCF] bg-[#FBF8F1] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#181715]">
                    {r.title} <span className="text-xs font-normal text-[#6D6961]">· {r.timeOfDay} ({r.repeat})</span>
                  </p>
                  <p className="text-xs text-[#524F49] mt-0.5">{r.message}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSaveRules(rules.map((x) => (x.id === r.id ? { ...x, enabled: !x.enabled } : x)))}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                      r.enabled ? 'bg-[#E4F0E6] text-[#275435]' : 'bg-white text-[#6D6961] border border-[#E2DBCF]'
                    }`}
                  >
                    {r.enabled ? 'On' : 'Paused'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSaveRules(rules.filter((x) => x.id !== r.id))}
                    className="p-1.5 text-[#6D6961] hover:text-[#A63A32] cursor-pointer"
                    aria-label={`Delete ${r.title}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
