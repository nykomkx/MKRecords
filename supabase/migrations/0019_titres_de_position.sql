-- Titres de position (Nicolas, 2026-12-06) : tous les titres (sauf les 48 de circuit) dépendent d'une place,
-- au classement temps total ou sur n'importe quel circuit. Tous temporaires, avec souvenir « détenu du … au … ».
-- Nouveaux : Titan (top 3), Élite (top 10), Challenger (top 25), Espoir (top 50) d'un des trois classements (Némésis = 2e d'un des trois) ;
-- Dauphin (2e d'un circuit), Outsider (top 10 d'un circuit avec au moins Bronze), Prétendant (top 25 d'un circuit).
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
      count(*) filter (where rank <= 10 and time_ms <= ref_ms * 1.10) as top10,
      count(*) filter (where rank <= 25) as top25,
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
  ), best as (
    -- meilleure place sur les trois classements (Nicolas, 2026-12-06)
    select player_id, min(r) as r from (select * from tt union all select * from rr union all select * from mm) x group by player_id
  )
  select 't:G.O.A.T', player_id from tt where r = 1
    and player_id in (select player_id from rr where r = 1) and player_id in (select player_id from mm where r = 1)
  union all select 't:Empereur', player_id from tt where r = 1
  union all select 't:Némésis', player_id from best where r = 2
  union all select 't:Titan', player_id from best where r <= 3
  union all select 't:Élite', player_id from best where r <= 10
  union all select 't:Challenger', player_id from best where r <= 25
  union all select 't:Espoir', player_id from best where r <= 50
  union all select 't:Seigneur', player_id from rr where r = 1
  union all select 't:Monarque', player_id from mm where r = 1
  union all select 't:Champion', player_id from per where f >= 1
  union all select 't:Divin', player_id from per where f >= 5
  union all select 't:Intouchable', player_id from per where old
  union all select 't:Dauphin', player_id from per where s >= 1
  union all select 't:Outsider', player_id from per where top10 >= 1
  union all select 't:Prétendant', player_id from per where top25 >= 1
$function$;
