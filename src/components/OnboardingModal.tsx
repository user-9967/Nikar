import React, { useState } from 'react';
import { Bell, CheckCircle2, HardDrive, Mail } from 'lucide-react';
import {
  calculateRecommendedCalories,
  type AthleteProfile,
  type StoragePreferences,
} from '../lib/backup';
import { applyReminderSchedule, type ReminderSettings } from '../lib/notifications';
import { BrandLogo } from './BrandLogo';

interface Props {
  initialProfile: AthleteProfile;
  onComplete: (
    profile: AthleteProfile,
    storage: StoragePreferences,
    reminders: ReminderSettings
  ) => void;
}

export const OnboardingModal: React.FC<Props> = ({ initialProfile, onComplete }) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  const [name, setName] = useState(initialProfile.name === 'athlete' ? '' : initialProfile.name);
  const [age, setAge] = useState(String(initialProfile.age));
  const [weightKg, setWeightKg] = useState(String(initialProfile.weightKg));
  const [heightCm, setHeightCm] = useState(String(initialProfile.heightCm));
  const [goal, setGoal] = useState<AthleteProfile['goal']>(initialProfile.goal);

  const [unit, setUnit] = useState<'km' | 'mi'>(initialProfile.unit);
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [reminderTime, setReminderTime] = useState('07:00');
  const [hydrationEnabled, setHydrationEnabled] = useState(false);

  const [storageMode, setStorageMode] = useState<'device' | 'google'>('device');
  const [googleEmail, setGoogleEmail] = useState('');
  const [googleConsent, setGoogleConsent] = useState(false);

  const recommendedCalories = calculateRecommendedCalories(
    Number(weightKg) || 70,
    Number(heightCm) || 175,
    Number(age) || 24,
    goal
  );

  const handleFinish = async () => {
    const profile: AthleteProfile = {
      name: name.trim() || 'athlete',
      age: Number(age) || 24,
      weightKg: Number(weightKg) || 70,
      heightCm: Number(heightCm) || 175,
      goal,
      calorieGoal: recommendedCalories,
      waterGoalMl: Math.round((Number(weightKg) || 70) * 35),
      unit,
    };

    const reminders: ReminderSettings = {
      enabled: reminderEnabled,
      time: reminderTime,
      hydrationEnabled,
    };
    await applyReminderSchedule(reminders);

    const storage: StoragePreferences = {
      mode: storageMode === 'google' && googleConsent ? 'google' : 'device',
      googleEmail: storageMode === 'google' && googleConsent ? googleEmail.trim() : '',
      autoDailyBackup: storageMode === 'google' && googleConsent,
      lastBackupDate: '',
    };

    onComplete(profile, storage, reminders);
  };

  const inputStyle = {
    backgroundColor: 'var(--bg-elevated)',
    borderColor: 'var(--border-subtle)',
    color: 'var(--text-primary)',
  };

  return (
    <div className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/90 p-4 backdrop-blur-md">
      <div
        className="w-full max-w-md space-y-4 rounded-2xl border p-5 shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-primary)',
        }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BrandLogo className="h-9 w-9" />
            <div>
              <h2 className="text-lg font-black tracking-tight">WELCOME TO NIKAR</h2>
              <p className="text-[11px] font-bold" style={{ color: 'var(--text-muted)' }}>
                Step {step} of 3 • Athlete Setup
              </p>
            </div>
          </div>
        </div>

        {step === 1 && (
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                Your Athlete Name
              </label>
              <input
                type="text"
                placeholder="e.g. Alex"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-sm font-bold"
                style={inputStyle}
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="mb-1 block text-[11px] font-bold" style={{ color: 'var(--text-muted)' }}>
                  Age
                </label>
                <input
                  type="number"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-sm font-bold"
                  style={inputStyle}
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold" style={{ color: 'var(--text-muted)' }}>
                  Weight (kg)
                </label>
                <input
                  type="number"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-sm font-bold"
                  style={inputStyle}
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold" style={{ color: 'var(--text-muted)' }}>
                  Height (cm)
                </label>
                <input
                  type="number"
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-sm font-bold"
                  style={inputStyle}
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                Primary Goal
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'fitness', label: 'Daily Fitness' },
                  { id: 'endurance', label: 'Endurance Run' },
                  { id: 'cut', label: 'Fat Loss' },
                  { id: 'bulk', label: 'Muscle Gain' },
                ].map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGoal(g.id as AthleteProfile['goal'])}
                    className="rounded-xl border py-2 text-xs font-bold transition"
                    style={
                      goal === g.id
                        ? {
                            backgroundColor: 'var(--accent)',
                            color: 'var(--accent-text)',
                            borderColor: 'var(--accent)',
                          }
                        : {
                            backgroundColor: 'var(--bg-elevated)',
                            color: 'var(--text-muted)',
                            borderColor: 'var(--border-subtle)',
                          }
                    }
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setStep(2)}
              className="w-full rounded-xl py-3 text-sm font-black"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
            >
              Next: Goals &amp; Reminders
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            <div
              className="rounded-xl border p-3 text-xs"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
            >
              <p className="font-bold">Recommended Daily Targets</p>
              <p className="mt-1" style={{ color: 'var(--text-muted)' }}>
                Calories: <strong style={{ color: 'var(--text-primary)' }}>{recommendedCalories} kcal</strong> •
                Water: <strong style={{ color: 'var(--text-primary)' }}>{Math.round((Number(weightKg) || 70) * 35)} ml</strong>
              </p>
            </div>

            <div className="flex items-center justify-between text-sm">
              <span className="font-bold">Distance Unit</span>
              <div className="flex gap-1.5">
                {(['km', 'mi'] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setUnit(u)}
                    className="rounded-lg px-3 py-1 text-xs font-bold uppercase"
                    style={
                      unit === u
                        ? { backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }
                        : { backgroundColor: 'var(--bg-elevated)', color: 'var(--text-muted)' }
                    }
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>

            <div
              className="space-y-2 rounded-xl border p-3"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
            >
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-xs font-bold">
                  <Bell className="h-4 w-4" />
                  Daily Workout Reminder
                </span>
                <button
                  type="button"
                  onClick={() => setReminderEnabled((r) => !r)}
                  className="rounded-lg px-2.5 py-1 text-[11px] font-bold"
                  style={
                    reminderEnabled
                      ? { backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }
                      : { backgroundColor: 'var(--bg-card)', color: 'var(--text-muted)' }
                  }
                >
                  {reminderEnabled ? 'ON' : 'OFF'}
                </button>
              </div>
              {reminderEnabled && (
                <div className="flex items-center justify-between text-xs">
                  <span style={{ color: 'var(--text-muted)' }}>Reminder Time</span>
                  <input
                    type="time"
                    value={reminderTime}
                    onChange={(e) => setReminderTime(e.target.value)}
                    className="rounded-lg border px-2 py-1 text-xs font-bold"
                    style={inputStyle}
                  />
                </div>
              )}
              <div className="flex items-center justify-between text-xs">
                <span style={{ color: 'var(--text-muted)' }}>Hourly Hydration Reminder</span>
                <button
                  type="button"
                  onClick={() => setHydrationEnabled((h) => !h)}
                  className="rounded-lg px-2.5 py-1 text-[11px] font-bold"
                  style={
                    hydrationEnabled
                      ? { backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }
                      : { backgroundColor: 'var(--bg-card)', color: 'var(--text-muted)' }
                  }
                >
                  {hydrationEnabled ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="flex-1 rounded-xl border py-2.5 text-sm font-bold"
                style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="flex-1 rounded-xl py-2.5 text-sm font-black"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
              >
                Next: Data Storage
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3">
            <p className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
              Choose how you want to store your runs, workouts, and diet history:
            </p>

            <button
              type="button"
              onClick={() => setStorageMode('device')}
              className="flex w-full items-start gap-3 rounded-xl border p-3 text-left transition"
              style={
                storageMode === 'device'
                  ? {
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--accent)',
                    }
                  : {
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-subtle)',
                    }
              }
            >
              <HardDrive className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="text-xs font-black">Save on This Phone Only</p>
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  100% private. Everything stays on your device automatically.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setStorageMode('google')}
              className="flex w-full items-start gap-3 rounded-xl border p-3 text-left transition"
              style={
                storageMode === 'google'
                  ? {
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--accent)',
                    }
                  : {
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-subtle)',
                    }
              }
            >
              <Mail className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="text-xs font-black">Daily Backup with Google Account</p>
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Save your daily progress to your Google Drive / Files with your permission.
                </p>
              </div>
            </button>

            {storageMode === 'google' && (
              <div
                className="space-y-2 rounded-xl border p-3"
                style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
              >
                <input
                  type="email"
                  placeholder="Your Google email (e.g. name@gmail.com)"
                  value={googleEmail}
                  onChange={(e) => setGoogleEmail(e.target.value)}
                  className="w-full rounded-lg border px-3 py-2 text-xs font-bold"
                  style={inputStyle}
                />
                <label className="flex cursor-pointer items-start gap-2 text-[11px]">
                  <input
                    type="checkbox"
                    checked={googleConsent}
                    onChange={(e) => setGoogleConsent(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    I grant NIKAR permission to prepare a daily backup for my Google account.
                  </span>
                </label>
              </div>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="flex-1 rounded-xl border py-2.5 text-sm font-bold"
                style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleFinish}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-black"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
              >
                <CheckCircle2 className="h-4 w-4" />
                Start Training
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
