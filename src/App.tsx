import { useEffect, useState } from 'react';
import { Activity, CloudUpload, Dumbbell, MapPin, Settings, Utensils } from 'lucide-react';
import type { GpsActivity, GymWorkout, MealLog } from './types';
import { fetchFeedActivities, fetchGymWorkouts, fetchMeals } from './lib/storage';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import {
  exportAllDataBackup,
  isOnboarded,
  loadProfile,
  loadStoragePreferences,
  markOnboarded,
  saveProfile,
  saveStoragePreferences,
  type AthleteProfile,
  type StoragePreferences,
} from './lib/backup';
import { loadReminderSettings, type ReminderSettings } from './lib/notifications';
import { GpsTracker } from './components/GpsTracker';
import { DietTracker } from './components/DietTracker';
import { GymTracker } from './components/GymTracker';
import { SocialFeed } from './components/SocialFeed';
import { SettingsView } from './components/SettingsView';
import { OnboardingModal } from './components/OnboardingModal';
import { BrandLogo } from './components/BrandLogo';
import { CreatorFooter } from './components/CreatorFooter';
import { ThemeBackground } from './components/ThemeBackground';

type Tab = 'feed' | 'gps' | 'diet' | 'gym' | 'settings';

export function App() {
  const [tab, setTab] = useState<Tab>('gps');
  const [theme, setTheme] = useState<'stealth' | 'energetic'>('stealth');
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => !isOnboarded());

  const [profile, setProfile] = useState<AthleteProfile>(() => loadProfile());
  const [reminders, setReminders] = useState<ReminderSettings>(() => loadReminderSettings());
  const [storagePrefs, setStoragePrefs] = useState<StoragePreferences>(() =>
    loadStoragePreferences()
  );

  const [userId, setUserId] = useState<string>('demo-user');

  const [meals, setMeals] = useState<MealLog[]>([]);
  const [workouts, setWorkouts] = useState<GymWorkout[]>([]);
  const [activities, setActivities] = useState<GpsActivity[]>([]);

  const reloadAllData = (uid = userId) => {
    setProfile(loadProfile());
    fetchMeals(uid).then(setMeals);
    fetchGymWorkouts(uid).then(setWorkouts);
    fetchFeedActivities().then(setActivities);
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    if (isSupabaseConfigured && supabase) {
      supabase.auth.getUser().then(({ data }) => {
        const uid = data.user?.id || 'demo-user';
        setUserId(uid);
        reloadAllData(uid);
      });
    } else {
      reloadAllData('demo-user');
    }
  }, []);

  const updateProfile = (next: AthleteProfile) => {
    setProfile(next);
    saveProfile(next);
  };

  const updateStoragePrefs = (next: StoragePreferences) => {
    setStoragePrefs(next);
    saveStoragePreferences(next);
  };

  const today = new Date().toISOString().slice(0, 10);
  const needsDailyBackup =
    !showOnboarding &&
    storagePrefs.mode === 'google' &&
    storagePrefs.autoDailyBackup &&
    storagePrefs.lastBackupDate !== today;

  const handleDailyBackupBanner = async () => {
    const date = await exportAllDataBackup(storagePrefs.googleEmail);
    updateStoragePrefs({ ...storagePrefs, lastBackupDate: date });
  };

  return (
    <div
      className="relative min-h-screen pb-24 transition-colors duration-200"
      style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}
    >
      <ThemeBackground theme={theme} />

      <header
        className="sticky top-0 z-30 border-b px-4 py-3 backdrop-blur-md"
        style={{ backgroundColor: 'var(--bg-chrome)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="mx-auto flex max-w-lg items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BrandLogo className="h-7 w-7" />
            <span className="text-lg font-black tracking-tight">NIKAR</span>
          </div>
          <span className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
            @{profile.name || 'athlete'}
          </span>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-lg space-y-4 p-4">
        {needsDailyBackup && (
          <div
            className="flex items-center justify-between gap-2 rounded-2xl border px-4 py-3"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="text-xs">
              <p className="font-black">Daily Google Backup Ready</p>
              <p style={{ color: 'var(--text-muted)' }}>
                {storagePrefs.googleEmail || 'Save today’s progress to Google Drive'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleDailyBackupBanner}
              className="flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
            >
              <CloudUpload className="h-3.5 w-3.5" />
              Save Today
            </button>
          </div>
        )}

        {tab === 'gps' && (
          <GpsTracker
            userId={userId}
            username={profile.name}
            theme={theme}
            unit={profile.unit}
            weightKg={profile.weightKg}
            history={activities}
            onActivitySaved={(act) => setActivities((prev) => [act, ...prev])}
          />
        )}
        {tab === 'feed' && (
          <SocialFeed
            activities={activities}
            theme={theme}
            unit={profile.unit}
            onKudosUpdated={(id, nextCount) =>
              setActivities((prev) =>
                prev.map((a) => (a.id === id ? { ...a, kudos_count: nextCount } : a))
              )
            }
          />
        )}
        {tab === 'diet' && (
          <DietTracker
            userId={userId}
            meals={meals}
            calorieGoal={profile.calorieGoal}
            waterGoalMl={profile.waterGoalMl}
            onMealAdded={(m) => setMeals((prev) => [m, ...prev])}
            onMealUpdated={(m) =>
              setMeals((prev) => prev.map((item) => (item.id === m.id ? m : item)))
            }
            onMealDeleted={(id) => setMeals((prev) => prev.filter((item) => item.id !== id))}
          />
        )}
        {tab === 'gym' && (
          <GymTracker
            userId={userId}
            workouts={workouts}
            onWorkoutAdded={(w) => setWorkouts((prev) => [w, ...prev])}
            onWorkoutUpdated={(w) =>
              setWorkouts((prev) => prev.map((item) => (item.id === w.id ? w : item)))
            }
            onWorkoutDeleted={(id) =>
              setWorkouts((prev) => prev.filter((item) => item.id !== id))
            }
          />
        )}
        {tab === 'settings' && (
          <SettingsView
            theme={theme}
            onToggleTheme={() => setTheme((t) => (t === 'stealth' ? 'energetic' : 'stealth'))}
            calorieGoal={profile.calorieGoal}
            onCalorieGoalChange={(val) => updateProfile({ ...profile, calorieGoal: val })}
            waterGoalMl={profile.waterGoalMl}
            onWaterGoalChange={(val) => updateProfile({ ...profile, waterGoalMl: val })}
            unit={profile.unit}
            onUnitChange={(val) => updateProfile({ ...profile, unit: val })}
            username={profile.name}
            onUsernameChange={(val) => updateProfile({ ...profile, name: val })}
            reminders={reminders}
            onRemindersChange={setReminders}
            storagePrefs={storagePrefs}
            onStoragePrefsChange={updateStoragePrefs}
            onDataRestored={() => reloadAllData(userId)}
            cloudUserId={userId}
            onCloudAuthChange={(uid) => {
              setUserId(uid);
              reloadAllData(uid);
            }}
          />
        )}

        <CreatorFooter />
      </main>

      <nav
        className="fixed bottom-0 left-0 right-0 z-30 border-t px-2 py-2 backdrop-blur-md"
        style={{ backgroundColor: 'var(--bg-chrome)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 gap-1">
          {[
            { id: 'gps', label: 'Run', icon: MapPin },
            { id: 'feed', label: 'Feed', icon: Activity },
            { id: 'diet', label: 'Diet', icon: Utensils },
            { id: 'gym', label: 'Gym', icon: Dumbbell },
            { id: 'settings', label: 'Settings', icon: Settings },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id as Tab)}
              className="flex flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-bold transition"
              style={{ color: tab === id ? 'var(--text-primary)' : 'var(--text-muted)' }}
            >
              <Icon className="h-5 w-5" />
              {label}
            </button>
          ))}
        </div>
      </nav>

      {showOnboarding && (
        <OnboardingModal
          initialProfile={profile}
          onComplete={(newProfile, newStorage, newReminders) => {
            updateProfile(newProfile);
            updateStoragePrefs(newStorage);
            setReminders(newReminders);
            markOnboarded();
            setShowOnboarding(false);
          }}
        />
      )}
    </div>
  );
}

export default App;
