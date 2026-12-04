-- Le classement des records compte TOUS les n°1 (Nicolas, 2026-12-04) ; seuls Champion/Divin/Intouchable
-- (et les exploits) demandent un temps Diamant.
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
      count(*) filter (where rank = 1) as f1,
      count(*) filter (where rank = 1 and time_ms <= ref_ms * 1.0125) as f,
      count(*) filter (where rank = 2) as s,
      count(*) filter (where rank = 3) as t,
      bool_or(rank = 1 and time_ms <= ref_ms * 1.0125 and created_at < now() - interval '100 days') as old,
      sum(case when ref_ms is null then 0 when time_ms <= ref_ms * 1.0125 then 5 when time_ms <= ref_ms * 1.025 then 3
               when time_ms <= ref_ms * 1.05 then 2 when time_ms <= ref_ms * 1.075 then 1 else 0 end) as score,
      count(*) filter (where time_ms <= ref_ms * 1.0125) as d,
      count(*) filter (where time_ms > ref_ms * 1.0125 and time_ms <= ref_ms * 1.025) as o,
      count(*) filter (where time_ms > ref_ms * 1.025 and time_ms <= ref_ms * 1.05) as a
    from lb group by player_id
  ), tt as (
    select player_id, rank() over (order by total) as r from per where played >= (select count(*) from public.courses)
  ), rr as (
    select player_id, rank() over (order by f1 desc, s desc, t desc) as r from per where f1 + s + t > 0
  ), mm as (
    select player_id, rank() over (order by score desc, d desc, o desc, a desc) as r from per where score > 0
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
$$;

select public.refresh_title_holds();
