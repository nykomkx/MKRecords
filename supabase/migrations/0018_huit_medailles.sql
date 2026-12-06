-- 8 médailles (Nicolas, 2026-12-06) : Cuivre, Bronze, Argent, Or, Émeraude, Saphir, Rubis, Diamant.
-- Même règles que src/lib/medals.ts. Écart maximal avec le temps de référence (record de France) :
-- Diamant __DIAMANT_TXT__, Rubis + 1,25 % (l'ancien Diamant), Saphir + 2,5 %, Émeraude + 3,75 %,
-- Or + 5 %, Argent + 7,5 %, Bronze + 10 %, Cuivre = n'importe quel temps.
-- Jetons (cumulés vers le bas) : Cuivre 5, Bronze 10, Argent 20, Or 30, Émeraude 50, Saphir 75, Rubis 100, Diamant 150.
-- Points du classement des médailles : Cuivre 1, Bronze 2, Argent 3, Or 4, Émeraude 5, Saphir 6, Rubis 8, Diamant 10.
-- Un record de France (Champion, Divin, Intouchable) demande toujours + 1,25 % (Rubis ou mieux) : rien ne change.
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
    (case when p_time_ms <= c.ref_ms * __DIAMANT__ then 150 else 0 end)
  end from public.courses c where c.id = p_course
$function$;

create or replace function public.current_title_holders()
 returns table(title text, player_id uuid)
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  with lb as (
    select l.course_id, l.player_id, l.time_ms, l.rank, l.created_at, c.ref_ms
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
               when time_ms <= ref_ms * __DIAMANT__ then 10
               when time_ms <= ref_ms * 1.0125 then 8
               when time_ms <= ref_ms * 1.025 then 6
               when time_ms <= ref_ms * 1.0375 then 5
               when time_ms <= ref_ms * 1.05 then 4
               when time_ms <= ref_ms * 1.075 then 3
               when time_ms <= ref_ms * 1.10 then 2
               else 1 end) as score,
      count(*) filter (where time_ms <= ref_ms * __DIAMANT__) as m7,
      count(*) filter (where time_ms > ref_ms * __DIAMANT__ and time_ms <= ref_ms * 1.0125) as m6,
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
