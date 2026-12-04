-- Économie finale de MK Records (Nicolas, 2026-12-04). Même calcul que src/lib/medals.ts (timeCoins).
-- Pièces des temps : on peut poster autant de temps qu'on veut, mais
--  * le 1er temps sur un circuit rapporte toujours 15 pièces ;
--  * une amélioration rapporte 15 pièces, 5 fois par jour au maximum (heure de Paris, tous circuits confondus) ;
--  * un temps qui n'améliore rien ne rapporte rien ;
--  * preuve, seulement sur un temps payé : vidéo validée par le staff +10 (elle remplace la photo), sinon photo +5 ;
--  * les médailles sont toujours payées (une fois par circuit, en cascade).
-- Titres de circuit : achetés 50 pièces après avoir posté un temps sur le circuit.
-- Exploits : pièces une seule fois par exploit, vérifiées côté serveur (fonction claim-exploits).

-- Chaque temps validé et ce qu'il a rapporté, dans l'ordre (sert au solde et au « plus haut solde »).
create or replace function public.time_moves(p_player uuid)
returns table (at timestamptz, coins int, day date, improve boolean)
language sql stable security definer set search_path = public as $$
  with t as (
    select id, course_id, time_ms, created_at, proof_path, video_url, video_ok,
           (created_at at time zone 'Europe/Paris')::date as day,
           min(time_ms) over (partition by course_id order by created_at, id
                              rows between unbounded preceding and 1 preceding) as prev_best
    from public.times
    where player_id = p_player and status = 'approved'
  ), k as (
    select *, prev_best is null as first, (prev_best is not null and time_ms < prev_best) as improve from t
  ), n as (
    select *, case when improve then row_number() over (partition by day, improve order by created_at, id) end as nth from k
  ), p as (
    select *, (first or (improve and nth <= 5)) as paid from n
  )
  select created_at,
    ((case when paid then 15 + case when video_url is not null and video_ok then 10
                                    when proof_path is not null then 5 else 0 end else 0 end)
     + case when first then public.medal_coins(course_id, time_ms)
            when improve then public.medal_coins(course_id, time_ms) - public.medal_coins(course_id, prev_best)
            else 0 end)::int,
    day, improve
  from p
$$;

create or replace function public.time_coins(p_player uuid)
returns table (coins int, paid_today int)
language sql stable security definer set search_path = public as $$
  select coalesce(sum(m.coins), 0)::int,
         least(5, count(*) filter (where m.improve and m.day = public.paris_today()))::int
  from public.time_moves(p_player) m
$$;

------------------------------------------------------------
-- Titres de circuit achetés
------------------------------------------------------------
create table if not exists public.owned_titles (
  player_id uuid not null references public.profiles(id) on delete cascade,
  course_id text not null references public.courses(id),
  price int not null check (price >= 0),
  bought_at timestamptz not null default now(),
  primary key (player_id, course_id)
);
alter table public.owned_titles enable row level security;
drop policy if exists "lecture publique" on public.owned_titles;
create policy "lecture publique" on public.owned_titles for select using (true);
revoke insert, update, delete on public.owned_titles from anon, authenticated;
grant select on public.owned_titles to anon, authenticated;

------------------------------------------------------------
-- Exploits payés (écrit seulement par la fonction serveur claim-exploits)
------------------------------------------------------------
create table if not exists public.claimed_successes (
  player_id uuid not null references public.profiles(id) on delete cascade,
  success_id text not null check (char_length(success_id) <= 40),
  coins int not null check (coins between 0 and 1000),
  claimed_at timestamptz not null default now(),
  primary key (player_id, success_id)
);
alter table public.claimed_successes enable row level security;
revoke all on public.claimed_successes from anon, authenticated;

------------------------------------------------------------
-- Solde
------------------------------------------------------------
create or replace function public.coin_balance(p_player uuid) returns int
language sql stable security definer set search_path = public as $$
  select (
    coalesce((select coins from public.time_coins(p_player)), 0)
    + coalesce((select sum(coins) from public.daily_visits where player_id = p_player), 0)
    + coalesce((select sum(coins) from public.claimed_successes where player_id = p_player), 0)
    - coalesce((select sum(price) from public.owned_banners where player_id = p_player), 0)
    - coalesce((select sum(price) from public.owned_titles where player_id = p_player), 0)
  )::int
$$;

