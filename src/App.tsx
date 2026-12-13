import { useEffect, useState } from 'react';
import { Activity, Download, Dumbbell, MapPin, Settings, Utensils, X } from 'lucide-react';
import type { GpsActivity, GymWorkout, MealLog } from './types';
import { fetchFeedActivities, fetchGymWorkouts, fetchMeals } from './lib/storage';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import {
  applyOtaUpdate,
  checkForAppUpdate,
  initOtaUpdater,
  type AppUpdateInfo,
} from './lib/updater';
import {
  isOnboarded,
  loadProfile,
  markOnboarded,
  runAutomaticDailyBackupIfAuthorized,
  saveProfile,
  saveStoragePreferences,
  type AthleteProfile,
} from './lib/backup';
import {
  initNotificationListeners,
  loadReminderSettings,
  type ReminderSettings,
} from './lib/notifications';
import { GpsTracker } from './components/GpsTracker';
import { DietTracker } from './components/DietTracker';
import { GymTracker } from './components/GymTracker';
import { SocialFeed } from './components/SocialFeed';
import { SettingsView } from './components/SettingsView';
import { OnboardingModal } from './components/OnboardingModal';
import { BrandLogo } from './components/BrandLogo';
import { CreatorFooter } from './components/CreatorFooter';
import { ThemeBackground } from './components/ThemeBackground';

type Tab = 'gps' | 'feed' | 'diet' | 'gym';

export function App() {
  const [tab, setTab] = useState<Tab>('gps');
  const [showSettings, setShowSettings] = useState(false);
  const [theme, setTheme] = useState<'stealth' | 'energetic'>('stealth');
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => !isOnboarded());

  const [profile, setProfile] = useState<AthleteProfile>(() => loadProfile());
  const [reminders, setReminders] = useState<ReminderSettings>(() => loadReminderSettings());
  const [userId, setUserId] = useState<string>('demo-user');
  const [updateInfo, setUpdateInfo] = useState<AppUpdateInfo | null>(null);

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
    initOtaUpdater();
    const cleanupNotifications = initNotificationListeners();
    runAutomaticDailyBackupIfAuthorized();

    let lastCheckedAt = 0;
    const checkUpdates = (force = false) => {
      const now = Date.now();
      if (!force && now - lastCheckedAt < 60_000) return;
      lastCheckedAt = now;
      checkForAppUpdate().then((info) => {
        if (info) setUpdateInfo(info);
      });
    };

    checkUpdates(true);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkUpdates();
      }
    };
    const onFocus = () => checkUpdates();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', onFocus);

    if (isSupabaseConfigured && supabase) {
      supabase.auth.getUser().then(({ data }) => {
        const uid = data.user?.id || 'demo-user';
        setUserId(uid);
        reloadAllData(uid);
      });
    } else {
      reloadAllData('demo-user');
    }

    return () => {
      cleanupNotifications();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  const updateProfile = (next: AthleteProfile) => {
    setProfile(next);
    saveProfile(next);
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
            <span className="font-brand text-lg font-extrabold">NIKAR</span>
          </div>

          <button
            type="button"
            onClick={() => setShowSettings(true)}
            aria-label="Open Settings"
            className="flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition hover:opacity-80"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <span>@{profile.name || 'athlete'}</span>
            <Settings className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-lg space-y-4 p-4">
        {updateInfo && (
          <div
            className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
          >
            <span className="font-mono-stats font-bold">
              {updateInfo.isOta
                ? `v${updateInfo.version} downloaded & ready`
                : `v${updateInfo.version} update available`}
            </span>
            <div className="flex items-center gap-1.5">
              {updateInfo.isOta && updateInfo.bundleId ? (
                <button
                  type="button"
                  onClick={() => applyOtaUpdate(updateInfo.bundleId!)}
                  className="flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
                >
                  <Download className="h-3 w-3" />
                  Reload App
                </button>
              ) : (
                <a
                  href={updateInfo.downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
                >
                  <Download className="h-3 w-3" />
                  Update
                </a>
              )}
              <button
                type="button"
                onClick={() => setUpdateInfo(null)}
                aria-label="Dismiss update"
                className="rounded p-1 opacity-70 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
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
            onActivitySaved={(act) => {
              setActivities((prev) => [act, ...prev]);
              runAutomaticDailyBackupIfAuthorized();
            }}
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
            onMealAdded={(m) => {
              setMeals((prev) => [m, ...prev]);
              runAutomaticDailyBackupIfAuthorized();
            }}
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
            onWorkoutAdded={(w) => {
              setWorkouts((prev) => [w, ...prev]);
              runAutomaticDailyBackupIfAuthorized();
            }}
            onWorkoutUpdated={(w) =>
              setWorkouts((prev) => prev.map((item) => (item.id === w.id ? w : item)))
            }
            onWorkoutDeleted={(id) =>
              setWorkouts((prev) => prev.filter((item) => item.id !== id))
            }
          />
        )}

        <CreatorFooter />
      </main>

      <nav
        className="fixed bottom-0 left-0 right-0 z-30 border-t px-2 py-2 backdrop-blur-md"
        style={{ backgroundColor: 'var(--bg-chrome)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="mx-auto grid max-w-lg grid-cols-4 gap-1">
          {[
            { id: 'gps', label: 'Run', icon: MapPin },
            { id: 'feed', label: 'Feed', icon: Activity },
            { id: 'diet', label: 'Diet', icon: Utensils },
            { id: 'gym', label: 'Gym', icon: Dumbbell },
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

      {showSettings && (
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
          onClose={() => setShowSettings(false)}
        />
      )}

      {showOnboarding && (
        <OnboardingModal
          initialProfile={profile}
          onComplete={(newProfile, newStorage, newReminders) => {
            updateProfile(newProfile);
            saveStoragePreferences(newStorage);
            setReminders(newReminders);
            markOnboarded();
            runAutomaticDailyBackupIfAuthorized();
            setShowOnboarding(false);
          }}
        />
      )}
    </div>
  );
}

export default App;
