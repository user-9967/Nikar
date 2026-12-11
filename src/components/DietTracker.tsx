import React, { useState } from 'react';
import { Droplets, Pencil, Plus, Trash2, Utensils } from 'lucide-react';
import type { MealLog } from '../types';
import { deleteMeal, saveMeal, updateMeal } from '../lib/storage';

interface Props {
  userId: string;
  meals: MealLog[];
  calorieGoal: number;
  waterGoalMl: number;
  onMealAdded: (meal: MealLog) => void;
  onMealUpdated: (meal: MealLog) => void;
  onMealDeleted: (id: string) => void;
}

export const DietTracker: React.FC<Props> = ({
  userId,
  meals,
  calorieGoal,
  waterGoalMl,
  onMealAdded,
  onMealUpdated,
  onMealDeleted,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [mealType, setMealType] = useState<MealLog['meal_type']>('breakfast');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const todayKey = `nikar_water_${new Date().toISOString().slice(0, 10)}`;
  const [waterMl, setWaterMl] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(todayKey)) || 0;
    } catch {
      return 0;
    }
  });

  const updateWater = (delta: number) => {
    setWaterMl((prev) => {
      const next = Math.max(0, prev + delta);
      try {
        localStorage.setItem(todayKey, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const totalCalories = meals.reduce((sum, m) => sum + m.calories, 0);
  const totalProtein = meals.reduce((sum, m) => sum + m.protein, 0);
  const totalCarbs = meals.reduce((sum, m) => sum + m.carbs, 0);
  const totalFat = meals.reduce((sum, m) => sum + m.fat, 0);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setCalories('');
    setProtein('');
    setCarbs('');
    setFat('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !calories) return;

    if (editingId) {
      const existing = meals.find((m) => m.id === editingId);
      if (existing) {
        const updated = await updateMeal(
          {
            ...existing,
            name: name.trim(),
            meal_type: mealType,
            calories: Number(calories),
            protein: Number(protein) || 0,
            carbs: Number(carbs) || 0,
            fat: Number(fat) || 0,
          },
          userId
        );
        onMealUpdated(updated);
      }
      resetForm();
      return;
    }

    const saved = await saveMeal(
      {
        user_id: userId,
        name: name.trim(),
        meal_type: mealType,
        calories: Number(calories),
        protein: Number(protein) || 0,
        carbs: Number(carbs) || 0,
        fat: Number(fat) || 0,
      },
      userId
    );
    onMealAdded(saved);
    resetForm();
  };

  const startEdit = (meal: MealLog) => {
    setEditingId(meal.id);
    setName(meal.name);
    setMealType(meal.meal_type);
    setCalories(String(meal.calories));
    setProtein(String(meal.protein));
    setCarbs(String(meal.carbs));
    setFat(String(meal.fat));
  };

  const handleDelete = async (id: string) => {
    await deleteMeal(id, userId);
    onMealDeleted(id);
    if (editingId === id) resetForm();
  };

  const inputStyle = {
    backgroundColor: 'var(--bg-elevated)',
    borderColor: 'var(--border-subtle)',
    color: 'var(--text-primary)',
  };

  return (
    <div className="space-y-4">
      <div
        className="grid grid-cols-4 gap-2 rounded-2xl border p-3 text-center"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
      >
        <div>
          <p className="text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
            Kcal ({calorieGoal})
          </p>
          <p className="font-mono-stats text-lg font-black">{totalCalories}</p>
        </div>
        <div>
          <p className="text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
            Protein
          </p>
          <p className="font-mono-stats text-lg font-black">{totalProtein}g</p>
        </div>
        <div>
          <p className="text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
            Carbs
          </p>
          <p className="font-mono-stats text-lg font-black">{totalCarbs}g</p>
        </div>
        <div>
          <p className="text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
            Fat
          </p>
          <p className="font-mono-stats text-lg font-black">{totalFat}g</p>
        </div>
      </div>

      <div
        className="flex items-center justify-between rounded-2xl border px-4 py-3"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center gap-2 text-sm font-bold">
          <Droplets className="h-4 w-4" />
          <span>
            Water: {waterMl} / {waterGoalMl} ml
          </span>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => updateWater(-250)}
            className="rounded-lg border px-2.5 py-1.5 text-xs font-bold"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
          >
            -250
          </button>
          <button
            type="button"
            onClick={() => updateWater(250)}
            className="rounded-lg px-3 py-1.5 text-xs font-bold"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
          >
            +250 ml
          </button>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-3 rounded-2xl border p-4"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center justify-between text-sm font-bold">
          <span className="flex items-center gap-2">
            <Utensils className="h-4 w-4" />
            {editingId ? 'Edit Meal' : 'Log Meal'}
          </span>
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
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            placeholder="Meal name (e.g. Oats & Eggs)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="col-span-2 rounded-xl border px-3 py-2 text-sm focus:outline-none"
            style={inputStyle}
            required
          />
          <select
            value={mealType}
            onChange={(e) => setMealType(e.target.value as MealLog['meal_type'])}
            className="rounded-xl border px-3 py-2 text-sm focus:outline-none"
            style={inputStyle}
          >
            <option value="breakfast">Breakfast</option>
            <option value="lunch">Lunch</option>
            <option value="dinner">Dinner</option>
            <option value="snack">Snack</option>
          </select>
          <input
            type="number"
            placeholder="Calories (kcal)"
            value={calories}
            onChange={(e) => setCalories(e.target.value)}
            className="rounded-xl border px-3 py-2 text-sm focus:outline-none"
            style={inputStyle}
            required
          />
          <input
            type="number"
            placeholder="Protein (g)"
            value={protein}
            onChange={(e) => setProtein(e.target.value)}
            className="rounded-xl border px-3 py-2 text-sm focus:outline-none"
            style={inputStyle}
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              placeholder="Carbs (g)"
              value={carbs}
              onChange={(e) => setCarbs(e.target.value)}
              className="rounded-xl border px-2.5 py-2 text-sm focus:outline-none"
              style={inputStyle}
            />
            <input
              type="number"
              placeholder="Fat (g)"
              value={fat}
              onChange={(e) => setFat(e.target.value)}
              className="rounded-xl border px-2.5 py-2 text-sm focus:outline-none"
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
          {editingId ? 'Save Changes' : 'Add Meal'}
        </button>
      </form>

      <div className="space-y-2">
        {meals.map((meal) => (
          <div
            key={meal.id}
            className="flex items-center justify-between gap-2 rounded-xl border px-4 py-3"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
          >
            <div>
              <p className="font-bold">{meal.name}</p>
              <p className="text-xs capitalize" style={{ color: 'var(--text-muted)' }}>
                {meal.meal_type} • P:{meal.protein}g C:{meal.carbs}g F:{meal.fat}g
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono-stats text-sm font-black">{meal.calories} kcal</span>
              <button
                type="button"
                onClick={() => startEdit(meal)}
                title="Edit meal"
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
                onClick={() => handleDelete(meal.id)}
                title="Delete meal"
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
        ))}
      </div>
    </div>
  );
};
