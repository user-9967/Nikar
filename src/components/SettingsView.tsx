import React from 'react';
import { Flame, Moon, Settings, ShieldCheck, Smartphone, Sun } from 'lucide-react';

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
  isCloudConnected: boolean;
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
  isCloudConnected,
}) => {
  return (
    <div className="space-y-4">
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
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
          </div>
          <div className="flex items-center justify-between text-sm">
            <span style={{ color: 'var(--text-muted)' }}>Daily Calorie Target</span>
            <input
              type="number"
              value={calorieGoal}
              onChange={(e) => onCalorieGoalChange(Number(e.target.value) || 2200)}
              className="w-24 rounded-lg border px-2.5 py-1 text-right text-sm font-bold"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
          </div>
          <div className="flex items-center justify-between text-sm">
            <span style={{ color: 'var(--text-muted)' }}>Daily Water Target (ml)</span>
            <input
              type="number"
              value={waterGoalMl}
              onChange={(e) => onWaterGoalChange(Number(e.target.value) || 3000)}
              className="w-24 rounded-lg border px-2.5 py-1 text-right text-sm font-bold"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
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

      <div
        className="rounded-2xl border p-4 text-xs"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-muted)',
        }}
      >
        <div className="mb-1 flex items-center gap-2 font-bold" style={{ color: 'var(--text-primary)' }}>
          <ShieldCheck className="h-4 w-4" />
          App &amp; Backup
        </div>
        <p>
          History Backup: {isCloudConnected ? 'Synced to your account' : 'Saved automatically on this device'}
        </p>
        <p className="mt-1 flex items-center gap-1">
          <Smartphone className="h-3.5 w-3.5" />
          Mobile Ready (Android &amp; iOS)
        </p>
      </div>
    </div>
  );
};
