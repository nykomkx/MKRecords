-- Médaille Bronze : record de France + 7,5 % (au lieu de 10 %), décision de Nicolas du 2026-12-04.
create or replace function public.medal_coins(p_course text, p_time_ms int) returns int
language sql stable set search_path = public as $$
  select case when c.ref_ms is null then 0 else
    (case when p_time_ms <= c.ref_ms * 1.075 then 10 else 0 end) +
    (case when p_time_ms <= c.ref_ms * 1.05 then 25 else 0 end) +
    (case when p_time_ms <= c.ref_ms * 1.025 then 50 else 0 end) +
    (case when p_time_ms <= c.ref_ms * 1.0125 then 100 else 0 end)
  end from public.courses c where c.id = p_course
$$;
