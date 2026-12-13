import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Dumbbell,
  Flame,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Timer,
  Trash2,
} from 'lucide-react';
import type { GymWorkout } from '../types';
import { deleteGymWorkout, saveGymWorkout, updateGymWorkout } from '../lib/storage';
import { playAlertChime } from '../lib/notifications';

interface Props {
  userId: string;
  workouts: GymWorkout[];
  onWorkoutAdded: (w: GymWorkout) => void;
  onWorkoutUpdated: (w: GymWorkout) => void;
  onWorkoutDeleted: (id: string) => void;
}

interface PersistedGymTimer {
  running: boolean;
  startedAt: number | null;
  accumulatedMs: number;
  restEndsAt: number | null;
}

const GYM_TIMER_KEY = 'nikar_gym_timer_v1';

const QUICK_SPLITS = [
  { label: 'Push', title: 'Push Day', exercise: 'Bench Press' },
  { label: 'Pull', title: 'Pull Day', exercise: 'Lat Pulldown' },
  { label: 'Legs', title: 'Legs Day', exercise: 'Barbell Squats' },
  { label: 'Full Body', title: 'Full Body', exercise: 'Deadlift' },
  { label: 'Core', title: 'Core & Conditioning', exercise: 'Plank & Burpees' },
];

function loadTimerState(): PersistedGymTimer {
  try {
    const raw = localStorage.getItem(GYM_TIMER_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedGymTimer>;
      return {
        running: Boolean(parsed.running),
        startedAt: typeof parsed.startedAt === 'number' ? parsed.startedAt : null,
        accumulatedMs: typeof parsed.accumulatedMs === 'number' ? parsed.accumulatedMs : 0,
        restEndsAt: typeof parsed.restEndsAt === 'number' ? parsed.restEndsAt : null,
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return { running: false, startedAt: null, accumulatedMs: 0, restEndsAt: null };
}

function saveTimerState(state: PersistedGymTimer) {
  try {
    localStorage.setItem(GYM_TIMER_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage write errors
  }
}

function computeElapsedSec(state: PersistedGymTimer, now = Date.now()): number {
  const activeMs = state.running && state.startedAt ? Math.max(0, now - state.startedAt) : 0;
  return Math.floor((state.accumulatedMs + activeMs) / 1000);
}

function computeRestSec(state: PersistedGymTimer, now = Date.now()): number {
  if (!state.restEndsAt) return 0;
  return Math.max(0, Math.ceil((state.restEndsAt - now) / 1000));
}

export const GymTracker: React.FC<Props> = ({
  userId,
  workouts,
  onWorkoutAdded,
  onWorkoutUpdated,
  onWorkoutDeleted,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [exerciseName, setExerciseName] = useState('');
  const [reps, setReps] = useState('10');
  const [weight, setWeight] = useState('40');

  // Wall-clock persisted Gym & Rest Timers (never stop on tab switch or screen lock)
  const [timerState, setTimerState] = useState<PersistedGymTimer>(() => loadTimerState());
  const [gymElapsedSec, setGymElapsedSec] = useState<number>(() =>
    computeElapsedSec(loadTimerState())
  );
  const [restSec, setRestSec] = useState<number>(() => computeRestSec(loadTimerState()));
  const [duration, setDuration] = useState<string>(() => {
    const initSec = computeElapsedSec(loadTimerState());
    return initSec > 0 ? String(Math.max(1, Math.round(initSec / 60))) : '45';
  });

  const prevRestRef = useRef(restSec);

  const updateTimer = (updater: (prev: PersistedGymTimer) => PersistedGymTimer) => {
    setTimerState((prev) => {
      const next = updater(prev);
      saveTimerState(next);
      return next;
    });
  };

  useEffect(() => {
    const syncClock = () => {
      const now = Date.now();
      const nextElapsed = computeElapsedSec(timerState, now);
      setGymElapsedSec(nextElapsed);
      if (timerState.running && nextElapsed > 0) {
        setDuration(String(Math.max(1, Math.round(nextElapsed / 60))));
      }

      const nextRest = computeRestSec(timerState, now);
      setRestSec(nextRest);
      if (prevRestRef.current > 0 && nextRest === 0 && timerState.restEndsAt !== null) {
        playAlertChime();
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          navigator.vibrate([180, 80, 180]);
        }
        updateTimer((s) => ({ ...s, restEndsAt: null }));
      }
      prevRestRef.current = nextRest;
    };

    syncClock();
    if (!timerState.running && !timerState.restEndsAt) return;

    const interval = setInterval(syncClock, 500);
    document.addEventListener('visibilitychange', syncClock);
    window.addEventListener('focus', syncClock);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', syncClock);
      window.removeEventListener('focus', syncClock);
    };
  }, [timerState]);

  const handleToggleGymTimer = () => {
    const now = Date.now();
    updateTimer((prev) => {
      if (prev.running) {
        const added = prev.startedAt ? Math.max(0, now - prev.startedAt) : 0;
        return {
          ...prev,
          running: false,
          startedAt: null,
          accumulatedMs: prev.accumulatedMs + added,
        };
      }
      return {
        ...prev,
        running: true,
        startedAt: now,
      };
    });
  };

  const handleResetGymTimer = () => {
    updateTimer((prev) => ({
      ...prev,
      running: false,
      startedAt: null,
      accumulatedMs: 0,
    }));
    setGymElapsedSec(0);
    setDuration('45');
  };

  const handleStartRest = (sec: number) => {
    const endsAt = Date.now() + sec * 1000;
    prevRestRef.current = sec;
    setRestSec(sec);
    updateTimer((prev) => ({ ...prev, restEndsAt: endsAt }));
  };

  const handleStopRest = () => {
    prevRestRef.current = 0;
    setRestSec(0);
    updateTimer((prev) => ({ ...prev, restEndsAt: null }));
  };

  const liveCalories = Math.round((gymElapsedSec / 60) * 7);
  const estFormCalories = Math.round((Number(duration) || 45) * 7);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setExerciseName('');
    setReps('10');
    setWeight('40');
    setDuration('45');
  };

  const saveSession = async (useDefaultsIfBlank: boolean) => {
    const finalTitle = title.trim() || (useDefaultsIfBlank ? 'Gym Session' : '');
    const finalExercise = exerciseName.trim() || (useDefaultsIfBlank ? 'Strength Training' : '');
    if (!finalTitle || !finalExercise) return;

    const timerMin = gymElapsedSec > 0 ? Math.max(1, Math.round(gymElapsedSec / 60)) : 45;
    const durMin = useDefaultsIfBlank ? timerMin : Number(duration) || 45;
    const burned = Math.round(durMin * 7);

    if (editingId && !useDefaultsIfBlank) {
      const existing = workouts.find((w) => w.id === editingId);
      if (existing) {
        const updated = await updateGymWorkout(
          {
            ...existing,
            title: finalTitle,
            duration_min: durMin,
            calories_burned: burned,
            exercises: [
              {
                name: finalExercise,
                sets: [{ reps: Number(reps) || 10, weight: Number(weight) || 0 }],
              },
            ],
          },
          userId
        );
        onWorkoutUpdated(updated);
      }
      resetForm();
      return;
    }

    const saved = await saveGymWorkout(
      {
        user_id: userId,
        title: finalTitle,
        duration_min: durMin,
        calories_burned: burned,
        exercises: [
          {
            name: finalExercise,
            sets: [{ reps: Number(reps) || 10, weight: Number(weight) || 0 }],
          },
        ],
      },
      userId
    );
    onWorkoutAdded(saved);
    handleResetGymTimer();
    resetForm();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveSession(false);
  };

  const startEdit = (w: GymWorkout) => {
    setEditingId(w.id);
    setTitle(w.title);
    setDuration(String(w.duration_min));
    const first = w.exercises[0];
    if (first) {
      setExerciseName(first.name);
      const s = first.sets[0];
      if (s) {
        setWeight(String(s.weight));
        setReps(String(s.reps));
      }
    }
  };

  const handleDelete = async (id: string) => {
    await deleteGymWorkout(id, userId);
    onWorkoutDeleted(id);
    if (editingId === id) resetForm();
  };

  const gMins = Math.floor(gymElapsedSec / 60);
  const gSecs = (gymElapsedSec % 60).toString().padStart(2, '0');

  const inputStyle = {
    backgroundColor: 'var(--bg-elevated)',
    borderColor: 'var(--border-subtle)',
    color: 'var(--text-primary)',
  };

  return (
    <div className="space-y-4">
      {/* Live Gym Workout Stopwatch + 1-Tap Finish */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-3"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
      >
        <div>
          <p className="text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
            Gym Session Timer
          </p>
          <p className="font-mono-stats text-lg font-black">
            {gMins}:{gSecs}{' '}
            <span className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
              • ~{liveCalories} kcal
            </span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleToggleGymTimer}
            className="flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
          >
            {timerState.running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {timerState.running ? 'Pause' : gymElapsedSec > 0 ? 'Resume' : 'Start'}
          </button>
          {gymElapsedSec > 0 && (
            <>
              <button
                type="button"
                onClick={() => saveSession(true)}
                className="flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
                title="Finish timer and log workout"
              >
                <Check className="h-3.5 w-3.5" />
                Finish &amp; Log
              </button>
              <button
                type="button"
                onClick={handleResetGymTimer}
                aria-label="Reset session timer"
                className="rounded-lg border p-1.5 text-xs font-bold"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Rest Timer with Audio Alert */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-3"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center gap-2 text-sm font-bold">
          <Timer className="h-4 w-4" />
          <span className="font-mono-stats">{restSec > 0 ? `Rest: ${restSec}s` : 'Rest Timer'}</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[30, 60, 90, 120].map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => handleStartRest(sec)}
              className="rounded-lg px-2.5 py-1 text-xs font-bold"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
            >
              {sec}s
            </button>
          ))}
          {restSec > 0 && (
            <button
              type="button"
              onClick={handleStopRest}
              className="rounded-lg border px-2.5 py-1 text-xs font-bold"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              Stop
            </button>
          )}
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-3 rounded-2xl border p-4"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center justify-between text-sm font-bold">
          <span className="flex items-center gap-2">
            <Dumbbell className="h-4 w-4" />
            {editingId ? 'Edit Gym Session' : 'Log Gym Session'}
          </span>
          <span className="flex items-center gap-1 text-xs" style={{ color: 'var(--text-muted)' }}>
            <Flame className="h-3.5 w-3.5" />~{estFormCalories} kcal
          </span>
        </div>

        {/* 1-Tap Quick Split Presets */}
        {!editingId && (
          <div className="flex flex-wrap gap-1.5">
            {QUICK_SPLITS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setTitle(preset.title);
                  setExerciseName(preset.exercise);
                }}
                className="rounded-full border px-2.5 py-1 text-[11px] font-bold transition hover:opacity-80"
                style={{
                  backgroundColor: title === preset.title ? 'var(--accent)' : 'var(--bg-elevated)',
                  color: title === preset.title ? 'var(--accent-text)' : 'var(--text-primary)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                {preset.label}
              </button>
            ))}
          </div>
        )}

        {editingId && (
          <button
            type="button"
            onClick={resetForm}
            className="text-xs underline"
            style={{ color: 'var(--text-muted)' }}
          >
            Cancel Edit
          </button>
        )}

        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            placeholder="Split (e.g. Push Day)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="col-span-2 rounded-xl border px-3 py-2 text-sm focus:outline-none"
            style={inputStyle}
            required
          />
          <input
            type="text"
            placeholder="Exercise (e.g. Bench Press)"
            value={exerciseName}
            onChange={(e) => setExerciseName(e.target.value)}
            className="col-span-2 rounded-xl border px-3 py-2 text-sm focus:outline-none"
            style={inputStyle}
            required
          />
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
              Weight (kg)
            </label>
            <input
              type="number"
              placeholder="40"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none"
              style={inputStyle}
            />
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
              Reps
            </label>
            <input
              type="number"
              placeholder="10"
              value={reps}
              onChange={(e) => setReps(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none"
              style={inputStyle}
            />
          </div>
          <div className="col-span-2">
            <label className="mb-1 block text-[10px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
              Duration (min)
            </label>
            <input
              type="number"
              placeholder="45"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none"
              style={inputStyle}
            />
          </div>
        </div>
        <button
          type="submit"
          className="flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-bold transition hover:opacity-90"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
        >
          <Plus className="h-4 w-4" />
          {editingId ? 'Save Changes' : 'Save Workout'}
        </button>
      </form>

      <div className="space-y-2">
        {workouts.map((w) => {
          const burned = w.calories_burned ?? Math.round(w.duration_min * 7);
          return (
            <div
              key={w.id}
              className="rounded-xl border p-4"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-bold">{w.title}</p>
                  <p className="font-mono-stats text-xs" style={{ color: 'var(--text-muted)' }}>
                    {w.duration_min} min • ~{burned} kcal burned
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => startEdit(w)}
                    title="Edit workout"
                    className="rounded-lg border p-1.5"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(w.id)}
                    title="Delete workout"
                    className="rounded-lg border p-1.5"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div className="mt-2 space-y-1">
                {w.exercises.map((ex, i) => (
                  <p key={i} className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {ex.name}: {ex.sets.map((s) => `${s.weight}kg × ${s.reps}`).join(', ')}
                  </p>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
