-- MK Records : base de données v1
-- À coller une seule fois dans Supabase > SQL Editor > New query > Run.
-- Les règles (points, badges) sont les mêmes que dans src/lib/rules.ts et src/lib/engine.ts.

------------------------------------------------------------
-- Circuits
------------------------------------------------------------
create table public.courses (
  id text primary key,
  name text not null,
  sort int not null
);

insert into public.courses (id, name, sort) values
  ('mario-bros-circuit', 'Mario Bros. Circuit', 1),
  ('crown-city', 'Crown City', 2),
  ('whistlestop-summit', 'Whistlestop Summit', 3),
  ('dk-spaceport', 'DK Spaceport', 4),
  ('desert-hills', 'Desert Hills', 5),
  ('shy-guy-bazaar', 'Shy Guy Bazaar', 6),
  ('wario-stadium', 'Wario Stadium', 7),
  ('airship-fortress', 'Airship Fortress', 8),
  ('dk-pass', 'DK Pass', 9),
  ('starview-peak', 'Starview Peak', 10),
  ('sky-high-sundae', 'Sky-High Sundae', 11),
  ('wario-shipyard', 'Wario Shipyard', 12),
  ('koopa-troopa-beach', 'Koopa Troopa Beach', 13),
  ('faraway-oasis', 'Faraway Oasis', 14),
  ('peach-stadium', 'Peach Stadium', 15),
  ('peach-beach', 'Peach Beach', 16),
  ('salty-salty-speedway', 'Salty Salty Speedway', 17),
  ('dino-dino-jungle', 'Dino Dino Jungle', 18),
  ('great-block-ruins', 'Great ? Block Ruins', 19),
  ('cheep-cheep-falls', 'Cheep Cheep Falls', 20),
  ('dandelion-depths', 'Dandelion Depths', 21),
  ('boo-cinema', 'Boo Cinema', 22),
  ('dry-bones-burnout', 'Dry Bones Burnout', 23),
  ('moo-moo-meadows', 'Moo Moo Meadows', 24),
  ('choco-mountain', 'Choco Mountain', 25),
  ('toads-factory', 'Toad''s Factory', 26),
  ('bowsers-castle', 'Bowser''s Castle', 27),
  ('acorn-heights', 'Acorn Heights', 28),
  ('mario-circuit', 'Mario Circuit', 29),
  ('rainbow-road', 'Rainbow Road', 30),
  ('snes-mario-circuit-1', 'SNES Mario Circuit 1', 31),
  ('snes-mario-circuit-2', 'SNES Mario Circuit 2', 32),
  ('snes-mario-circuit-3', 'SNES Mario Circuit 3', 33),
  ('snes-ghost-valley-1', 'SNES Ghost Valley 1', 34),
  ('snes-ghost-valley-2', 'SNES Ghost Valley 2', 35),
  ('snes-ghost-valley-3', 'SNES Ghost Valley 3', 36),
  ('snes-choco-island-1', 'SNES Choco Island 1', 37),
  ('snes-choco-island-2', 'SNES Choco Island 2', 38),
  ('snes-vanilla-lake-1', 'SNES Vanilla Lake 1', 39),
  ('snes-koopa-beach-1', 'SNES Koopa Beach 1', 40),
  ('mario-bros-circuit-2', 'Mario Bros. Circuit 2', 41),
  ('desert-hills-2', 'Desert Hills 2', 42),
  ('shy-guy-bazaar-2', 'Shy Guy Bazaar 2', 43),
  ('wario-stadium-2', 'Wario Stadium 2', 44),
  ('airship-fortress-2', 'Airship Fortress 2', 45),
  ('dk-pass-2', 'DK Pass 2', 46),
  ('koopa-troopa-beach-2', 'Koopa Troopa Beach 2', 47),
  ('salty-salty-speedway-2', 'Salty Salty Speedway 2', 48);

