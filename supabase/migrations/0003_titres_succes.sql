-- Titres et succès (2026-12-04)
-- Les titres et succès sont recalculés sur le site à partir de l'historique du joueur.
-- La base garde seulement : le titre porté, la vitrine (3 succès) et quelques compteurs de secrets.

alter table public.profiles add column if not exists title_id text check (title_id is null or char_length(title_id) <= 60);
alter table public.profiles add column if not exists showcase text[] not null default '{}'
  check (cardinality(showcase) <= 3);

-- Petits compteurs : profils regardés, boutique ouverte, secrets trouvés…
create table if not exists public.player_events (
  player_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null,
  key text not null,
  created_at timestamptz not null default now(),
  primary key (player_id, kind, key)
);
alter table public.player_events enable row level security;
revoke all on public.player_events from anon, authenticated;

create or replace function public.track_event(p_kind text, p_key text default null) returns void
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  n int;
  k text;
begin
  if uid is null or not exists (select 1 from public.profiles where id = uid) then return; end if;
  select count(*) into n from public.player_events where player_id = uid and kind = p_kind;
  if p_kind = 'secret' then
    if p_key not in ('chez-nyko', 'clic', 'egare', 'fan', 'coucou') then raise exception 'bad_event'; end if;
    k := p_key;
  elsif p_kind = 'profile' then
    if p_key is null or p_key = uid::text or not exists (select 1 from public.profiles where id::text = p_key) then return; end if;
    k := p_key;
  elsif p_kind = 'self_view' then
    if n >= 50 then return; end if;
    k := (n + 1)::text;
  elsif p_kind = 'shop_day' then
    k := public.paris_today()::text;
  elsif p_kind = 'video_watch' then
    if not exists (select 1 from public.times where id::text = p_key and video_ok and status = 'approved' and player_id <> uid) then return; end if;
    k := p_key;
  elsif p_kind = 'champi' then
    if n >= 3 then return; end if;
    k := (n + 1)::text;
  else
    raise exception 'bad_event';
  end if;
  insert into public.player_events (player_id, kind, key) values (uid, p_kind, k) on conflict do nothing;
end $$;

create or replace function public.set_title(p_title text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not_logged_in'; end if;
  update public.profiles set title_id = nullif(left(p_title, 60), '') where id = auth.uid();
end $$;

create or replace function public.set_showcase(p_ids text[]) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not_logged_in'; end if;
  if cardinality(p_ids) > 3 or exists (select 1 from unnest(p_ids) x where char_length(x) > 40) then raise exception 'bad_showcase'; end if;
  update public.profiles set showcase = p_ids where id = auth.uid();
end $$;

-- Changer de bannière compte pour le secret « Indécis » (10 changements).
create or replace function public.equip_banner(p_banner text) returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); n int;
begin
  if uid is null then raise exception 'not_logged_in'; end if;
  if p_banner <> 'classique' and not exists (select 1 from public.owned_banners where player_id = uid and banner_id = p_banner) then
    raise exception 'not_owned';
  end if;
  update public.profiles set banner_id = p_banner where id = uid and banner_id <> p_banner;
  if found then
    select count(*) into n from public.player_events where player_id = uid and kind = 'banner_change';
    if n < 10 then insert into public.player_events (player_id, kind, key) values (uid, 'banner_change', (n + 1)::text) on conflict do nothing; end if;
  end if;
end $$;

-- Tout ce qu'il faut pour calculer les titres et succès d'un joueur (lisible par tous, sans détail privé).
create or replace function public.player_progress(p_player uuid) returns json
language sql stable security definer set search_path = public as $$
  with t as (
    select course_id, time_ms, created_at, (video_ok and video_url is not null) as video,
           min(time_ms) over (partition by course_id order by created_at, id) as best
    from public.times where player_id = p_player and status = 'approved'
  ),
  m as (
    select created_at as at,
           15 + case when video then 10 else 0 end
           + public.medal_coins(course_id, best)
           - coalesce(lag(public.medal_coins(course_id, best)) over (partition by course_id order by created_at), 0) as coins
    from t
  ),
  moves as (
    select at, coins from m
    union all select (day::timestamp at time zone 'Europe/Paris'), coins from public.daily_visits where player_id = p_player
    union all select bought_at, -price from public.owned_banners where player_id = p_player
  ),
  weeks as (
    select w, w - (row_number() over (order by w))::int * 7 as grp
    from (select distinct (day - extract(isodow from day)::int) as w from public.daily_visits where player_id = p_player) x
  )
  select json_build_object(
    'times', (select coalesce(json_agg(json_build_object('courseId', course_id, 'timeMs', time_ms, 'createdAt', created_at, 'video', video) order by created_at), '[]'::json) from t),
    'purchases', (select coalesce(json_agg(json_build_object('bannerId', banner_id, 'boughtAt', bought_at)), '[]'::json) from public.owned_banners where player_id = p_player),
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

revoke execute on function public.track_event(text, text), public.set_title(text), public.set_showcase(text[]), public.player_progress(uuid) from public, anon;
grant execute on function public.track_event(text, text), public.set_title(text), public.set_showcase(text[]) to authenticated;
grant execute on function public.player_progress(uuid) to anon, authenticated;
grant select (title_id, showcase) on public.profiles to anon, authenticated;
