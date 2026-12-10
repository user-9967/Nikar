import type { GpsActivity, GymWorkout, MealLog } from '../types';
import { isSupabaseConfigured, supabase } from './supabase';

const LOCAL_KEYS = {
  meals: 'sp_meals_v1',
  gym: 'sp_gym_v1',
  activities: 'sp_activities_v1',
};

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function readLocal<T>(key: string, fallback: T[]): T[] {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T[]) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, data: T[]) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export async function fetchMeals(userId: string): Promise<MealLog[]> {
  if (isSupabaseConfigured && supabase && userId !== 'demo-user') {
    const { data } = await supabase
      .from('meal_logs')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (data) return data as MealLog[];
  }
  return readLocal<MealLog>(LOCAL_KEYS.meals, []);
}

export async function saveMeal(meal: Omit<MealLog, 'id' | 'created_at'>, userId: string): Promise<MealLog> {
  if (isSupabaseConfigured && supabase && userId !== 'demo-user') {
    const { data, error } = await supabase
      .from('meal_logs')
      .insert([{ ...meal, user_id: userId }])
      .select()
      .single();
    if (!error && data) return data as MealLog;
  }
  const localMeal: MealLog = {
    ...meal,
    id: generateId(),
    user_id: userId,
    created_at: new Date().toISOString(),
  };
  const existing = readLocal<MealLog>(LOCAL_KEYS.meals, []);
  writeLocal(LOCAL_KEYS.meals, [localMeal, ...existing]);
  return localMeal;
}

export async function updateMeal(meal: MealLog, userId: string): Promise<MealLog> {
  if (isSupabaseConfigured && supabase && userId !== 'demo-user') {
    await supabase
      .from('meal_logs')
      .update({
        name: meal.name,
        meal_type: meal.meal_type,
        calories: meal.calories,
        protein: meal.protein,
        carbs: meal.carbs,
        fat: meal.fat,
      })
      .eq('id', meal.id)
      .eq('user_id', userId);
  }
  const existing = readLocal<MealLog>(LOCAL_KEYS.meals, []);
  writeLocal(
    LOCAL_KEYS.meals,
    existing.map((m) => (m.id === meal.id ? meal : m))
  );
  return meal;
}

export async function deleteMeal(id: string, userId: string): Promise<void> {
  if (isSupabaseConfigured && supabase && userId !== 'demo-user') {
    await supabase.from('meal_logs').delete().eq('id', id).eq('user_id', userId);
  }
  const existing = readLocal<MealLog>(LOCAL_KEYS.meals, []);
  writeLocal(
    LOCAL_KEYS.meals,
    existing.filter((m) => m.id !== id)
  );
}

export async function fetchGymWorkouts(userId: string): Promise<GymWorkout[]> {
  if (isSupabaseConfigured && supabase && userId !== 'demo-user') {
    const { data } = await supabase
      .from('gym_workouts')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (data) return data as GymWorkout[];
  }
  return readLocal<GymWorkout>(LOCAL_KEYS.gym, []);
}

export async function saveGymWorkout(
  workout: Omit<GymWorkout, 'id' | 'created_at'>,
  userId: string
): Promise<GymWorkout> {
  if (isSupabaseConfigured && supabase && userId !== 'demo-user') {
    const { data, error } = await supabase
      .from('gym_workouts')
      .insert([{ ...workout, user_id: userId }])
      .select()
      .single();
    if (!error && data) return data as GymWorkout;
  }
  const localWorkout: GymWorkout = {
    ...workout,
    id: generateId(),
    user_id: userId,
    created_at: new Date().toISOString(),
  };
  const existing = readLocal<GymWorkout>(LOCAL_KEYS.gym, []);
  writeLocal(LOCAL_KEYS.gym, [localWorkout, ...existing]);
  return localWorkout;
}

export async function updateGymWorkout(workout: GymWorkout, userId: string): Promise<GymWorkout> {
  if (isSupabaseConfigured && supabase && userId !== 'demo-user') {
    await supabase
      .from('gym_workouts')
      .update({
        title: workout.title,
        duration_min: workout.duration_min,
        exercises: workout.exercises,
      })
      .eq('id', workout.id)
      .eq('user_id', userId);
  }
  const existing = readLocal<GymWorkout>(LOCAL_KEYS.gym, []);
  writeLocal(
    LOCAL_KEYS.gym,
    existing.map((w) => (w.id === workout.id ? workout : w))
  );
  return workout;
}

export async function deleteGymWorkout(id: string, userId: string): Promise<void> {
  if (isSupabaseConfigured && supabase && userId !== 'demo-user') {
    await supabase.from('gym_workouts').delete().eq('id', id).eq('user_id', userId);
  }
  const existing = readLocal<GymWorkout>(LOCAL_KEYS.gym, []);
  writeLocal(
    LOCAL_KEYS.gym,
    existing.filter((w) => w.id !== id)
  );
}

export async function fetchFeedActivities(): Promise<GpsActivity[]> {
  if (isSupabaseConfigured && supabase) {
    const { data } = await supabase
      .from('gps_activities')
      .select('*')
      .eq('is_public', true)
      .order('created_at', { ascending: false })
      .limit(30);
    if (data) return data as GpsActivity[];
  }
  return readLocal<GpsActivity>(LOCAL_KEYS.activities, []);
}

export async function saveGpsActivity(
  activity: Omit<GpsActivity, 'id' | 'created_at' | 'kudos_count'>,
  userId: string
): Promise<GpsActivity> {
  if (isSupabaseConfigured && supabase && userId !== 'demo-user') {
    const { data, error } = await supabase
      .from('gps_activities')
      .insert([{ ...activity, user_id: userId, kudos_count: 0 }])
      .select()
      .single();
    if (!error && data) return data as GpsActivity;
  }
  const localAct: GpsActivity = {
    ...activity,
    id: generateId(),
    user_id: userId,
    kudos_count: 0,
    created_at: new Date().toISOString(),
  };
  const existing = readLocal<GpsActivity>(LOCAL_KEYS.activities, []);
  writeLocal(LOCAL_KEYS.activities, [localAct, ...existing]);
  return localAct;
}

export async function giveKudos(activityId: string, currentCount: number): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.rpc('increment_kudos', { activity_id: activityId });
  }
  const existing = readLocal<GpsActivity>(LOCAL_KEYS.activities, []);
  writeLocal(
    LOCAL_KEYS.activities,
    existing.map((a) => (a.id === activityId ? { ...a, kudos_count: currentCount + 1 } : a))
  );
}
