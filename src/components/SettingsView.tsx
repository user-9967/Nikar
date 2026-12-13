import React, { useState } from 'react';
import { Bell, Download, Flame, Moon, RefreshCw, Settings, Sun, X } from 'lucide-react';
import {
  applyReminderSchedule,
  sendTestReminder,
  type ReminderSettings,
} from '../lib/notifications';
import { CreatorFooter } from './CreatorFooter';
import {
  APP_VERSION,
  applyOtaUpdate,
  checkForAppUpdate,
  getActiveOtaVersion,
  type AppUpdateInfo,
} from '../lib/updater';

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
  onClose: () => void;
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
  onClose,
}) => {
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateResult, setUpdateResult] = useState<AppUpdateInfo | null>(null);
  const [updateMsg, setUpdateMsg] = useState<string | null>(null);

  const handleCheckUpdates = async () => {
    setCheckingUpdate(true);
    setUpdateMsg(null);
    const info = await checkForAppUpdate();
    setCheckingUpdate(false);
    if (info) {
      setUpdateResult(info);
      setUpdateMsg(`New version v${info.version} is available!`);
    } else {
      setUpdateResult(null);
      setUpdateMsg(`You are on the latest version (v${APP_VERSION}).`);
    }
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

  const inputStyle = {
    backgroundColor: 'var(--bg-elevated)',
    borderColor: 'var(--border-subtle)',
    color: 'var(--text-primary)',
  };

  return (
    <div
      className="fixed inset-0 z-[950] overflow-y-auto"
      style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}
    >
      <header
        className="sticky top-0 z-10 border-b px-4 py-3 backdrop-blur-md"
        style={{ backgroundColor: 'var(--bg-chrome)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="mx-auto flex max-w-lg items-center justify-between">
          <span className="flex items-center gap-2 text-base font-black">
            <Settings className="h-4 w-4" />
            SETTINGS
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 transition hover:opacity-70"
            style={{ color: 'var(--text-primary)' }}
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-lg space-y-4 p-4">
        {/* Profile & Goals */}
        <div
          className="rounded-2xl border p-4"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="mb-3 text-sm font-bold">Athlete Profile &amp; Goals</div>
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

          {statusMsg && <p className="text-xs font-bold">{statusMsg}</p>}
        </div>

        {/* Theme Toggle */}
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

        {/* App Version & Updates */}
        <div
          className="rounded-2xl border p-4"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                Installed Version
              </p>
              <p className="font-mono-stats text-sm font-black">
                NIKAR v{getActiveOtaVersion() || APP_VERSION}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCheckUpdates}
              disabled={checkingUpdate}
              className="flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition disabled:opacity-60"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${checkingUpdate ? 'animate-spin' : ''}`} />
              {checkingUpdate ? 'Checking...' : 'Check for Updates'}
            </button>
          </div>
          {updateMsg && (
            <p className="mt-2 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              {updateMsg}
            </p>
          )}
          {updateResult &&
            (updateResult.isOta && updateResult.bundleId ? (
              <button
                type="button"
                onClick={() => applyOtaUpdate(updateResult.bundleId!)}
                className="mt-2.5 inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
              >
                <Download className="h-3.5 w-3.5" />
                Reload to Apply v{updateResult.version}
              </button>
            ) : (
              <a
                href={updateResult.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2.5 inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
              >
                <Download className="h-3.5 w-3.5" />
                Download v{updateResult.version}
              </a>
            ))}
        </div>

        <CreatorFooter />
      </div>
    </div>
  );
};
