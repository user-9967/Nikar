-- Run this in your Supabase SQL Editor (https://supabase.com/dashboard)
-- 1. Profiles table
create table if not exists profiles (
  id uuid references auth.users on delete cascade primary key,
  username text unique not null,
  full_name text,
  daily_calorie_goal int default 2200,
  created_at timestamptz default now()
);

alter table profiles enable row level security;
create policy "Public profiles are viewable by everyone" on profiles for select using (true);
create policy "Users can insert their own profile" on profiles for insert with check (auth.uid() = id);
create policy "Users can update own profile" on profiles for update using (auth.uid() = id);

-- 2. Meal Logs (Diet)
create table if not exists meal_logs (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  name text not null,
  meal_type text not null,
  calories int not null,
  protein int default 0,
  carbs int default 0,
  fat int default 0,
  water_ml int default 0,
  created_at timestamptz default now()
);

alter table meal_logs enable row level security;
create policy "Users can view own meals" on meal_logs for select using (auth.uid() = user_id);
create policy "Users can insert own meals" on meal_logs for insert with check (auth.uid() = user_id);
create policy "Users can delete own meals" on meal_logs for delete using (auth.uid() = user_id);

-- 3. Gym Workouts
create table if not exists gym_workouts (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  title text not null,
  exercises jsonb not null default '[]'::jsonb,
  duration_min int default 45,
  created_at timestamptz default now()
);

alter table gym_workouts enable row level security;
create policy "Users can view own workouts" on gym_workouts for select using (auth.uid() = user_id);
create policy "Users can insert own workouts" on gym_workouts for insert with check (auth.uid() = user_id);
create policy "Users can delete own workouts" on gym_workouts for delete using (auth.uid() = user_id);

-- 4. GPS Activities (Running & Walking - Strava-style public feed)
create table if not exists gps_activities (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  username text not null,
  type text not null check (type in ('run', 'walk')),
  title text not null,
  distance_km numeric(8,3) not null,
  duration_sec int not null,
  pace_min_per_km numeric(6,2) not null,
  calories int not null,
  route jsonb not null default '[]'::jsonb,
  is_public boolean default true,
  kudos_count int default 0,
  created_at timestamptz default now()
);

alter table gps_activities enable row level security;
create policy "Public activities are viewable by everyone" on gps_activities for select using (is_public = true or auth.uid() = user_id);
create policy "Users can insert own activities" on gps_activities for insert with check (auth.uid() = user_id);
create policy "Users can update own activities" on gps_activities for update using (auth.uid() = user_id);

-- Safe RPC for incrementing kudos without exposing UPDATE on the whole row
create or replace function increment_kudos(activity_id uuid)
returns void
language sql
security definer
as $$
  update gps_activities
  set kudos_count = kudos_count + 1
  where id = activity_id and is_public = true;
$$;
