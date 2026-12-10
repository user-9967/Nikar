import React, { useEffect, useState } from 'react';
import { Dumbbell, Flame, Pause, Pencil, Play, Plus, Timer, Trash2 } from 'lucide-react';
import type { GymWorkout } from '../types';
import { deleteGymWorkout, saveGymWorkout, updateGymWorkout } from '../lib/storage';

interface Props {
  userId: string;
  workouts: GymWorkout[];
  onWorkoutAdded: (w: GymWorkout) => void;
  onWorkoutUpdated: (w: GymWorkout) => void;
  onWorkoutDeleted: (id: string) => void;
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
  const [duration, setDuration] = useState('45');
  const [restSec, setRestSec] = useState(0);

  // Live Gym Workout Stopwatch
  const [gymRunning, setGymRunning] = useState(false);
  const [gymElapsedSec, setGymElapsedSec] = useState(0);

  useEffect(() => {
    if (restSec <= 0) return;
    const t = setInterval(() => setRestSec((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [restSec]);

  useEffect(() => {
    if (!gymRunning) return;
    const t = setInterval(() => {
      setGymElapsedSec((s) => {
        const next = s + 1;
        setDuration(String(Math.max(1, Math.round(next / 60))));
        return next;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [gymRunning]);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !exerciseName.trim()) return;
    const durMin = Number(duration) || 45;
    const burned = Math.round(durMin * 7);

    if (editingId) {
      const existing = workouts.find((w) => w.id === editingId);
      if (existing) {
        const updated = await updateGymWorkout(
          {
            ...existing,
            title: title.trim(),
            duration_min: durMin,
            calories_burned: burned,
            exercises: [
              {
                name: exerciseName.trim(),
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
        title: title.trim(),
        duration_min: durMin,
        calories_burned: burned,
        exercises: [
          {
            name: exerciseName.trim(),
            sets: [{ reps: Number(reps) || 10, weight: Number(weight) || 0 }],
          },
        ],
      },
      userId
    );
    onWorkoutAdded(saved);
    setGymRunning(false);
    setGymElapsedSec(0);
    resetForm();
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
      {/* Live Gym Workout Stopwatch + Calories */}
      <div
        className="flex items-center justify-between rounded-2xl border px-4 py-3"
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
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setGymRunning((r) => !r)}
            className="flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
          >
            {gymRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {gymRunning ? 'Pause' : 'Start'}
          </button>
          {gymElapsedSec > 0 && (
            <button
              type="button"
              onClick={() => {
                setGymRunning(false);
                setGymElapsedSec(0);
              }}
              className="rounded-lg border px-2.5 py-1.5 text-xs font-bold"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Rest Timer */}
      <div
        className="flex items-center justify-between rounded-2xl border px-4 py-3"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center gap-2 text-sm font-bold">
          <Timer className="h-4 w-4" />
          <span className="font-mono-stats">{restSec > 0 ? `Rest: ${restSec}s` : 'Rest Timer'}</span>
        </div>
        <div className="flex gap-1.5">
          {[60, 90, 120].map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => setRestSec(sec)}
              className="rounded-lg px-2.5 py-1 text-xs font-bold"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
            >
              {sec}s
            </button>
          ))}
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
          <input
            type="number"
            placeholder="Weight (kg)"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            className="rounded-xl border px-3 py-2 text-sm focus:outline-none"
            style={inputStyle}
          />
          <input
            type="number"
            placeholder="Reps"
            value={reps}
            onChange={(e) => setReps(e.target.value)}
            className="rounded-xl border px-3 py-2 text-sm focus:outline-none"
            style={inputStyle}
          />
          <input
            type="number"
            placeholder="Duration (min)"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            className="col-span-2 rounded-xl border px-3 py-2 text-sm focus:outline-none"
            style={inputStyle}
          />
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
