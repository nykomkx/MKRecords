-- MK Records : pièces, boutique de bannières et collection (2026-12-03)
-- Les règles sont les mêmes que dans src/lib/medals.ts et src/lib/banners.ts.

------------------------------------------------------------
-- Temps de référence (records de France fixés par Nicolas) pour les médailles
------------------------------------------------------------
alter table public.courses add column if not exists ref_ms int;
update public.courses c set ref_ms = v.ref_ms from (values
  ('mario-bros-circuit', 108043),
  ('crown-city', 124537),
  ('whistlestop-summit', 104706),
  ('dk-spaceport', 89703),
  ('desert-hills', 91978),
  ('shy-guy-bazaar', 110559),
  ('wario-stadium', 120327),
  ('airship-fortress', 114903),
  ('dk-pass', 119185),
  ('starview-peak', 129543),
  ('sky-high-sundae', 113053),
  ('wario-shipyard', 135904),
  ('koopa-troopa-beach', 86531),
  ('faraway-oasis', 116290),
  ('peach-stadium', 135953),
  ('peach-beach', 100527),
  ('salty-salty-speedway', 115452),
  ('dino-dino-jungle', 104853),
  ('great-block-ruins', 123596),
  ('cheep-cheep-falls', 114941),
  ('dandelion-depths', 138670),
  ('boo-cinema', 124253),
  ('dry-bones-burnout', 126063),
  ('moo-moo-meadows', 114329),
  ('choco-mountain', 120711),
  ('toads-factory', 111585),
  ('bowsers-castle', 130978),
  ('acorn-heights', 117600),
  ('mario-circuit', 62978),
  ('rainbow-road', 235522),
  ('snes-choco-island-1', 89122),
  ('snes-choco-island-2', 125129),
  ('snes-koopa-beach-1', 74602),
  ('snes-vanilla-lake-1', 82959),
  ('snes-mario-circuit-1', 75727),
  ('snes-mario-circuit-2', 100809),
  ('snes-mario-circuit-3', 114109),
  ('snes-ghost-valley-1', 103167),
  ('snes-ghost-valley-2', 96086),
  ('snes-ghost-valley-3', 134718),
  ('mario-bros-circuit-2', 162654),
  ('desert-hills-2', 89972),
  ('shy-guy-bazaar-2', 109982),
  ('wario-stadium-2', 124678),
  ('airship-fortress-2', 104259),
  ('dk-pass-2', 117956),
  ('koopa-troopa-beach-2', 87115),
  ('salty-salty-speedway-2', 135596)
) as v(id, ref_ms) where c.id = v.id;

-- Pièces d'une médaille, en cascade (Diamant donne aussi Or, Argent et Bronze)
create or replace function public.medal_coins(p_course text, p_time_ms int) returns int
language sql stable set search_path = public as $$
  select case when c.ref_ms is null then 0 else
    (case when p_time_ms <= c.ref_ms * 1.10 then 10 else 0 end) +
    (case when p_time_ms <= c.ref_ms * 1.05 then 25 else 0 end) +
    (case when p_time_ms <= c.ref_ms * 1.025 then 50 else 0 end) +
    (case when p_time_ms <= c.ref_ms * 1.0125 then 100 else 0 end)
  end from public.courses c where c.id = p_course
$$;

------------------------------------------------------------
-- Bannières
------------------------------------------------------------
create table if not exists public.banners (
  id text primary key,
  rarity text not null check (rarity in ('commun', 'rare', 'epique', 'legendaire', 'mythique')),
  price int not null check (price > 0),
  min_courses int not null default 0
);
insert into public.banners (id, rarity, price, min_courses) values
  ('neige', 'commun', 50, 0),
  ('classique', 'commun', 50, 0),
  ('rayures-noires', 'commun', 50, 0),
  ('onyx', 'commun', 50, 0),
  ('arrivee', 'commun', 50, 0),
  ('ligne-verte', 'commun', 50, 0),
  ('ligne-violette', 'commun', 50, 0),
  ('ligne-or', 'commun', 50, 0),
  ('vitesse', 'epique', 300, 10),
  ('turbo', 'epique', 300, 10),
  ('ultra-turbo', 'epique', 300, 10),
  ('vitesse-or', 'epique', 300, 10),
  ('carbone', 'rare', 120, 0),
  ('carbone-blanc', 'rare', 120, 0),
  ('carbone-bleu', 'rare', 120, 0),
  ('carbone-vert', 'rare', 120, 0),
  ('acide', 'rare', 120, 0),
  ('degrade-ocean', 'rare', 120, 0),
  ('degrade-sunset', 'rare', 120, 0),
  ('degrade-aube', 'rare', 120, 0),
  ('aurore-menthe', 'epique', 300, 10),
  ('aurore-glace', 'epique', 300, 10),
  ('aurore-feu', 'epique', 300, 10),
  ('aurore-rose', 'epique', 300, 10),
  ('galaxie-verte', 'epique', 300, 10),
  ('galaxie', 'epique', 300, 10),
  ('galaxie-rouge', 'epique', 300, 10),
  ('galaxie-bleue', 'epique', 300, 10),
  ('glace', 'legendaire', 600, 24),
  ('lingot', 'legendaire', 600, 24),
  ('arc', 'legendaire', 600, 24),
  ('rubis-royal', 'legendaire', 600, 24),
  ('supernova', 'mythique', 5000, 48),
  ('supernova-azur', 'mythique', 5000, 48),
  ('supernova-solaire', 'mythique', 5000, 48),
  ('printemps', 'rare', 120, 0),
  ('ete-nuit', 'rare', 120, 0),
  ('automne', 'rare', 120, 0),
  ('hiver', 'rare', 120, 0)