-- Coupes (pour le badge « Roi de la coupe »). Un circuit peut être dans deux coupes.
create table public.cup_courses (
  cup text not null,
  course_id text not null references public.courses(id),
  primary key (cup, course_id)
);

insert into public.cup_courses (cup, course_id) values
  ('champignon', 'mario-bros-circuit'), ('champignon', 'crown-city'), ('champignon', 'whistlestop-summit'), ('champignon', 'dk-spaceport'),
  ('fleur', 'desert-hills'), ('fleur', 'shy-guy-bazaar'), ('fleur', 'wario-stadium'), ('fleur', 'airship-fortress'),
  ('etoile', 'dk-pass'), ('etoile', 'starview-peak'), ('etoile', 'sky-high-sundae'), ('etoile', 'wario-shipyard'),
  ('carapace', 'koopa-troopa-beach'), ('carapace', 'faraway-oasis'), ('carapace', 'crown-city'), ('carapace', 'peach-stadium'),
  ('banane', 'peach-beach'), ('banane', 'salty-salty-speedway'), ('banane', 'dino-dino-jungle'), ('banane', 'great-block-ruins'),
  ('feuille', 'cheep-cheep-falls'), ('feuille', 'dandelion-depths'), ('feuille', 'boo-cinema'), ('feuille', 'dry-bones-burnout'),
  ('eclair', 'moo-moo-meadows'), ('eclair', 'choco-mountain'), ('eclair', 'toads-factory'), ('eclair', 'bowsers-castle'),
  ('speciale', 'acorn-heights'), ('speciale', 'mario-circuit'), ('speciale', 'peach-stadium'), ('speciale', 'rainbow-road');

------------------------------------------------------------
-- Joueurs
------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  pseudo text not null check (char_length(pseudo) between 2 and 20 and pseudo ~ '^[[:alnum:]_ .-]+$'),
  country char(2) not null check (country ~ '^[A-Z]{2}$'),
  friend_code text not null unique check (friend_code ~ '^SW-[0-9]{4}-[0-9]{4}-[0-9]{4}$'),
  youtube_url text check (youtube_url is null or youtube_url ~ '^https://(www\.)?(youtube\.com|youtu\.be)/'),
  twitch_url text check (twitch_url is null or twitch_url ~ '^https://(www\.)?twitch\.tv/'),
  mkc_url text check (mkc_url is null or mkc_url ~ '^https://(www\.)?(mkcentral\.com|mariokartcentral\.com)/'),
  is_admin boolean not null default false,
  is_banned boolean not null default false,
  score int not null default 0,       -- score actuel (classement général)
  level_xp int not null default 0,    -- score actuel + bonus vidéo
  peak_xp int not null default 0,     -- meilleur level_xp jamais atteint (= niveau)
  created_at timestamptz not null default now()
);
create unique index profiles_pseudo_lower on public.profiles (lower(pseudo));

