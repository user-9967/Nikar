export interface AthleteProfile {
  name: string;
  age: number;
  weightKg: number;
  heightCm: number;
  goal: 'cut' | 'bulk' | 'endurance' | 'fitness';
  calorieGoal: number;
  waterGoalMl: number;
  unit: 'km' | 'mi';
}

export interface StoragePreferences {
  mode: 'device' | 'google';
  googleEmail: string;
  autoDailyBackup: boolean;
  lastBackupDate: string;
}

const ONBOARDED_KEY = 'nikar_onboarded_v1';
const PROFILE_KEY = 'nikar_profile_v1';
const STORAGE_PREF_KEY = 'nikar_storage_pref_v1';

export function isOnboarded(): boolean {
  try {
    return localStorage.getItem(ONBOARDED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function markOnboarded() {
  try {
    localStorage.setItem(ONBOARDED_KEY, 'true');
  } catch {
    // Ignore storage errors
  }
}

export function loadProfile(): AthleteProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (raw) return JSON.parse(raw) as AthleteProfile;
  } catch {
    // Ignore parse errors
  }
  return {
    name: localStorage.getItem('sp_username_v1') || 'athlete',
    age: 24,
    weightKg: 70,
    heightCm: 175,
    goal: 'fitness',
    calorieGoal: 2200,
    waterGoalMl: 3000,
    unit: 'km',
  };
}

export function saveProfile(profile: AthleteProfile) {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    localStorage.setItem('sp_username_v1', profile.name || 'athlete');
  } catch {
    // Ignore storage errors
  }
}

export function loadStoragePreferences(): StoragePreferences {
  try {
    const raw = localStorage.getItem(STORAGE_PREF_KEY);
    if (raw) return JSON.parse(raw) as StoragePreferences;
  } catch {
    // Ignore parse errors
  }
  return {
    mode: 'device',
    googleEmail: '',
    autoDailyBackup: false,
    lastBackupDate: '',
  };
}

export function saveStoragePreferences(prefs: StoragePreferences) {
  try {
    localStorage.setItem(STORAGE_PREF_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}

export function calculateRecommendedCalories(
  weightKg: number,
  heightCm: number,
  age: number,
  goal: AthleteProfile['goal']
): number {
  const bmr = 10 * weightKg + 6.25 * heightCm - 5 * age + 5;
  const tdee = Math.round(bmr * 1.55);
  if (goal === 'cut') return Math.max(1400, tdee - 450);
  if (goal === 'bulk') return tdee + 350;
  if (goal === 'endurance') return tdee + 250;
  return tdee;
}

export async function exportAllDataBackup(googleEmail?: string): Promise<string> {
  const payload = {
    app: 'NIKAR',
    exported_at: new Date().toISOString(),
    google_account: googleEmail || null,
    profile: loadProfile(),
    meals: JSON.parse(localStorage.getItem('sp_meals_v1') || '[]'),
    workouts: JSON.parse(localStorage.getItem('sp_gym_v1') || '[]'),
    activities: JSON.parse(localStorage.getItem('sp_activities_v1') || '[]'),
  };

  const today = new Date().toISOString().slice(0, 10);
  const fileName = `nikar-backup-${today}.json`;
  const jsonStr = JSON.stringify(payload, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const file = new File([blob], fileName, { type: 'application/json' });

  const prefs = loadStoragePreferences();
  saveStoragePreferences({ ...prefs, lastBackupDate: today });

  if (navigator.share && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({
        title: 'NIKAR Daily Backup',
        text: googleEmail
          ? `Save to Google Drive (${googleEmail})`
          : 'NIKAR fitness & routine backup',
        files: [file],
      });
      return today;
    } catch {
      // Fallback to download
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return today;
}

export function runAutomaticDailyBackupIfAuthorized() {
  const prefs = loadStoragePreferences();
  if (prefs.mode !== 'google' || !prefs.autoDailyBackup) return;
  const today = new Date().toISOString().slice(0, 10);
  if (prefs.lastBackupDate === today) return;

  try {
    const snapshot = {
      app: 'NIKAR',
      date: today,
      google_account: prefs.googleEmail || null,
      profile: loadProfile(),
      meals: JSON.parse(localStorage.getItem('sp_meals_v1') || '[]'),
      workouts: JSON.parse(localStorage.getItem('sp_gym_v1') || '[]'),
      activities: JSON.parse(localStorage.getItem('sp_activities_v1') || '[]'),
    };
    localStorage.setItem('nikar_auto_snapshot_v1', JSON.stringify(snapshot));
    saveStoragePreferences({ ...prefs, lastBackupDate: today });
  } catch {
    // Ignore storage errors
  }
}

export async function restoreDataBackup(file: File): Promise<boolean> {
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    if (parsed.profile) saveProfile(parsed.profile);
    if (Array.isArray(parsed.meals)) {
      localStorage.setItem('sp_meals_v1', JSON.stringify(parsed.meals));
    }
    if (Array.isArray(parsed.workouts)) {
      localStorage.setItem('sp_gym_v1', JSON.stringify(parsed.workouts));
    }
    if (Array.isArray(parsed.activities)) {
      localStorage.setItem('sp_activities_v1', JSON.stringify(parsed.activities));
    }
    return true;
  } catch {
    return false;
  }
}
