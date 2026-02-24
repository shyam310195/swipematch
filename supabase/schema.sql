-- ═══════════════════════════════════════════════════════════════════════════
-- SwipeMatch Database Schema
-- Run this entire file in: Supabase Dashboard → SQL Editor → New Query → Run
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── Sessions ────────────────────────────────────────────────────────────────
create table if not exists sessions (
  id            uuid default gen_random_uuid() primary key,
  code          text unique not null,
  host_name     text not null,
  category      text not null default 'restaurants',  -- 'restaurants' | 'movies' | 'activities'
  threshold     int not null default 100,              -- % of members needed to match
  location_lat  float,                                 -- host's GPS lat
  location_lng  float,                                 -- host's GPS lng
  is_active     boolean default true,
  created_at    timestamptz default now()
);

-- ─── Session Members ──────────────────────────────────────────────────────────
create table if not exists session_members (
  id          uuid default gen_random_uuid() primary key,
  session_id  uuid references sessions(id) on delete cascade,
  user_name   text not null,
  joined_at   timestamptz default now(),
  unique(session_id, user_name)
);

-- ─── Votes ────────────────────────────────────────────────────────────────────
create table if not exists votes (
  id          uuid default gen_random_uuid() primary key,
  session_id  uuid references sessions(id) on delete cascade,
  user_name   text not null,
  item_id     text not null,
  direction   text not null check (direction in ('left', 'right')),
  created_at  timestamptz default now(),
  unique(session_id, user_name, item_id)   -- one vote per user per item
);

-- ─── Matches ──────────────────────────────────────────────────────────────────
create table if not exists matches (
  id          uuid default gen_random_uuid() primary key,
  session_id  uuid references sessions(id) on delete cascade,
  item_id     text not null,
  item_data   jsonb not null,              -- full snapshot of the matched item
  matched_at  timestamptz default now(),
  unique(session_id, item_id)
);

-- ─── Enable Real-Time ────────────────────────────────────────────────────────
-- This allows the app to receive live updates when votes/matches are added
alter publication supabase_realtime add table votes;
alter publication supabase_realtime add table matches;
alter publication supabase_realtime add table session_members;

-- ─── Row Level Security (RLS) ─────────────────────────────────────────────────
-- Allow anyone with the anon key to read/write (suitable for a session-based app)
alter table sessions enable row level security;
alter table session_members enable row level security;
alter table votes enable row level security;
alter table matches enable row level security;

create policy "Allow all on sessions"        on sessions        for all using (true) with check (true);
create policy "Allow all on session_members" on session_members for all using (true) with check (true);
create policy "Allow all on votes"           on votes           for all using (true) with check (true);
create policy "Allow all on matches"         on matches         for all using (true) with check (true);

-- ─── Indexes for performance ──────────────────────────────────────────────────
create index if not exists idx_votes_session     on votes(session_id);
create index if not exists idx_votes_item        on votes(session_id, item_id);
create index if not exists idx_matches_session   on matches(session_id);
create index if not exists idx_members_session   on session_members(session_id);
