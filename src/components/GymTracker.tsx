import React, { useEffect, useState } from 'react';
import { Dumbbell, Plus, Timer } from 'lucide-react';
import type { GymWorkout } from '../types';
import { saveGymWorkout } from '../lib/storage';

interface Props {
  userId: string;
  workouts: GymWorkout[];
  onWorkoutAdded: (w: GymWorkout) => void;
}

export const GymTracker: React.FC<Props> = ({ userId, workouts, onWorkoutAdded }) => {
  const [title, setTitle] = useState('');
  const [exerciseName, setExerciseName] = useState('');
  const [reps, setReps] = useState('10');
  const [weight, setWeight] = useState('40');
  const [duration, setDuration] = useState('45');
  const [restSec, setRestSec] = useState(0);

  useEffect(() => {
    if (restSec <= 0) return;
    const t = setInterval(() => setRestSec((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [restSec]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !exerciseName.trim()) return;
    const saved = await saveGymWorkout(
      {
        user_id: userId,
        title: title.trim(),
        duration_min: Number(duration) || 45,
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
    setTitle('');
    setExerciseName('');
  };

  const inputStyle = {
    backgroundColor: 'var(--bg-elevated)',
    borderColor: 'var(--border-subtle)',
    color: 'var(--text-primary)',
  };

  return (
    <div className="space-y-4">
      {/* Rest Timer */}
      <div
        className="flex items-center justify-between rounded-2xl border px-4 py-3"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center gap-2 text-sm font-bold">
          <Timer className="h-4 w-4" />
          <span>{restSec > 0 ? `Rest: ${restSec}s` : 'Rest Timer'}</span>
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
        onSubmit={handleAdd}
        className="space-y-3 rounded-2xl border p-4"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center gap-2 text-sm font-bold">
          <Dumbbell className="h-4 w-4" />
          Log Gym Session
        </div>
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
          Save Workout
        </button>
      </form>

      <div className="space-y-2">
        {workouts.map((w) => (
          <div
            key={w.id}
            className="rounded-xl border p-4"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex items-center justify-between">
              <p className="font-bold">{w.title}</p>
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {w.duration_min} min
              </span>
            </div>
            <div className="mt-2 space-y-1">
              {w.exercises.map((ex, i) => (
                <p key={i} className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {ex.name}: {ex.sets.map((s) => `${s.weight}kg × ${s.reps}`).join(', ')}
                </p>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