create or replace function public.my_wallet() returns json
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null or not exists (select 1 from public.profiles where id = uid) then return null; end if;
  return json_build_object(
    'coins', public.coin_balance(uid),
    'owned', (select coalesce(json_agg(x.id), '[]'::json) from (
                select 'classique' as id union select banner_id from public.owned_banners where player_id = uid) x),
    'equipped', (select banner_id from public.profiles where id = uid),
    'courses_played', (select count(*) from public.best_times where player_id = uid),
    'played', (select coalesce(json_agg(course_id), '[]'::json) from public.best_times where player_id = uid),
    'titles', (select coalesce(json_agg(course_id), '[]'::json) from public.owned_titles where player_id = uid),
    'streak', coalesce((select streak from public.daily_visits where player_id = uid and day >= public.paris_today() - 1
                        order by day desc limit 1), 0),
    'pending_videos', (select 10 * count(*) from public.times where player_id = uid and video_url is not null and not video_ok and status <> 'rejected'),
    'paid_today', coalesce((select paid_today from public.time_coins(uid)), 0)
  );
end $$;

-- La boutique du moment est tirée sur le site ; ici on vérifie le temps posté, le prix et les pièces.
create or replace function public.buy_title(p_course text) returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not_logged_in'; end if;
  perform 1 from public.profiles where id = uid and not is_banned for update; -- un achat à la fois par joueur
  if not found then raise exception 'no_profile'; end if;
  if not exists (select 1 from public.courses where id = p_course) then raise exception 'unknown_course'; end if;
  if exists (select 1 from public.owned_titles where player_id = uid and course_id = p_course) then raise exception 'already_owned'; end if;
  if not exists (select 1 from public.best_times where player_id = uid and course_id = p_course) then raise exception 'needs_time'; end if;
  if public.coin_balance(uid) < 50 then raise exception 'not_enough_coins'; end if;
  insert into public.owned_titles (player_id, course_id, price) values (uid, p_course, 50);
end $$;

-- Tout ce qu'il faut pour calculer les titres et exploits d'un joueur (lisible par tous, sans détail privé).
create or replace function public.player_progress(p_player uuid) returns json
language sql stable security definer set search_path = public as $$
  with t as (
    select course_id, time_ms, created_at, (video_ok and video_url is not null) as video
    from public.times where player_id = p_player and status = 'approved'
  ),
  moves as (
    select at, coins from public.time_moves(p_player)
    union all select (day::timestamp at time zone 'Europe/Paris'), coins from public.daily_visits where player_id = p_player
    union all select claimed_at, coins from public.claimed_successes where player_id = p_player
    union all select bought_at, -price from public.owned_banners where player_id = p_player
    union all select bought_at, -price from public.owned_titles where player_id = p_player
  ),
  weeks as (
    select w, w - (row_number() over (order by w))::int * 7 as grp
    from (select distinct (day - extract(isodow from day)::int) as w from public.daily_visits where player_id = p_player) x
  )
  select json_build_object(
    'times', (select coalesce(json_agg(json_build_object('courseId', course_id, 'timeMs', time_ms, 'createdAt', created_at, 'video', video) order by created_at), '[]'::json) from t),
    'purchases', (select coalesce(json_agg(json_build_object('bannerId', banner_id, 'boughtAt', bought_at)), '[]'::json) from public.owned_banners where player_id = p_player),
    'titles', (select coalesce(json_agg(course_id), '[]'::json) from public.owned_titles where player_id = p_player),
    'visitDays', (select count(*) from public.daily_visits where player_id = p_player),
    'bestStreak', (select coalesce(max(streak), 0) from public.daily_visits where player_id = p_player),
    'bestWeekStreak', (select coalesce(max(c), 0) from (select count(*) c from weeks group by grp) z),
    'maxCoins', (select coalesce(max(s), 0) from (select sum(coins) over (order by at rows unbounded preceding) s from moves) z),
    'events', (select coalesce(json_object_agg(kind, c), '{}'::json) from (select kind, count(*) c from public.player_events where player_id = p_player and kind <> 'secret' group by kind) z),
    'secrets', (select coalesce(json_agg(key), '[]'::json) from public.player_events where player_id = p_player and kind = 'secret'),
    'titleId', (select title_id from public.profiles where id = p_player),
    'showcase', (select to_json(showcase) from public.profiles where id = p_player)
  )
$$;

revoke execute on function public.time_moves(uuid), public.time_coins(uuid), public.coin_balance(uuid) from public, anon, authenticated;
revoke execute on function public.buy_title(text), public.my_wallet() from public, anon;
grant execute on function public.buy_title(text), public.my_wallet() to authenticated;

-- Prix des bannières mythiques (Supernovas) : 2 000 pièces au lieu de 5 000 (Nicolas, 2026-12-04).
update public.banners set price = 2000 where rarity = 'mythique';
