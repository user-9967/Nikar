import React, { useState } from 'react';
import {
  Bell,
  Cloud,
  Download,
  Flame,
  HardDrive,
  LogOut,
  Mail,
  Moon,
  Settings,
  Sun,
  Upload,
} from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  exportAllDataBackup,
  restoreDataBackup,
  type StoragePreferences,
} from '../lib/backup';
import {
  applyReminderSchedule,
  sendTestReminder,
  type ReminderSettings,
} from '../lib/notifications';

interface Props {
  theme: 'stealth' | 'energetic';
  onToggleTheme: () => void;
  calorieGoal: number;
  onCalorieGoalChange: (val: number) => void;
  waterGoalMl: number;
  onWaterGoalChange: (val: number) => void;
  unit: 'km' | 'mi';
  onUnitChange: (val: 'km' | 'mi') => void;
  username: string;
  onUsernameChange: (val: string) => void;
  reminders: ReminderSettings;
  onRemindersChange: (val: ReminderSettings) => void;
  storagePrefs: StoragePreferences;
  onStoragePrefsChange: (val: StoragePreferences) => void;
  onDataRestored: () => void;
  cloudUserId: string;
  onCloudAuthChange: (uid: string) => void;
}

export const SettingsView: React.FC<Props> = ({
  theme,
  onToggleTheme,
  calorieGoal,
  onCalorieGoalChange,
  waterGoalMl,
  onWaterGoalChange,
  unit,
  onUnitChange,
  username,
  onUsernameChange,
  reminders,
  onRemindersChange,
  storagePrefs,
  onStoragePrefsChange,
  onDataRestored,
  cloudUserId,
  onCloudAuthChange,
}) => {
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [cloudEmail, setCloudEmail] = useState('');
  const [cloudPassword, setCloudPassword] = useState('');

  const handleCloudAuth = async (mode: 'signin' | 'signup') => {
    if (!supabase) return;
    setStatusMsg(null);
    const fn =
      mode === 'signin'
        ? supabase.auth.signInWithPassword({ email: cloudEmail, password: cloudPassword })
        : supabase.auth.signUp({ email: cloudEmail, password: cloudPassword });
    const { data, error } = await fn;
    if (error) {
      setStatusMsg(error.message);
      return;
    }
    if (data.user) {
      onCloudAuthChange(data.user.id);
      setStatusMsg('Cloud sync enabled! Your daily workouts & diet now sync automatically.');
    }
  };

  const handleCloudSignOut = async () => {
    await supabase?.auth.signOut();
    onCloudAuthChange('demo-user');
    setStatusMsg('Switched back to phone-only storage.');
  };

  const updateReminders = async (next: ReminderSettings) => {
    onRemindersChange(next);
    const ok = await applyReminderSchedule(next);
    if (!ok && (next.enabled || next.hydrationEnabled)) {
      setStatusMsg('Please allow Notifications in your phone settings for reminders.');
    } else {
      setStatusMsg(null);
    }
  };

  const handleTestNotification = async () => {
    const ok = await sendTestReminder();
    setStatusMsg(
      ok
        ? 'Test reminder sent! Check your notification bar.'
        : 'Notification permission not granted yet.'
    );
  };

  const handleBackupNow = async () => {
    const date = await exportAllDataBackup(
      storagePrefs.mode === 'google' ? storagePrefs.googleEmail : undefined
    );
    onStoragePrefsChange({ ...storagePrefs, lastBackupDate: date });
    setStatusMsg(`Backup ready (${date}). Save to your Google Drive or Files!`);
  };

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ok = await restoreDataBackup(file);
    if (ok) {
      onDataRestored();
      setStatusMsg('Backup restored successfully!');
    } else {
      setStatusMsg('Could not read that backup file.');
    }
  };

  const inputStyle = {
    backgroundColor: 'var(--bg-elevated)',
    borderColor: 'var(--border-subtle)',
    color: 'var(--text-primary)',
  };

  return (
    <div className="space-y-4">
      {/* Profile & Goals */}
      <div
        className="rounded-2xl border p-4"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="mb-3 flex items-center gap-2 text-sm font-bold">
          <Settings className="h-4 w-4" />
          Athlete Profile &amp; Goals
        </div>
        <div className="space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span style={{ color: 'var(--text-muted)' }}>Athlete Name</span>
            <input
              type="text"
              value={username}
              placeholder="athlete"
              onChange={(e) => onUsernameChange(e.target.value)}
              className="w-36 rounded-lg border px-2.5 py-1 text-right text-sm font-bold"
              style={inputStyle}
            />
          </div>
          <div className="flex items-center justify-between text-sm">
            <span style={{ color: 'var(--text-muted)' }}>Daily Calorie Target</span>
            <input
              type="number"
              value={calorieGoal}
              onChange={(e) => onCalorieGoalChange(Number(e.target.value) || 2200)}
              className="w-24 rounded-lg border px-2.5 py-1 text-right text-sm font-bold"
              style={inputStyle}
            />
          </div>
          <div className="flex items-center justify-between text-sm">
            <span style={{ color: 'var(--text-muted)' }}>Daily Water Target (ml)</span>
            <input
              type="number"
              value={waterGoalMl}
              onChange={(e) => onWaterGoalChange(Number(e.target.value) || 3000)}
              className="w-24 rounded-lg border px-2.5 py-1 text-right text-sm font-bold"
              style={inputStyle}
            />
          </div>
          <div className="flex items-center justify-between text-sm">
            <span style={{ color: 'var(--text-muted)' }}>Distance Unit</span>
            <div className="flex gap-1">
              {(['km', 'mi'] as const).map((u) => (
                <button
                  key={u}
                  onClick={() => onUnitChange(u)}
                  className="rounded-lg px-3 py-1 text-xs font-bold uppercase transition"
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
        </div>
      </div>

      {/* Daily Reminders */}
      <div
        className="space-y-3 rounded-2xl border p-4"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-sm font-bold">
            <Bell className="h-4 w-4" />
            Daily Reminders
          </span>
          <button
            type="button"
            onClick={handleTestNotification}
            className="rounded-lg border px-2.5 py-1 text-[11px] font-bold"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
          >
            Test Alert
          </button>
        </div>

        <div className="flex items-center justify-between text-sm">
          <span style={{ color: 'var(--text-muted)' }}>Daily Workout Reminder</span>
          <button
            type="button"
            onClick={() => updateReminders({ ...reminders, enabled: !reminders.enabled })}
            className="rounded-lg px-3 py-1 text-xs font-bold"
            style={
              reminders.enabled
                ? { backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }
                : { backgroundColor: 'var(--bg-elevated)', color: 'var(--text-muted)' }
            }
          >
            {reminders.enabled ? 'ON' : 'OFF'}
          </button>
        </div>

        {reminders.enabled && (
          <div className="flex items-center justify-between text-sm">
            <span style={{ color: 'var(--text-muted)' }}>Reminder Time</span>
            <input
              type="time"
              value={reminders.time}
              onChange={(e) => updateReminders({ ...reminders, time: e.target.value })}
              className="rounded-lg border px-2.5 py-1 text-sm font-bold"
              style={inputStyle}
            />
          </div>
        )}

        <div className="flex items-center justify-between text-sm">
          <span style={{ color: 'var(--text-muted)' }}>Hourly Hydration Reminder</span>
          <button
            type="button"
            onClick={() =>
              updateReminders({ ...reminders, hydrationEnabled: !reminders.hydrationEnabled })
            }
            className="rounded-lg px-3 py-1 text-xs font-bold"
            style={
              reminders.hydrationEnabled
                ? { backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }
                : { backgroundColor: 'var(--bg-elevated)', color: 'var(--text-muted)' }
            }
          >
            {reminders.hydrationEnabled ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>

      {/* Data Storage & Daily Google Backup */}
      <div
        className="space-y-3 rounded-2xl border p-4"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center gap-2 text-sm font-bold">
          <HardDrive className="h-4 w-4" />
          Data Storage &amp; Daily Backup
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() =>
              onStoragePrefsChange({ ...storagePrefs, mode: 'device', autoDailyBackup: false })
            }
            className="flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold"
            style={
              storagePrefs.mode === 'device'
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
            <HardDrive className="h-3.5 w-3.5" />
            This Phone
          </button>
          <button
            type="button"
            onClick={() =>
              onStoragePrefsChange({ ...storagePrefs, mode: 'google', autoDailyBackup: true })
            }
            className="flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold"
            style={
              storagePrefs.mode === 'google'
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
            <Mail className="h-3.5 w-3.5" />
            Google Account
          </button>
        </div>

        {storagePrefs.mode === 'google' && (
          <div className="space-y-2">
            <input
              type="email"
              placeholder="Google email (e.g. name@gmail.com)"
              value={storagePrefs.googleEmail}
              onChange={(e) =>
                onStoragePrefsChange({ ...storagePrefs, googleEmail: e.target.value })
              }
              className="w-full rounded-xl border px-3 py-2 text-xs font-bold"
              style={inputStyle}
            />
            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              With your access, NIKAR prepares a daily backup you can save straight to Google Drive.
              {storagePrefs.lastBackupDate
                ? ` Last backup: ${storagePrefs.lastBackupDate}`
                : ''}
            </p>
          </div>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleBackupNow}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
          >
            <Download className="h-3.5 w-3.5" />
            Backup Now
          </button>
          <label
            className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
          >
            <Upload className="h-3.5 w-3.5" />
            Restore
            <input type="file" accept=".json,application/json" onChange={handleRestore} className="hidden" />
          </label>
        </div>

        {statusMsg && <p className="text-xs font-bold">{statusMsg}</p>}

        {isSupabaseConfigured && (
          <div
            className="space-y-2 rounded-xl border p-3"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-black">
                <Cloud className="h-3.5 w-3.5" />
                Live Cloud Sync Account
              </span>
              {cloudUserId !== 'demo-user' && (
                <button
                  type="button"
                  onClick={handleCloudSignOut}
                  className="flex items-center gap-1 text-[11px] font-bold underline"
                >
                  <LogOut className="h-3 w-3" />
                  Sign Out
                </button>
              )}
            </div>
            {cloudUserId === 'demo-user' ? (
              <div className="space-y-2">
                <input
                  type="email"
                  placeholder="Cloud account email"
                  value={cloudEmail}
                  onChange={(e) => setCloudEmail(e.target.value)}
                  className="w-full rounded-lg border px-2.5 py-1.5 text-xs font-bold"
                  style={inputStyle}
                />
                <input
                  type="password"
                  placeholder="Password"
                  value={cloudPassword}
                  onChange={(e) => setCloudPassword(e.target.value)}
                  className="w-full rounded-lg border px-2.5 py-1.5 text-xs font-bold"
                  style={inputStyle}
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleCloudAuth('signin')}
                    className="flex-1 rounded-lg py-1.5 text-xs font-bold"
                    style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCloudAuth('signup')}
                    className="flex-1 rounded-lg border py-1.5 text-xs font-bold"
                    style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
                  >
                    Create Account
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-[11px] font-bold" style={{ color: 'var(--text-muted)' }}>
                Active — all runs, gym sessions, and meals sync automatically.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Theme Toggle in Settings */}
      <div
        className="rounded-2xl border p-4"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="mb-2 flex items-center gap-2 text-sm font-bold">
          <Flame className="h-4 w-4" />
          Theme
        </div>
        <p className="mb-3 text-xs" style={{ color: 'var(--text-muted)' }}>
          Switch between Dark Mode and Red Energy Mode.
        </p>
        <button
          onClick={onToggleTheme}
          className="flex w-full items-center justify-between rounded-xl border px-4 py-3 text-sm font-bold transition"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          <span className="flex items-center gap-2">
            {theme === 'stealth' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            {theme === 'stealth' ? 'Dark Mode' : 'Red Energy Mode'}
          </span>
          <span
            className="rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
          >
            Switch
          </span>
        </button>
      </div>
    </div>
  );
};
