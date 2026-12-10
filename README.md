# NIKAR

**NIKAR** *(from Greek **Níkē** — Victory)* is a minimalist, Greek-inspired fitness, running, walking, gym, and diet tracking mobile app for Android.

Designed for athletes who want zero clutter: pure dark monochrome by default, with a hidden high-energy red mode tucked inside Settings.

---

## Features

- **Live GPS Running & Walking Tracker**: Real-time route mapping, distance, pace, duration, calories, and automatic **Run & Walk History** saved on your device.
- **Instagram Story & Post Export**: Generate 9:16 Story or 4:5 Post cards with your photo, exact GPS route, start/finish markers, athlete name, and stats.
- **Gym Progress**: Log workout splits, exercises, weight × reps, and use the built-in **60s / 90s / 120s Rest Timer**.
- **Diet & Hydration**: Track daily calories, protein, carbs, fat, and quick-log water intake (+250 ml).
- **Community Feed**: Share public activities and give Kudos to other athletes.
- **Dual Theme**:
  - **Dark Mode** *(Default)* — Minimalist obsidian black, grey, and crisp white.
  - **Red Energy Mode** *(Settings → Theme)* — Bold red, white, and black high-contrast poster aesthetic.

---

## Download & Install (Android)

1. Go to the **[Releases](https://github.com/user-9967/nikar/releases)** page.
2. Download the latest `app-release.apk` (or `app-debug.apk`).
3. Open the file on your Android phone and allow installation.

---

## Run Locally / Build Android APK

```bash
npm install
npm run build
npx cap sync android
npx cap open android
```

### Optional Cloud Sync (Supabase Free Tier)
1. Create a free project at [supabase.com](https://supabase.com).
2. Run `supabase-schema.sql` in the Supabase SQL Editor.
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to `.env`, then rebuild and sync.
