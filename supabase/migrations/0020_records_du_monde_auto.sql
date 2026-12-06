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

-- Un record ne peut jamais être vidé.
create or replace function public.keep_wr_ms() returns trigger language plpgsql set search_path to 'public' as $$
begin
  if new.wr_ms is null or new.wr_ms <= 0 then new.wr_ms := old.wr_ms; end if;
  return new;
end $$;
drop trigger if exists keep_wr_ms on public.courses;
create trigger keep_wr_ms before update of wr_ms on public.courses for each row execute function public.keep_wr_ms();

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