on conflict (id) do update set rarity = excluded.rarity, price = excluded.price, min_courses = excluded.min_courses;

alter table public.profiles add column if not exists banner_id text not null default 'classique' references public.banners(id);

create table if not exists public.owned_banners (
  player_id uuid not null references public.profiles(id) on delete cascade,
  banner_id text not null references public.banners(id),
  price int not null,
  bought_at timestamptz not null default now(),
  primary key (player_id, banner_id)
);

-- Une ligne par jour de visite (heure de Paris)
create table if not exists public.daily_visits (
  player_id uuid not null references public.profiles(id) on delete cascade,
  day date not null,
  streak int not null,
  coins int not null,
  primary key (player_id, day)
);

-- Lien vidéo vérifié par le staff : +10 pièces
alter table public.times add column if not exists video_ok boolean not null default false;

------------------------------------------------------------
-- Calcul du porte-monnaie (rien n'est stocké en double : tout est recalculé)
------------------------------------------------------------
create or replace function public.coin_balance(p_player uuid) returns int
language sql stable security definer set search_path = public as $$
  select (
    coalesce((select 15 * count(*) + 10 * count(*) filter (where video_ok and video_url is not null)
              from public.times where player_id = p_player and status = 'approved'), 0)
    + coalesce((select sum(public.medal_coins(b.course_id, b.time_ms))
              from public.best_times b where b.player_id = p_player), 0)
    + coalesce((select sum(coins) from public.daily_visits where player_id = p_player), 0)
    - coalesce((select sum(price) from public.owned_banners where player_id = p_player), 0)
  )::int
$$;

create or replace function public.paris_today() returns date
language sql stable set search_path = public as $$ select (now() at time zone 'Europe/Paris')::date $$;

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
    'pending_videos', (select 10 * count(*) from public.times where player_id = uid and video_url is not null and not video_ok and status <> 'rejected')
  );
end $$;

create or replace function public.claim_daily() returns json
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  today date := public.paris_today();
  prev int;
  s int;
  c int;
begin
  if uid is null then raise exception 'not_logged_in'; end if;
  if not exists (select 1 from public.profiles where id = uid) then raise exception 'no_profile'; end if;
  select streak into s from public.daily_visits where player_id = uid and day = today;
  if found then return json_build_object('coins', 0, 'streak', s); end if;
  select streak into prev from public.daily_visits where player_id = uid and day = today - 1;
  s := coalesce(prev, 0) + 1;
  c := 10 + case when s % 7 = 0 then 50 else 0 end;
  insert into public.daily_visits (player_id, day, streak, coins) values (uid, today, s, c) on conflict do nothing;
  if not found then return json_build_object('coins', 0, 'streak', s); end if;
  return json_build_object('coins', c, 'streak', s);
end $$;

-- La boutique du moment est tirée sur le site ; ici on vérifie le prix, les pièces et les conditions.
create or replace function public.buy_banner(p_banner text) returns void
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  b public.banners;
  played int;
