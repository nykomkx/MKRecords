-- Records du monde automatiques (Nicolas, 2026-12-06) : chaque nuit, la fonction update-world-records lit
-- mkwrs.com et met à jour courses.wr_ms. Si le site bug, les anciens records sont gardés (jamais vidés).
create table if not exists public.wr_sync_log (
  id bigint generated always as identity primary key,
  ran_at timestamptz not null default now(),
  ok boolean not null,
  message text not null,
  changes jsonb not null default '[]'
);
alter table public.wr_sync_log enable row level security;
revoke all on public.wr_sync_log from anon, authenticated;

-- Historique des records du monde : un temps est jugé avec le record du monde EN VIGUEUR LE JOUR OÙ IL A ÉTÉ POSTÉ
-- pour les JETONS et les EXPLOITS (acquis pour toujours, Nicolas 2026-12-06). Le RANG affiché, lui, suit le record
-- actuel : un Diamant peut redescendre en Rubis quand un record du monde tombe.
create table if not exists public.wr_history (
  course_id text not null references public.courses(id),
  wr_ms integer not null check (wr_ms > 0),
  valid_from timestamptz not null default now(),
  primary key (course_id, valid_from)
);
alter table public.wr_history enable row level security;
drop policy if exists "lecture publique" on public.wr_history;
create policy "lecture publique" on public.wr_history for select using (true);
grant select on public.wr_history to anon, authenticated;
revoke insert, update, delete on public.wr_history from anon, authenticated;
insert into public.wr_history (course_id, wr_ms, valid_from)
  select id, wr_ms, '-infinity' from public.courses where wr_ms is not null
  on conflict do nothing;

-- Un record ne peut jamais être vidé ; chaque changement est noté dans l'historique.
create or replace function public.keep_wr_ms() returns trigger language plpgsql set search_path to 'public' as $$
begin
  if new.wr_ms is null or new.wr_ms <= 0 then new.wr_ms := old.wr_ms; end if;
  if new.wr_ms is distinct from old.wr_ms then
    insert into public.wr_history (course_id, wr_ms, valid_from) values (new.id, new.wr_ms, now()) on conflict do nothing;
  end if;
  return new;
end $$;
drop trigger if exists keep_wr_ms on public.courses;
create trigger keep_wr_ms before update of wr_ms on public.courses for each row execute function public.keep_wr_ms();

-- Jetons d'un temps avec le record du monde en vigueur à la date donnée (même barème que medal_coins, 0018).
create or replace function public.medal_coins_at(p_course text, p_time_ms integer, p_at timestamptz)
 returns integer language sql stable set search_path to 'public' as $function$
  select case when c.ref_ms is null then 0 else
    5 +
    (case when p_time_ms <= c.ref_ms * 1.10 then 10 else 0 end) +
    (case when p_time_ms <= c.ref_ms * 1.075 then 20 else 0 end) +
    (case when p_time_ms <= c.ref_ms * 1.05 then 30 else 0 end) +
    (case when p_time_ms <= c.ref_ms * 1.0375 then 50 else 0 end) +
    (case when p_time_ms <= c.ref_ms * 1.025 then 75 else 0 end) +
    (case when p_time_ms <= c.ref_ms * 1.0125 then 100 else 0 end) +
    (case when p_time_ms <= coalesce(
       (select h.wr_ms from public.wr_history h where h.course_id = c.id and h.valid_from <= p_at order by h.valid_from desc limit 1),
       c.wr_ms, c.ref_ms) * 1.005 then 150 else 0 end)
  end from public.courses c where c.id = p_course
$function$;

-- Jetons des temps : comme 0005, mais les jetons de rang d'un circuit = le MEILLEUR rang jamais atteint
-- (chaque temps jugé au record du monde de son jour). Les jetons gagnés ne baissent donc jamais.
create or replace function public.time_moves(p_player uuid)
returns table (at timestamptz, coins int, day date, improve boolean)
language sql stable security definer set search_path = public as $$
  with t as (
    select id, course_id, time_ms, created_at, proof_path, video_url, video_ok,
           (created_at at time zone 'Europe/Paris')::date as day,
           min(time_ms) over (partition by course_id order by created_at, id
                              rows between unbounded preceding and 1 preceding) as prev_best
    from public.times
    where player_id = p_player and status = 'approved'
  ), k as (
    select *, prev_best is null as first, (prev_best is not null and time_ms < prev_best) as improve from t
  ), n as (
    select *, case when improve then row_number() over (partition by day, improve order by created_at, id) end as nth from k
  ), p as (
    select *, (first or (improve and nth <= 5)) as paid,
           case when first or improve then public.medal_coins_at(course_id, time_ms, created_at) else 0 end as mc
    from n
  ), q as (
    select *, max(mc) over (partition by course_id order by created_at, id rows unbounded preceding) as mc_max from p
  )
  select created_at,
    ((case when paid then 15 + case when video_url is not null and video_ok then 10
                                    when proof_path is not null then 5 else 0 end else 0 end)
     + mc_max - coalesce(lag(mc_max) over (partition by course_id order by created_at, id), 0))::int,
    day, improve
  from q
$$;
revoke execute on function public.time_moves(uuid) from public, anon, authenticated;

-- Tous les jours à 5 h 17 (heure de Paris en hiver ; 4 h 17 UTC).
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
select cron.unschedule('records-du-monde') where exists (select 1 from cron.job where jobname = 'records-du-monde');
select cron.schedule('records-du-monde', '17 4 * * *', $$
  select net.http_post(
    url := 'https://kcxtecpcqowjzhwqxpbr.supabase.co/functions/v1/update-world-records',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := '{}'::jsonb
  )
$$);
