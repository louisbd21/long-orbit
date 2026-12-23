-- Long Orbit online, step 3: shared games and their orders.
-- Paste all of this in Supabase > SQL Editor, then press Run. Run it once.
-- (setup.sql is step 1, the counter. It was run already: do not run it again.)

-- 1. THE DATABASE CLOCK, in milliseconds. A phone asks it the time when it opens a game,
-- and corrects its own clock: the steps of the game never depend on one phone's clock.
create function public.clock_ms() returns bigint
  language sql stable
  as $$ select (extract(epoch from clock_timestamp()) * 1000)::bigint $$;

-- 2. GAMES. One row per game. Never the game itself: only what is needed to rebuild it.
create table public.games (
  code       text primary key check (code ~ '^[a-z0-9]{5,12}$'),       -- the link: game.html?g=k7x2p
  seed       integer not null,
  -- who plays: sorted, no seat twice (a bad row must never crash a phone nor tilt the planet's sector)
  seats      integer[] not null check (seats in ('{0,1,2}', '{0,1}', '{0,2}', '{1,2}', '{0}', '{1}', '{2}')),
  -- how many tasks each commander has, 0 to 10. Never their text
  tasks      integer[] not null check (cardinality(tasks) = 3 and 0 <= all (tasks) and 10 >= all (tasks)),
  step_ms    integer not null check (step_ms between 100 and 600000),    -- real ms per step: 600000 = 10 real minutes
  start      bigint not null default (extract(epoch from now()) * 1000)::bigint, -- the database clock, in ms
  created_at timestamptz not null default now()
);

-- 3. ORDERS. One row per order, in the sequence the database received them.
create table public.orders (
  id         bigint generated always as identity primary key,           -- splits two orders of the same step
  game       text not null references public.games (code),
  "by"       integer not null check ("by" in (0, 1, 2)),                -- the commander who gives it
  type       text not null check (length(type) between 1 and 20),
  details    jsonb not null default '{}' check (jsonb_typeof(details) = 'object' and length(details::text) < 2000),
  created_at timestamptz not null default now(),                       -- the database clock
  tick       integer not null default 0                                  -- the step, written below. Never by a phone
);
create index orders_game on public.orders (game, id);

-- The step of an order comes from the database clock: floor((now - start) / step_ms).
-- It is written into the row once, so every phone reads the same number. No phone reads a date.
create function public.order_tick() returns trigger
  language plpgsql
  as $$
declare
  g public.games;
begin
  select * into g from public.games where code = new.game;
  if not found then raise exception 'unknown game %', new.game; end if;
  new.created_at := now();
  new.tick := greatest(0, floor(((extract(epoch from new.created_at) * 1000)::bigint - g.start) / g.step_ms::numeric));
  return new;
end $$;
create trigger order_tick before insert on public.orders
  for each row execute function public.order_tick();

-- 4. THE RIGHTS. "anon" means any visitor using the public key.
-- Read both tables, add rows to both, never change or delete a row.
revoke all on public.games, public.orders from anon, authenticated;
grant select on public.games, public.orders to anon;
grant insert (code, seed, seats, tasks, step_ms) on public.games to anon; -- not start: the database sets it
grant insert (game, "by", type, details) on public.orders to anon;        -- not tick, not created_at
revoke all on function public.clock_ms() from public;
grant execute on function public.clock_ms() to anon;

-- 5. THE ROW RULES (Row Level Security): everything is refused unless a policy says yes.
alter table public.games enable row level security;
alter table public.orders enable row level security;
create policy "anyone can read games" on public.games for select to anon using (true);
create policy "anyone can add a game" on public.games for insert to anon with check (true);
create policy "anyone can read orders" on public.orders for select to anon using (true);
create policy "anyone can add an order" on public.orders for insert to anon with check (true);

-- 6. LIVE UPDATES: announce new orders to the open pages.
alter publication supabase_realtime add table public.orders;
