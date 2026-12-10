export type ActivityType = 'run' | 'walk';

export interface UserProfile {
  id: string;
  username: string;
  full_name?: string;
  avatar_url?: string;
  daily_calorie_goal: number;
}

export interface MealLog {
  id: string;
  user_id: string;
  name: string;
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  water_ml?: number;
  created_at: string;
}

export interface GymSet {
  reps: number;
  weight: number;
}

export interface GymExercise {
  name: string;
  sets: GymSet[];
}

export interface GymWorkout {
  id: string;
  user_id: string;
  title: string;
  exercises: GymExercise[];
  duration_min: number;
  calories_burned?: number;
  created_at: string;
}

export interface GpsActivity {
  id: string;
  user_id: string;
  username?: string;
  type: ActivityType;
  title: string;
  distance_km: number;
  duration_sec: number;
  pace_min_per_km: number;
  calories: number;
  route: [number, number][]; // [lat, lng][]
  is_public: boolean;
  kudos_count: number;
  created_at: string;
}