------------------------------------------------------------
-- Temps
------------------------------------------------------------
create table public.times (
  id bigint generated always as identity primary key,
  player_id uuid not null references public.profiles(id) on delete cascade,
  course_id text not null references public.courses(id),
  time_ms int not null check (time_ms between 30000 and 600000),
  proof_path text,
  video_url text check (video_url is null or video_url ~ '^https://'),
  status text not null default 'pending' check (status in ('approved', 'pending', 'rejected')),
  review_note text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create index times_course_status on public.times (course_id, status, time_ms);
create index times_player on public.times (player_id);

create table public.player_badges (
  player_id uuid not null references public.profiles(id) on delete cascade,
  badge_id text not null,
  earned_at timestamptz not null default now(),
  primary key (player_id, badge_id)
);

------------------------------------------------------------
-- Points et classements
------------------------------------------------------------
create function public.points_for_rank(r int) returns int
language sql immutable set search_path = public as $$
  select case
    when r = 1 then 2000 when r = 2 then 800 when r = 3 then 650
    when r <= 5 then 500 when r <= 10 then 350 when r <= 25 then 150
    when r <= 50 then 75 else 25 end
$$;

-- Meilleur temps validé de chaque joueur sur chaque circuit
create view public.best_times with (security_invoker = true) as
select distinct on (t.player_id, t.course_id) t.*
from public.times t
join public.profiles p on p.id = t.player_id
where t.status = 'approved' and not p.is_banned
order by t.player_id, t.course_id, t.time_ms, t.created_at;

-- Classement par circuit
create view public.course_leaderboard with (security_invoker = true) as
select
  b.id as time_id, b.course_id, b.player_id, b.time_ms, b.video_url, b.proof_path, b.created_at,
  rank() over (partition by b.course_id order by b.time_ms) :: int as rank,
  public.points_for_rank((rank() over (partition by b.course_id order by b.time_ms)) :: int) as points,
  p.pseudo, p.country, p.peak_xp
from public.best_times b
join public.profiles p on p.id = b.player_id;

-- Résumé par joueur pour le classement général
create view public.player_summary with (security_invoker = true) as
select
  p.id, p.pseudo, p.country, p.score, p.peak_xp, p.created_at, p.youtube_url, p.twitch_url, p.mkc_url,
  (rank() over (order by p.score desc)) :: int as position,
  count(l.time_id) :: int as courses_played,
  count(l.time_id) filter (where l.rank = 1) :: int as records,
  count(l.time_id) filter (where l.rank <= 10) :: int as top10s
from public.profiles p
left join public.course_leaderboard l on l.player_id = p.id
where not p.is_banned and p.score > 0
group by p.id;

-- Recalcule tous les scores et distribue les badges. Appelé après chaque changement de temps.
create function public.recompute_all() returns void
language plpgsql security definer set search_path = public as $$
begin
  with s as (
    select player_id,
      sum(points)::int as score,
      sum(points + case when video_url is not null then round(points * 0.2) else 0 end)::int as lxp
    from public.course_leaderboard group by player_id
  ), all_p as (
    select p.id, coalesce(s.score, 0) as score, coalesce(s.lxp, 0) as lxp
    from public.profiles p left join s on s.player_id = p.id
  )
  update public.profiles p
  set score = a.score, level_xp = a.lxp, peak_xp = greatest(p.peak_xp, a.lxp)
  from all_p a
  where a.id = p.id and (p.score <> a.score or p.level_xp <> a.lxp or p.peak_xp < a.lxp);

  insert into public.player_badges (player_id, badge_id)
  select player_id, b from (
    select l.player_id,
      unnest(array_remove(array[
        case when count(*) >= 1 then 'premier_tour' end,
        case when count(*) >= 10 then 'touriste' end,
        case when count(*) >= (select count(*) from public.courses) then 'grand_tour' end,
        case when min(l.rank) <= 50 then 'top50' end,
        case when min(l.rank) <= 10 then 'top10' end,
        case when min(l.rank) <= 3 then 'podium' end,
        case when min(l.rank) = 1 then 'record' end,
        case when count(*) filter (where l.rank <= 10) >= 10 then 'collectionneur' end
      ], null)) as b
    from public.course_leaderboard l group by l.player_id
  ) x
  on conflict do nothing;

  insert into public.player_badges (player_id, badge_id)
  select distinct l.player_id, 'roi_coupe'
  from public.course_leaderboard l
  join public.cup_courses cc on cc.course_id = l.course_id
  where l.rank <= 10
  group by l.player_id, cc.cup
  having count(*) = (select count(*) from public.cup_courses c2 where c2.cup = cc.cup)
  on conflict do nothing;

  insert into public.player_badges (player_id, badge_id)
  select player_id, 'cameraman' from public.times
  where status = 'approved' and video_url is not null
  group by player_id having count(*) >= 5
  on conflict do nothing;
end $$;

-- Badge Pionnier : les 100 premiers inscrits
create function public.on_profile_created() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.profiles) <= 100 then
    insert into public.player_badges (player_id, badge_id) values (new.id, 'pionnier') on conflict do nothing;
  end if;
  return new;
