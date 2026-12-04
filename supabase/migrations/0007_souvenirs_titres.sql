-- Souvenir des titres de classement perdus (Nicolas, 2026-12-04) : « Empereur · détenu du … au … ».
-- La base note qui détient chacun des 7 titres légendaires, avec les dates. Mêmes règles que le site
-- (src/lib/rankings.ts et computeUnlocks dans src/lib/achievements.ts).

create table if not exists public.title_holds (
  id bigint generated always as identity primary key,
  title text not null,
  player_id uuid not null references public.profiles(id) on delete cascade,
  since timestamptz not null default now(),
  until timestamptz
);
create unique index if not exists title_holds_open on public.title_holds (title, player_id) where until is null;
create index if not exists title_holds_player on public.title_holds (player_id);
alter table public.title_holds enable row level security;
revoke all on public.title_holds from anon, authenticated;

-- Qui détient quoi en ce moment (les égalités au n°1 se partagent le titre, comme sur le site).
create or replace function public.current_title_holders()
returns table (title text, player_id uuid)
language sql stable security definer set search_path = public as $$
  with lb as (
    select l.course_id, l.player_id, l.time_ms, l.rank, l.created_at, c.ref_ms
    from public.course_leaderboard l join public.courses c on c.id = l.course_id
  ), per as (
    select player_id,
      count(*) as played,
      sum(time_ms) as total,
      count(*) filter (where rank = 1) as f,
      count(*) filter (where rank = 2) as s,
      count(*) filter (where rank = 3) as t,
      bool_or(rank = 1 and created_at < now() - interval '100 days') as old,
      sum(case when ref_ms is null then 0 when time_ms <= ref_ms * 1.0125 then 5 when time_ms <= ref_ms * 1.025 then 3
               when time_ms <= ref_ms * 1.05 then 2 when time_ms <= ref_ms * 1.075 then 1 else 0 end) as score,
      count(*) filter (where time_ms <= ref_ms * 1.0125) as d,
      count(*) filter (where time_ms > ref_ms * 1.0125 and time_ms <= ref_ms * 1.025) as o,
      count(*) filter (where time_ms > ref_ms * 1.025 and time_ms <= ref_ms * 1.05) as a
    from lb group by player_id
  ), tt as (
    select player_id, rank() over (order by total) as r from per where played >= (select count(*) from public.courses)
  ), rr as (
    select player_id, rank() over (order by f desc, s desc, t desc) as r from per where f + s + t > 0
  ), mm as (
    select player_id, rank() over (order by score desc, d desc, o desc, a desc) as r from per where score > 0
  )
  select 't:Empereur', player_id from tt where r = 1
  union all select 't:Némésis', player_id from tt where r = 2
  union all select 't:Seigneur', player_id from rr where r = 1
  union all select 't:Monarque', player_id from mm where r = 1
  union all select 't:Champion', player_id from per where f >= 1
  union all select 't:Divin', player_id from per where f >= 5
  union all select 't:Intouchable', player_id from per where old
$$;

-- Ferme les titres perdus, ouvre les titres gagnés.
create or replace function public.refresh_title_holds() returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.title_holds h set until = now()
    where h.until is null and not exists (select 1 from public.current_title_holders() c where c.title = h.title and c.player_id = h.player_id);
  insert into public.title_holds (title, player_id)
    select c.title, c.player_id from public.current_title_holders() c
    where not exists (select 1 from public.title_holds h where h.until is null and h.title = c.title and h.player_id = c.player_id);
end $$;

create or replace function public.on_rankings_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.refresh_title_holds();
  return null;
end $$;

-- Un temps validé, refusé ou effacé, un joueur banni : les titres peuvent changer.
drop trigger if exists title_holds_times on public.times;
create trigger title_holds_times after insert or update or delete on public.times
  for each statement execute function public.on_rankings_change();
drop trigger if exists title_holds_profiles on public.profiles;
create trigger title_holds_profiles after update of is_banned on public.profiles
  for each statement execute function public.on_rankings_change();
-- « Intouchable » dépend des jours qui passent : on revérifie à chaque première visite du jour d'un joueur.
drop trigger if exists title_holds_visits on public.daily_visits;
create trigger title_holds_visits after insert on public.daily_visits
  for each statement execute function public.on_rankings_change();

revoke execute on function public.current_title_holders(), public.refresh_title_holds(), public.on_rankings_change() from public, anon, authenticated;

-- Les souvenirs sont publics : on les ajoute à player_progress.
create or replace function public.lost_titles(p_player uuid) returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('title', title, 'since', since, 'until', until) order by until desc), '[]'::json)
  from public.title_holds where player_id = p_player and until is not null
$$;
revoke execute on function public.lost_titles(uuid) from public;
grant execute on function public.lost_titles(uuid) to anon, authenticated;
