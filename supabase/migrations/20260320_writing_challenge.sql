-- ============================================
-- PROFILES
-- ============================================
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  streak_current int default 0,
  streak_best int default 0,
  total_sessions int default 0,
  avg_wpm numeric default 0,
  max_wpm numeric default 0,
  last_session_date date,
  created_at timestamptz default now()
);

alter table public.profiles enable row level security;

create policy "Users can read own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

-- ============================================
-- WRITING SESSIONS
-- ============================================
create table if not exists public.writing_sessions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  prompt text not null,
  duration_seconds int not null,
  content text not null,
  word_count int not null,
  wpm numeric not null,
  is_journal boolean default false,
  is_pinned boolean default false,
  created_at timestamptz default now()
);

create index if not exists idx_writing_sessions_user_date
  on public.writing_sessions (user_id, created_at desc);

alter table public.writing_sessions enable row level security;

create policy "Users can read own sessions"
  on public.writing_sessions for select
  using (auth.uid() = user_id);

create policy "Users can insert own sessions"
  on public.writing_sessions for insert
  with check (auth.uid() = user_id);

create policy "Users can update own sessions"
  on public.writing_sessions for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own sessions"
  on public.writing_sessions for delete
  using (auth.uid() = user_id);

-- ============================================
-- ACHIEVEMENTS
-- ============================================
create table if not exists public.achievements (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  achievement_key text not null,
  unlocked_at timestamptz default now(),
  unique(user_id, achievement_key)
);

create index if not exists idx_achievements_user
  on public.achievements (user_id);

alter table public.achievements enable row level security;

create policy "Users can read own achievements"
  on public.achievements for select
  using (auth.uid() = user_id);

create policy "Users can insert own achievements"
  on public.achievements for insert
  with check (auth.uid() = user_id);

-- ============================================
-- AUTO-CREATE PROFILE ON SIGNUP
-- ============================================
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id)
  values (new.id)
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
