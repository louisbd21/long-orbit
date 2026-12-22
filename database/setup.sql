-- Long Orbit online, step 1: the shared counter.
-- Paste all of this in Supabase > SQL Editor, then press Run. Run it once.

-- 1. THE TABLE. One row per press. We never store the total: we count the rows.
create table public.presses (
  id         bigint generated always as identity primary key,
  player     text not null check (player in ('Louis', 'Mika', 'Noa')),
  created_at timestamptz not null default now()   -- the database's clock, not the player's
);

-- 2. THE RIGHTS. "anon" means any visitor using the public key.
-- Remove everything first, then give back only what the page needs.
revoke all on public.presses from anon, authenticated;
grant select on public.presses to anon;           -- read the rows
grant insert (player) on public.presses to anon;  -- add a row, choosing only "player"
-- No update and no delete: nobody can rewrite the past from the page.

-- 3. THE ROW RULES (Row Level Security). With this on, everything is refused
-- unless a policy says yes.
alter table public.presses enable row level security;
create policy "anyone can read presses" on public.presses
  for select to anon using (true);
create policy "anyone can add a press" on public.presses
  for insert to anon with check (true);

-- 4. LIVE UPDATES. Tell Supabase to announce new rows to the open pages.
alter publication supabase_realtime add table public.presses;