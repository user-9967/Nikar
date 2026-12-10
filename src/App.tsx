import { useEffect, useState } from 'react';
import { Activity, Dumbbell, LogIn, LogOut, MapPin, Settings, Utensils } from 'lucide-react';
import type { GpsActivity, GymWorkout, MealLog } from './types';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import { fetchFeedActivities, fetchGymWorkouts, fetchMeals } from './lib/storage';
import { GpsTracker } from './components/GpsTracker';
import { DietTracker } from './components/DietTracker';
import { GymTracker } from './components/GymTracker';
import { SocialFeed } from './components/SocialFeed';
import { SettingsView } from './components/SettingsView';
import { BrandLogo } from './components/BrandLogo';
import { ThemeBackground } from './components/ThemeBackground';

type Tab = 'feed' | 'gps' | 'diet' | 'gym' | 'settings';

export function App() {
  const [tab, setTab] = useState<Tab>('gps');
  const [theme, setTheme] = useState<'stealth' | 'energetic'>('stealth');
  const [calorieGoal, setCalorieGoal] = useState(2200);
  const [waterGoalMl, setWaterGoalMl] = useState(3000);
  const [unit, setUnit] = useState<'km' | 'mi'>('km');

  const [userId, setUserId] = useState<string>('demo-user');
  const [username, setUsername] = useState<string>(() => {
    try {
      return localStorage.getItem('sp_username_v1') || 'athlete';
    } catch {
      return 'athlete';
    }
  });

  const handleUsernameChange = (val: string) => {
    setUsername(val);
    try {
      localStorage.setItem('sp_username_v1', val);
    } catch {
      // Ignore storage errors
    }
  };
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showAuth, setShowAuth] = useState(false);
  const [authMsg, setAuthMsg] = useState<string | null>(null);

  const [meals, setMeals] = useState<MealLog[]>([]);
  const [workouts, setWorkouts] = useState<GymWorkout[]>([]);
  const [activities, setActivities] = useState<GpsActivity[]>([]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setUserId(data.user.id);
        setUsername(data.user.email?.split('@')[0] || 'athlete');
      }
    });
  }, []);

  useEffect(() => {
    fetchMeals(userId).then(setMeals);
    fetchGymWorkouts(userId).then(setWorkouts);
    fetchFeedActivities().then(setActivities);
  }, [userId]);

  const handleAuth = async (mode: 'signin' | 'signup') => {
    if (!supabase) return;
    setAuthMsg(null);
    const fn =
      mode === 'signin'
        ? supabase.auth.signInWithPassword({ email, password })
        : supabase.auth.signUp({ email, password });
    const { data, error } = await fn;
    if (error) {
      setAuthMsg(error.message);
      return;
    }
    if (data.user) {
      setUserId(data.user.id);
      setUsername(data.user.email?.split('@')[0] || 'athlete');
      setShowAuth(false);
    }
  };

  const handleSignOut = async () => {
    await supabase?.auth.signOut();
    setUserId('demo-user');
    setUsername('athlete');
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

          {isSupabaseConfigured && (
            userId === 'demo-user' ? (
              <button
                onClick={() => setShowAuth(true)}
                className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
              >
                <LogIn className="h-3.5 w-3.5" />
                Sign In
              </button>
            ) : (
              <button
                onClick={handleSignOut}
                className="flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <LogOut className="h-3.5 w-3.5" />
                @{username}
              </button>
            )
          )}
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-lg p-4">
        {tab === 'gps' && (
          <GpsTracker
            userId={userId}
            username={username}
            theme={theme}
            history={activities}
            onActivitySaved={(act) => setActivities((prev) => [act, ...prev])}
          />
        )}
        {tab === 'feed' && (
          <SocialFeed
            activities={activities}
            theme={theme}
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
            calorieGoal={calorieGoal}
            waterGoalMl={waterGoalMl}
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
            calorieGoal={calorieGoal}
            onCalorieGoalChange={setCalorieGoal}
            waterGoalMl={waterGoalMl}
            onWaterGoalChange={setWaterGoalMl}
            unit={unit}
            onUnitChange={setUnit}
            username={username}
            onUsernameChange={handleUsernameChange}
            isCloudConnected={isSupabaseConfigured && userId !== 'demo-user'}
          />
        )}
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

      {showAuth && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/80 p-4">
          <div
            className="w-full max-w-sm space-y-3 rounded-2xl border p-5"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
          >
            <h3 className="text-lg font-bold">Cloud Sync Account</h3>
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-sm"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-sm"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
            {authMsg && <p className="text-xs font-bold">{authMsg}</p>}
            <div className="flex gap-2">
              <button
                onClick={() => handleAuth('signin')}
                className="flex-1 rounded-xl py-2 text-sm font-bold"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
              >
                Sign In
              </button>
              <button
                onClick={() => handleAuth('signup')}
                className="flex-1 rounded-xl border py-2 text-sm font-bold"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                Sign Up
              </button>
            </div>
            <button
              onClick={() => setShowAuth(false)}
              className="w-full text-center text-xs"
              style={{ color: 'var(--text-muted)' }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
