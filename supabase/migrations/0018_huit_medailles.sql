-- 8 médailles (Nicolas, 2026-12-06) : Cuivre, Bronze, Argent, Or, Émeraude, Saphir, Rubis, Diamant.
-- Même règles que src/lib/medals.ts. Écart maximal avec le temps de référence (record de France) :
-- Diamant = RECORD DU MONDE + 0,5 % (≈ top 10 mondial, records relevés sur mkwrs.com le 2026-12-06), Rubis + 1,25 % (l'ancien Diamant), Saphir + 2,5 %, Émeraude + 3,75 %,
-- Or + 5 %, Argent + 7,5 %, Bronze + 10 %, Cuivre = n'importe quel temps.
-- Jetons (cumulés vers le bas) : Cuivre 5, Bronze 10, Argent 20, Or 30, Émeraude 50, Saphir 75, Rubis 100, Diamant 150.
-- Points du classement des médailles : Cuivre 1, Bronze 2, Argent 3, Or 4, Émeraude 5, Saphir 6, Rubis 8, Diamant 10.
-- Un record de France (Champion, Divin, Intouchable) demande toujours + 1,25 % (Rubis ou mieux) : rien ne change.
alter table public.courses add column if not exists wr_ms integer;
update public.courses c set wr_ms = v.ms from (values
  ('mario-bros-circuit', 107342),
  ('crown-city', 123313),
  ('whistlestop-summit', 103390),
  ('dk-spaceport', 88227),
  ('desert-hills', 90249),
  ('shy-guy-bazaar', 110218),
  ('wario-stadium', 119598),
  ('airship-fortress', 113991),
  ('dk-pass', 117726),
  ('starview-peak', 129187),
  ('sky-high-sundae', 112514),
  ('wario-shipyard', 135904),
  ('koopa-troopa-beach', 85947),
  ('faraway-oasis', 114682),
  ('peach-stadium', 133613),
  ('peach-beach', 99804),
  ('salty-salty-speedway', 114094),
  ('dino-dino-jungle', 104105),
  ('great-block-ruins', 121530),
  ('cheep-cheep-falls', 113881),
  ('dandelion-depths', 136997),
  ('boo-cinema', 123713),
  ('dry-bones-burnout', 125288),
  ('moo-moo-meadows', 113159),
  ('choco-mountain', 120412),
  ('toads-factory', 111172),
  ('bowsers-castle', 128499),
  ('acorn-heights', 116808),
  ('mario-circuit', 62770),
  ('rainbow-road', 232710),
  ('snes-choco-island-1', 89122),
  ('snes-choco-island-2', 122453),
  ('snes-koopa-beach-1', 73891),
  ('snes-vanilla-lake-1', 81828),
  ('snes-mario-circuit-1', 75289),
  ('snes-mario-circuit-2', 100195),
  ('snes-mario-circuit-3', 110687),
  ('snes-ghost-valley-1', 99238),
  ('snes-ghost-valley-2', 95357),
  ('snes-ghost-valley-3', 133521),
  ('mario-bros-circuit-2', 160245),
  ('desert-hills-2', 89555),
  ('shy-guy-bazaar-2', 109318),
  ('wario-stadium-2', 124235),
  ('airship-fortress-2', 103697),
  ('dk-pass-2', 116960),
  ('koopa-troopa-beach-2', 86187),
  ('salty-salty-speedway-2', 135053)
) as v(id, ms) where c.id = v.id;

create or replace function public.medal_coins(p_course text, p_time_ms integer)
 returns integer
 language sql
 stable
 set search_path to 'public'
as $function$
  select case when c.ref_ms is null then 0 else
    5 +
    (case when p_time_ms <= c.ref_ms * 1.10 then 10 else 0 end) +
    (case when p_time_ms <= c.ref_ms * 1.075 then 20 else 0 end) +
    (case when p_time_ms <= c.ref_ms * 1.05 then 30 else 0 end) +
    (case when p_time_ms <= c.ref_ms * 1.0375 then 50 else 0 end) +
    (case when p_time_ms <= c.ref_ms * 1.025 then 75 else 0 end) +
    (case when p_time_ms <= c.ref_ms * 1.0125 then 100 else 0 end) +
    (case when p_time_ms <= coalesce(c.wr_ms, c.ref_ms) * 1.005 then 150 else 0 end)
  end from public.courses c where c.id = p_course
$function$;

create or replace function public.current_title_holders()
 returns table(title text, player_id uuid)
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  with lb as (
    select l.course_id, l.player_id, l.time_ms, l.rank, l.created_at, c.ref_ms, coalesce(c.wr_ms, c.ref_ms) * 1.005 as dia_ms
    from public.course_leaderboard l join public.courses c on c.id = l.course_id
  ), per as (
    select player_id,
      count(*) as played,
      sum(time_ms) as total,
      count(*) filter (where rank = 1) as f1,
      count(*) filter (where rank = 1 and time_ms <= ref_ms * 1.0125) as f,
      count(*) filter (where rank = 2) as s,
      count(*) filter (where rank = 3) as t,
      bool_or(rank = 1 and time_ms <= ref_ms * 1.0125 and created_at < now() - interval '100 days') as old,
      sum(case when ref_ms is null then 0
               when time_ms <= dia_ms then 10
               when time_ms <= ref_ms * 1.0125 then 8
               when time_ms <= ref_ms * 1.025 then 6
               when time_ms <= ref_ms * 1.0375 then 5
               when time_ms <= ref_ms * 1.05 then 4
               when time_ms <= ref_ms * 1.075 then 3
               when time_ms <= ref_ms * 1.10 then 2
               else 1 end) as score,
      count(*) filter (where time_ms <= dia_ms) as m7,
      count(*) filter (where time_ms > dia_ms and time_ms <= ref_ms * 1.0125) as m6,
      count(*) filter (where time_ms > ref_ms * 1.0125 and time_ms <= ref_ms * 1.025) as m5,
      count(*) filter (where time_ms > ref_ms * 1.025 and time_ms <= ref_ms * 1.0375) as m4,
      count(*) filter (where time_ms > ref_ms * 1.0375 and time_ms <= ref_ms * 1.05) as m3,
      count(*) filter (where time_ms > ref_ms * 1.05 and time_ms <= ref_ms * 1.075) as m2,
      count(*) filter (where time_ms > ref_ms * 1.075 and time_ms <= ref_ms * 1.10) as m1
    from lb group by player_id
  ), tt as (
    select player_id, rank() over (order by total) as r from per where played >= (select count(*) from public.courses)
  ), rr as (
    select player_id, rank() over (order by f1 desc, s desc, t desc) as r from per where f1 + s + t > 0
  ), mm as (
    select player_id, rank() over (order by score desc, m7 desc, m6 desc, m5 desc, m4 desc, m3 desc, m2 desc, m1 desc) as r
    from per where score > 0
  )
  select 't:G.O.A.T', player_id from tt where r = 1
    and player_id in (select player_id from rr where r = 1) and player_id in (select player_id from mm where r = 1)
  union all select 't:Empereur', player_id from tt where r = 1
  union all select 't:Némésis', player_id from tt where r = 2
  union all select 't:Seigneur', player_id from rr where r = 1
  union all select 't:Monarque', player_id from mm where r = 1
  union all select 't:Champion', player_id from per where f >= 1
  union all select 't:Divin', player_id from per where f >= 5
  union all select 't:Intouchable', player_id from per where old
$function$;