end $$;
create trigger profile_created after insert on public.profiles
for each row execute function public.on_profile_created();

------------------------------------------------------------
-- Actions des joueurs
------------------------------------------------------------
create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false)
$$;

create function public.my_profile() returns json
language sql stable security definer set search_path = public as $$
  select row_to_json(p) from public.profiles p where p.id = auth.uid()
$$;

create function public.save_profile(
  p_pseudo text, p_country text, p_friend_code text,
  p_youtube text, p_twitch text, p_mkc text
) returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not_logged_in'; end if;
  if exists (select 1 from public.profiles where lower(pseudo) = lower(trim(p_pseudo)) and id <> uid) then
    raise exception 'pseudo_taken';
  end if;
  if exists (select 1 from public.profiles where friend_code = p_friend_code and id <> uid) then
    raise exception 'friend_code_taken';
  end if;
  insert into public.profiles (id, pseudo, country, friend_code, youtube_url, twitch_url, mkc_url)
  values (uid, trim(p_pseudo), upper(p_country), p_friend_code, nullif(p_youtube, ''), nullif(p_twitch, ''), nullif(p_mkc, ''))
  on conflict (id) do update set
    pseudo = excluded.pseudo, country = excluded.country,
    youtube_url = excluded.youtube_url, twitch_url = excluded.twitch_url, mkc_url = excluded.mkc_url;
    -- le code ami ne se change pas soi-même (contre les doubles comptes) : demander à un admin
end $$;

-- Place qu'aurait un temps sur un circuit (sans compter ses propres temps)
create function public.preview_rank(p_course text, p_time_ms int) returns int
language sql stable security definer set search_path = public as $$
  select (count(*) + 1)::int from public.course_leaderboard
  where course_id = p_course and time_ms < p_time_ms and player_id is distinct from auth.uid()
$$;

create function public.submit_time(p_course text, p_time_ms int, p_proof_path text, p_video_url text) returns json
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  v_rank int;
  v_status text;
  v_id bigint;
begin
  if uid is null then raise exception 'not_logged_in'; end if;
  if not exists (select 1 from public.profiles where id = uid) then raise exception 'no_profile'; end if;
  if exists (select 1 from public.profiles where id = uid and is_banned) then raise exception 'banned'; end if;
  if not exists (select 1 from public.courses where id = p_course) then raise exception 'unknown_course'; end if;
  if (select count(*) from public.times where player_id = uid and created_at > now() - interval '1 day') >= 40 then
    raise exception 'too_many';
  end if;
  if p_proof_path is not null and p_proof_path not like uid::text || '/%' then raise exception 'bad_proof'; end if;
  if exists (select 1 from public.best_times where player_id = uid and course_id = p_course and time_ms <= p_time_ms) then
    raise exception 'not_a_pb';
  end if;

  v_rank := public.preview_rank(p_course, p_time_ms);
  if v_rank <= 10 then
    if p_proof_path is null then raise exception 'proof_required'; end if;
    v_status := 'pending';
  else
    v_status := 'approved';
  end if;

  insert into public.times (player_id, course_id, time_ms, proof_path, video_url, status)
  values (uid, p_course, p_time_ms, p_proof_path, nullif(p_video_url, ''), v_status)
  returning id into v_id;

  if v_status = 'approved' then perform public.recompute_all(); end if;
  return json_build_object('id', v_id, 'status', v_status, 'rank', v_rank);
end $$;

