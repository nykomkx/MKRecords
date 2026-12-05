-- Coffre de fidélité (Nicolas, 2026-12-05).
-- La VISITE compte toute seule dès qu'on ouvre le site connecté (record_visit) : série, total de jours, exploits et titres de visite.
-- Les PIÈCES du jour se récupèrent seulement en touchant le coffre (claim_daily), le jour même ; rien ne se cumule.
-- Pièces du coffre : 10, + 50 le 7e jour de suite (14e, 21e…), + bonus de palier au 30e / 100e / 200e / 365e jour de visite.

-- Les lignes déjà là étaient des pièces récupérées.
alter table public.daily_visits add column if not exists claimed boolean not null default true;
alter table public.daily_visits alter column claimed set default false;

create or replace function public.record_visit() returns json
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  today date := public.paris_today();
  prev int;
begin
  if uid is null or not exists (select 1 from public.profiles where id = uid) then return null; end if;
  if not exists (select 1 from public.daily_visits where player_id = uid and day = today) then
    select streak into prev from public.daily_visits where player_id = uid and day = today - 1;
    insert into public.daily_visits (player_id, day, streak, coins, claimed)
      values (uid, today, coalesce(prev, 0) + 1, 0, false) on conflict do nothing;
  end if;
  return public.my_loyalty();
end $$;

create or replace function public.my_loyalty() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'claimed_today', coalesce((select claimed from public.daily_visits where player_id = auth.uid() and day = public.paris_today()), false),
    'visited_today', exists (select 1 from public.daily_visits where player_id = auth.uid() and day = public.paris_today()),
    'streak', coalesce((select streak from public.daily_visits where player_id = auth.uid() and day >= public.paris_today() - 1
                        order by day desc limit 1), 0),
    'total_days', (select count(*) from public.daily_visits where player_id = auth.uid())
  )
$$;

create or replace function public.claim_daily() returns json
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  today date := public.paris_today();
  s int;
  total int;
  c int;
begin
  if uid is null then raise exception 'not_logged_in'; end if;
  if not exists (select 1 from public.profiles where id = uid) then raise exception 'no_profile'; end if;
  perform public.record_visit();
  select streak into s from public.daily_visits where player_id = uid and day = today;
  select count(*) into total from public.daily_visits where player_id = uid;
  c := 10 + case when s % 7 = 0 then 50 else 0 end
          + case total when 30 then 100 when 100 then 250 when 200 then 500 when 365 then 1000 else 0 end;
  update public.daily_visits set coins = c, claimed = true where player_id = uid and day = today and not claimed;
  if not found then return json_build_object('coins', 0, 'streak', s); end if;
  return json_build_object('coins', c, 'streak', s);
end $$;

revoke execute on function public.record_visit(), public.my_loyalty(), public.claim_daily() from public, anon;
grant execute on function public.record_visit(), public.my_loyalty(), public.claim_daily() to authenticated;
