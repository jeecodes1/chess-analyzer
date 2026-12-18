-- Ratings for online games ("Learn opening from your mistakes").
-- Paste all of this into Supabase: SQL Editor -> New query -> Run.
-- Safe to run more than once.
--
-- Elo rating system:
--   expected score  E = 1 / (1 + 10 ^ ((opponent - you) / 400))
--   new rating      R' = R + K * (S - E)
--   S = 1 for a win, 0.5 for a draw, 0 for a loss. K = 32. Everyone starts at 1200.

create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text,
  rating int not null default 1200,
  games int not null default 0,
  wins int not null default 0,
  draws int not null default 0,
  losses int not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.rated_games (
  id text primary key,
  white uuid not null references public.profiles (id) on delete cascade,
  black uuid not null references public.profiles (id) on delete cascade,
  result text not null check (result in ('white', 'black', 'draw')),
  white_before int not null,
  black_before int not null,
  white_after int not null,
  black_after int not null,
  moves text,
  played_at timestamptz not null default now()
);

-- Anyone may read ratings and results; nobody may write them directly.
-- Changes only happen through the two functions below.
alter table public.profiles enable row level security;
alter table public.rated_games enable row level security;
drop policy if exists "ratings are public" on public.profiles;
create policy "ratings are public" on public.profiles for select using (true);
drop policy if exists "games are public" on public.rated_games;
create policy "games are public" on public.rated_games for select using (true);
revoke insert, update, delete on public.profiles from anon, authenticated;
revoke insert, update, delete on public.rated_games from anon, authenticated;

-- Create (or rename) your own profile.
create or replace function public.ensure_profile(p_name text)
returns public.profiles
language plpgsql security definer set search_path = public as $$
declare me public.profiles;
begin
  if auth.uid() is null then raise exception 'sign in first'; end if;
  insert into profiles (id, name) values (auth.uid(), left(p_name, 40))
  on conflict (id) do update set name = left(excluded.name, 40)
  returning * into me;
  return me;
end $$;

-- Record a finished game once and update both ratings.
-- Only one of the two players can call it; calling it twice changes nothing.
create or replace function public.finish_game(p_id text, p_white uuid, p_black uuid, p_result text, p_moves text default null)
returns json
language plpgsql security definer set search_path = public as $$
declare
  g public.rated_games;
  rw int; rb int; ew float8; sw float8; nw int; nb int;
  k constant int := 32;
begin
  if auth.uid() is null or auth.uid() not in (p_white, p_black) then raise exception 'only the two players can record this game'; end if;
  if p_white = p_black then raise exception 'you cannot play yourself'; end if;
  if p_result not in ('white', 'black', 'draw') then raise exception 'unknown result'; end if;
  perform pg_advisory_xact_lock(hashtext(p_id));

  select * into g from rated_games where id = p_id;
  if found then
    return json_build_object('white_before', g.white_before, 'black_before', g.black_before,
                             'white_after', g.white_after, 'black_after', g.black_after, 'already', true);
  end if;

  insert into profiles (id) values (p_white) on conflict do nothing;
  insert into profiles (id) values (p_black) on conflict do nothing;
  select rating into rw from profiles where id = p_white for update;
  select rating into rb from profiles where id = p_black for update;

  ew := 1.0 / (1.0 + power(10.0, (rb - rw) / 400.0));
  sw := case p_result when 'white' then 1.0 when 'black' then 0.0 else 0.5 end;
  nw := round(rw + k * (sw - ew));
  nb := round(rb + k * ((1.0 - sw) - (1.0 - ew)));

  update profiles set rating = nw, games = games + 1, wins = wins + (sw = 1)::int,
    draws = draws + (sw = 0.5)::int, losses = losses + (sw = 0)::int, updated_at = now() where id = p_white;
  update profiles set rating = nb, games = games + 1, wins = wins + (sw = 0)::int,
    draws = draws + (sw = 0.5)::int, losses = losses + (sw = 1)::int, updated_at = now() where id = p_black;
  insert into rated_games (id, white, black, result, white_before, black_before, white_after, black_after, moves)
    values (p_id, p_white, p_black, p_result, rw, rb, nw, nb, left(p_moves, 5000));

  return json_build_object('white_before', rw, 'black_before', rb, 'white_after', nw, 'black_after', nb, 'already', false);
end $$;

revoke all on function public.ensure_profile(text) from public, anon;
revoke all on function public.finish_game(text, uuid, uuid, text, text) from public, anon;
grant execute on function public.ensure_profile(text) to authenticated;
grant execute on function public.finish_game(text, uuid, uuid, text, text) to authenticated;