begin
  if uid is null then raise exception 'not_logged_in'; end if;
  perform 1 from public.profiles where id = uid and not is_banned for update; -- un achat à la fois par joueur
  if not found then raise exception 'no_profile'; end if;
  select * into b from public.banners where id = p_banner;
  if not found then raise exception 'unknown_banner'; end if;
  if p_banner = 'classique' or exists (select 1 from public.owned_banners where player_id = uid and banner_id = p_banner) then
    raise exception 'already_owned';
  end if;
  select count(*) into played from public.best_times where player_id = uid;
  if played < b.min_courses then raise exception 'needs_courses'; end if;
  if public.coin_balance(uid) < b.price then raise exception 'not_enough_coins'; end if;
  insert into public.owned_banners (player_id, banner_id, price) values (uid, p_banner, b.price);
end $$;

create or replace function public.equip_banner(p_banner text) returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not_logged_in'; end if;
  if p_banner <> 'classique' and not exists (select 1 from public.owned_banners where player_id = uid and banner_id = p_banner) then
    raise exception 'not_owned';
  end if;
  update public.profiles set banner_id = p_banner where id = uid;
end $$;

------------------------------------------------------------
-- Droits
------------------------------------------------------------
alter table public.banners enable row level security;
alter table public.owned_banners enable row level security;
alter table public.daily_visits enable row level security;
create policy "lecture publique" on public.banners for select using (true);
create policy "lecture publique" on public.owned_banners for select using (true);
create policy "mes visites" on public.daily_visits for select using (player_id = auth.uid());
revoke insert, update, delete on public.banners, public.owned_banners, public.daily_visits from anon, authenticated;
grant select on public.banners, public.owned_banners to anon, authenticated;
grant select on public.daily_visits to authenticated;
grant select (banner_id) on public.profiles to anon, authenticated;

revoke execute on function public.coin_balance(uuid), public.my_wallet(), public.claim_daily(), public.buy_banner(text), public.equip_banner(text)
  from public, anon;
revoke execute on function public.coin_balance(uuid) from authenticated;
grant execute on function public.my_wallet(), public.claim_daily(), public.buy_banner(text), public.equip_banner(text) to authenticated;
grant execute on function public.medal_coins(text, int), public.paris_today() to anon, authenticated;

------------------------------------------------------------
-- Liens vidéo : publiés seulement après vérification par le staff (+10 pièces)
------------------------------------------------------------
create or replace view public.course_leaderboard with (security_invoker = true) as
SELECT b.id AS time_id,
    b.course_id,
    b.player_id,
    b.time_ms,
    case when exists (select 1 from public.times x where x.id = b.id and x.video_ok) then b.video_url end AS video_url,
    b.proof_path,
    b.created_at,
    rank() OVER (PARTITION BY b.course_id ORDER BY b.time_ms)::integer AS rank,
    points_for_rank(rank() OVER (PARTITION BY b.course_id ORDER BY b.time_ms)::integer) AS points,
    p.pseudo,
    p.country,
    p.peak_xp
   FROM best_times b
     JOIN profiles p ON p.id = b.player_id;

create or replace function public.list_videos()
returns table(id bigint, course_id text, time_ms integer, player_id uuid, pseudo text, country character, video_url text, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return query
    select t.id, t.course_id, t.time_ms, t.player_id, p.pseudo, p.country, t.video_url, t.created_at
    from public.times t join public.profiles p on p.id = t.player_id
    where t.video_url is not null and not t.video_ok and t.status <> 'rejected'
    order by t.created_at;
end $$;

create or replace function public.review_video(p_id bigint, p_ok boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if p_ok then
    update public.times set video_ok = true where id = p_id;
  else
    update public.times set video_url = null, video_ok = false where id = p_id;
  end if;
end $$;

revoke execute on function public.list_videos(), public.review_video(bigint, boolean) from public, anon;
grant execute on function public.list_videos(), public.review_video(bigint, boolean) to authenticated;

------------------------------------------------------------
-- Avatar = photo Discord du joueur (choix de Nicolas, 2026-12-04). Les comptes e-mail gardent leur initiale.
------------------------------------------------------------
alter table public.profiles add column if not exists avatar_url text
  check (avatar_url is null or avatar_url ~ '^https://cdn\.discordapp\.com/');
grant select (avatar_url) on public.profiles to anon, authenticated;

create or replace function public.sync_avatar() returns text
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  url text;
begin
  if uid is null then return null; end if;
  select coalesce(raw_user_meta_data->>'avatar_url', raw_user_meta_data->>'picture') into url from auth.users where id = uid;
  if url is null or url !~ '^https://cdn\.discordapp\.com/' then url := null; end if;
  update public.profiles set avatar_url = url where id = uid and avatar_url is distinct from url;
  return url;
end $$;

revoke execute on function public.sync_avatar() from public, anon;
grant execute on function public.sync_avatar() to authenticated;
