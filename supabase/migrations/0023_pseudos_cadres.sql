-- Couleurs de pseudo et cadres de photo (Nicolas, 2026-12-06).
-- Achetés en boutique (moitié du prix des bannières), mêmes conditions de circuits que les bannières.
-- Le catalogue est le même que src/lib/cosmetics.ts.

create table if not exists public.cosmetics (
  id text primary key,
  kind text not null check (kind in ('pseudo', 'cadre')),
  rarity text not null check (rarity in ('commun', 'rare', 'epique', 'legendaire', 'mythique', 'celeste')),
  price int not null check (price > 0),
  min_courses int not null default 0
);

insert into public.cosmetics (id, kind, rarity, price, min_courses) values
  ('ps-rouge', 'pseudo', 'commun', 25, 0),
  ('ps-bleu', 'pseudo', 'commun', 25, 0),
  ('ps-vert', 'pseudo', 'commun', 25, 0),
  ('ps-violet', 'pseudo', 'commun', 25, 0),
  ('ps-orange', 'pseudo', 'commun', 25, 0),
  ('ps-sunset', 'pseudo', 'rare', 60, 0),
  ('ps-ocean', 'pseudo', 'rare', 60, 0),
  ('ps-acide', 'pseudo', 'rare', 60, 0),
  ('ps-bonbon', 'pseudo', 'rare', 60, 0),
  ('ps-turbo', 'pseudo', 'epique', 150, 10),
  ('ps-aurore', 'pseudo', 'epique', 150, 10),
  ('ps-neon', 'pseudo', 'epique', 150, 10),
  ('ps-or', 'pseudo', 'legendaire', 300, 24),
  ('ps-rubis', 'pseudo', 'legendaire', 300, 24),
  ('ps-arc', 'pseudo', 'mythique', 1000, 48),
  ('ps-prisme', 'pseudo', 'mythique', 1000, 48),
  ('ps-gloire', 'pseudo', 'celeste', 1500, 48),
  ('cd-rouge', 'cadre', 'commun', 25, 0),
  ('cd-bleu', 'cadre', 'commun', 25, 0),
  ('cd-noir', 'cadre', 'commun', 25, 0),
  ('cd-sunset', 'cadre', 'rare', 60, 0),
  ('cd-ocean', 'cadre', 'rare', 60, 0),
  ('cd-double', 'cadre', 'rare', 60, 0),
  ('cd-turbo', 'cadre', 'epique', 150, 10),
  ('cd-aurore', 'cadre', 'epique', 150, 10),
  ('cd-neon', 'cadre', 'epique', 150, 10),
  ('cd-or', 'cadre', 'legendaire', 300, 24),
  ('cd-laurier', 'cadre', 'legendaire', 300, 24),
  ('cd-arc', 'cadre', 'mythique', 1000, 48),
  ('cd-orbite', 'cadre', 'mythique', 1000, 48),
  ('cd-gloire', 'cadre', 'celeste', 1500, 48)
on conflict (id) do update set kind = excluded.kind, rarity = excluded.rarity, price = excluded.price, min_courses = excluded.min_courses;

create table if not exists public.owned_cosmetics (
  player_id uuid not null references public.profiles(id) on delete cascade,
  cosmetic_id text not null references public.cosmetics(id),
  price int not null,
  bought_at timestamptz not null default now(),
  primary key (player_id, cosmetic_id)
);

alter table public.profiles add column if not exists name_style text references public.cosmetics(id);
alter table public.profiles add column if not exists frame_style text references public.cosmetics(id);

alter table public.cosmetics enable row level security;
alter table public.owned_cosmetics enable row level security;
drop policy if exists "lecture publique" on public.cosmetics;
drop policy if exists "lecture publique" on public.owned_cosmetics;
create policy "lecture publique" on public.cosmetics for select using (true);
create policy "lecture publique" on public.owned_cosmetics for select using (true);
revoke insert, update, delete on public.cosmetics, public.owned_cosmetics from anon, authenticated;
grant select on public.cosmetics, public.owned_cosmetics to anon, authenticated;
grant select (name_style, frame_style) on public.profiles to anon, authenticated;

-- Porte-monnaie : les achats de couleurs et de cadres sont retirés comme les bannières et les titres.
create or replace function public.coin_balance(p_player uuid) returns integer
language sql stable security definer set search_path = public as $$
  select (
    coalesce((select coins from public.time_coins(p_player)), 0)
    + coalesce((select sum(coins) from public.daily_visits where player_id = p_player), 0)
    + coalesce((select sum(coins) from public.claimed_successes where player_id = p_player), 0)
    - coalesce((select sum(price) from public.owned_banners where player_id = p_player), 0)
    - coalesce((select sum(price) from public.owned_titles where player_id = p_player), 0)
    - coalesce((select sum(price) from public.owned_cosmetics where player_id = p_player), 0)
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
    'paid_today', coalesce((select paid_today from public.time_coins(uid)), 0),
    'cosmetics', (select coalesce(json_agg(cosmetic_id), '[]'::json) from public.owned_cosmetics where player_id = uid),
    'name_style', (select name_style from public.profiles where id = uid),
    'frame_style', (select frame_style from public.profiles where id = uid)
  );
end $$;

create or replace function public.buy_cosmetic(p_id text) returns void
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  c public.cosmetics;
  played int;
begin
  if uid is null then raise exception 'not_logged_in'; end if;
  perform 1 from public.profiles where id = uid and not is_banned for update; -- un achat à la fois par joueur
  if not found then raise exception 'no_profile'; end if;
  select * into c from public.cosmetics where id = p_id;
  if not found then raise exception 'unknown_cosmetic'; end if;
  if exists (select 1 from public.owned_cosmetics where player_id = uid and cosmetic_id = p_id) then raise exception 'already_owned'; end if;
  select count(*) into played from public.best_times where player_id = uid;
  if played < c.min_courses then raise exception 'needs_courses'; end if;
  if public.coin_balance(uid) < c.price then raise exception 'not_enough_coins'; end if;
  insert into public.owned_cosmetics (player_id, cosmetic_id, price) values (uid, p_id, c.price);
end $$;

-- p_id = null : retirer sa couleur / son cadre.
create or replace function public.equip_cosmetic(p_kind text, p_id text) returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not_logged_in'; end if;
  if p_kind not in ('pseudo', 'cadre') then raise exception 'unknown_cosmetic'; end if;
  if p_id is not null and not exists (
    select 1 from public.owned_cosmetics o join public.cosmetics c on c.id = o.cosmetic_id
    where o.player_id = uid and o.cosmetic_id = p_id and c.kind = p_kind) then
    raise exception 'not_owned';
  end if;
  if p_kind = 'pseudo' then update public.profiles set name_style = p_id where id = uid;
  else update public.profiles set frame_style = p_id where id = uid; end if;
end $$;

revoke execute on function public.buy_cosmetic(text), public.equip_cosmetic(text, text) from public, anon;
grant execute on function public.buy_cosmetic(text), public.equip_cosmetic(text, text) to authenticated;
revoke execute on function public.coin_balance(uuid) from public, anon, authenticated;

-- Historique des jetons (exploit « Tirelire » : record de jetons) : les achats de couleurs et cadres comptent aussi.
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
    union all select bought_at, -price from public.owned_cosmetics where player_id = p_player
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
