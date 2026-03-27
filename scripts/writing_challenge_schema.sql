-- ============================================
-- WRITING CHALLENGE SCHEMA
-- Run this in Supabase SQL Editor
-- ============================================

-- ============================================
-- PROFILES (Update existing table)
-- ============================================
ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS streak_current int default 0,
  ADD COLUMN IF NOT EXISTS streak_best int default 0,
  ADD COLUMN IF NOT EXISTS total_sessions int default 0,
  ADD COLUMN IF NOT EXISTS avg_wpm numeric default 0,
  ADD COLUMN IF NOT EXISTS max_wpm numeric default 0,
  ADD COLUMN IF NOT EXISTS last_session_date date;

-- Note: RLS policies for profiles are already set up in supabase_setup.sql

-- ============================================
-- WRITING SESSIONS
-- ============================================
create table writing_sessions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references profiles(id) on delete cascade not null,
  prompt text not null,
  duration_seconds int not null,
  content text not null,
  word_count int not null,
  wpm numeric not null,
  is_journal boolean default false,
  created_at timestamptz default now()
);

create index idx_writing_sessions_user_date on writing_sessions (user_id, created_at desc);

alter table writing_sessions enable row level security;

create policy "Users can read own sessions"
  on writing_sessions for select
  using (auth.uid() = user_id);

create policy "Users can insert own sessions"
  on writing_sessions for insert
  with check (auth.uid() = user_id);

create policy "Users can update own sessions"
  on writing_sessions for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own sessions"
  on writing_sessions for delete
  using (auth.uid() = user_id);

-- ============================================
-- ACHIEVEMENTS
-- ============================================
create table achievements (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references profiles(id) on delete cascade not null,
  achievement_key text not null,
  unlocked_at timestamptz default now(),
  unique(user_id, achievement_key)
);

create index idx_achievements_user on achievements (user_id);

alter table achievements enable row level security;

create policy "Users can read own achievements"
  on achievements for select
  using (auth.uid() = user_id);

create policy "Users can insert own achievements"
  on achievements for insert
  with check (auth.uid() = user_id);


