-- Pièces des temps (Nicolas, 2026-12-04) : on peut poster autant de temps qu'on veut, mais
--  * le 1er temps sur un circuit rapporte toujours 15 pièces ;
--  * une amélioration rapporte 15 pièces, 5 fois par jour au maximum (heure de Paris, tous circuits confondus) ;
--  * les médailles sont toujours payées (une fois par circuit, en cascade) ;
--  * un temps qui n'améliore rien ne rapporte rien.
-- Preuves (Nicolas, 2026-12-04), seulement sur un temps payé : vidéo validée +10 (remplace la photo), sinon photo +5.
-- Même calcul que timeCoins() dans src/lib/medals.ts.

create or replace function public.time_coins(p_player uuid)
returns table (coins int, paid_today int)
language sql stable security definer set search_path = public as $$
  with t as (
    select course_id, time_ms, created_at, proof_path, video_url, video_ok,
           (created_at at time zone 'Europe/Paris')::date as day,
           min(time_ms) over (partition by course_id order by created_at, id
                              rows between unbounded preceding and 1 preceding) as prev_best
    from public.times
    where player_id = p_player and status = 'approved'
  ), k as (
    select *, prev_best is null as first,
           (prev_best is not null and time_ms < prev_best) as improve
    from t
  ), n as (
    select *, case when improve then row_number() over (partition by day, improve order by created_at) end as nth
    from k
  )
  , p as (
    select *, (first or (improve and nth <= 5)) as paid from n
  )
  select
    (count(*) filter (where paid) * 15
     + 10 * count(*) filter (where paid and video_url is not null and video_ok)
     + 5 * count(*) filter (where paid and not (video_url is not null and video_ok) and proof_path is not null))::int,
    least(5, count(*) filter (where improve and day = public.paris_today()))::int
  from p
$$;

create or replace function public.coin_balance(p_player uuid) returns int
language sql stable security definer set search_path = public as $$
  select (
    coalesce((select coins from public.time_coins(p_player)), 0)
    + coalesce((select sum(public.medal_coins(b.course_id, b.time_ms))
              from public.best_times b where b.player_id = p_player), 0)
    + coalesce((select sum(coins) from public.daily_visits where player_id = p_player), 0)
    - coalesce((select sum(price) from public.owned_banners where player_id = p_player), 0)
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
    'streak', coalesce((select streak from public.daily_visits where player_id = uid and day >= public.paris_today() - 1
                        order by day desc limit 1), 0),
    'pending_videos', (select 10 * count(*) from public.times where player_id = uid and video_url is not null and not video_ok and status <> 'rejected'),
    'paid_today', coalesce((select paid_today from public.time_coins(uid)), 0)
  );
end $$;

revoke execute on function public.time_coins(uuid) from public, anon, authenticated;

-- Prix des bannières mythiques (Supernovas) : 2 000 pièces au lieu de 5 000 (Nicolas, 2026-12-04).
update public.banners set price = 2000 where rarity = 'mythique';