------------------------------------------------------------
-- Actions de modération (admins seulement)
------------------------------------------------------------
create function public.list_pending() returns table (
  id bigint, course_id text, time_ms int, player_id uuid, pseudo text, country char(2),
  proof_path text, video_url text, created_at timestamptz
)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return query
    select t.id, t.course_id, t.time_ms, t.player_id, p.pseudo, p.country, t.proof_path, t.video_url, t.created_at
    from public.times t join public.profiles p on p.id = t.player_id
    where t.status = 'pending' order by t.course_id, t.time_ms;
end $$;

create function public.review_time(p_id bigint, p_approve boolean, p_note text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  -- On valide toujours le temps le plus rapide d'abord : sinon un temps plus lent serait n°1 un instant
  -- et son auteur garderait un niveau qu'il n'a jamais vraiment mérité.
  if p_approve and exists (
    select 1 from public.times o join public.times t on t.id = p_id
    where o.status = 'pending' and o.course_id = t.course_id and o.time_ms < t.time_ms and o.id <> t.id
  ) then
    raise exception 'review_faster_first';
  end if;
  update public.times
  set status = case when p_approve then 'approved' else 'rejected' end, review_note = p_note, reviewed_at = now()
  where id = p_id;
  perform public.recompute_all();
end $$;

create function public.set_banned(p_player uuid, p_banned boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  update public.profiles set is_banned = p_banned where id = p_player;
  perform public.recompute_all();
end $$;

------------------------------------------------------------
-- Sécurité : qui peut lire quoi
------------------------------------------------------------
alter table public.courses enable row level security;
alter table public.cup_courses enable row level security;
alter table public.profiles enable row level security;
alter table public.times enable row level security;
alter table public.player_badges enable row level security;

create policy "lecture publique" on public.courses for select using (true);
create policy "lecture publique" on public.cup_courses for select using (true);
create policy "lecture publique" on public.profiles for select using (true);
create policy "lecture publique" on public.player_badges for select using (true);
create policy "temps validés ou les miens" on public.times for select
  using (status = 'approved' or player_id = auth.uid() or public.is_admin());

-- Le code ami reste privé : on ne donne accès qu'aux colonnes publiques.
revoke all on public.profiles from anon, authenticated;
grant select (id, pseudo, country, youtube_url, twitch_url, mkc_url, score, level_xp, peak_xp, is_banned, created_at)
  on public.profiles to anon, authenticated;
revoke insert, update, delete on public.times, public.player_badges, public.courses, public.cup_courses from anon, authenticated;

-- Les vues s'exécutent avec les droits de la personne qui lit (seuls les temps validés sont visibles).
grant select on public.best_times, public.course_leaderboard, public.player_summary to anon, authenticated;
revoke execute on function public.recompute_all() from public, anon, authenticated;

------------------------------------------------------------
-- Photos de preuve
------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('proofs', 'proofs', true, 600000, array['image/jpeg', 'image/webp', 'image/png']);

create policy "envoyer ses photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'proofs' and (storage.foldername(name))[1] = auth.uid()::text);

------------------------------------------------------------
-- Les actions qui écrivent demandent d'être connecté
------------------------------------------------------------
revoke execute on function public.on_profile_created() from public, anon, authenticated;
revoke execute on function public.my_profile(), public.save_profile(text, text, text, text, text, text),
  public.submit_time(text, int, text, text), public.list_pending(), public.review_time(bigint, boolean, text),
  public.set_banned(uuid, boolean) from public, anon;
grant execute on function public.my_profile(), public.save_profile(text, text, text, text, text, text),
  public.submit_time(text, int, text, text), public.list_pending(), public.review_time(bigint, boolean, text),
  public.set_banned(uuid, boolean) to authenticated;

-- Les nouveaux projets Supabase ne donnent plus ces droits de lecture d'office.
grant usage on schema public to anon, authenticated;
grant select on public.courses, public.cup_courses, public.times, public.player_badges to anon, authenticated;
grant execute on function public.points_for_rank(int), public.is_admin(), public.preview_rank(text, int) to anon, authenticated;
