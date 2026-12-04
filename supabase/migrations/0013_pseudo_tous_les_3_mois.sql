-- Changement de pseudo limité à une fois tous les 3 mois (Nicolas, 2026-12-04).
-- Le pseudo choisi à l'inscription ne compte pas. Changer seulement les
-- majuscules (nyko -> Nyko) reste libre.
alter table public.profiles add column if not exists pseudo_changed_at timestamptz;

create or replace function public.save_profile(p_pseudo text, p_country text, p_friend_code text, p_youtube text, p_twitch text, p_mkc text)
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  uid uuid := auth.uid();
  old_pseudo text;
  old_change timestamptz;
  renamed boolean := false;
begin
  if uid is null then raise exception 'not_logged_in'; end if;
  if exists (select 1 from public.profiles where lower(pseudo) = lower(trim(p_pseudo)) and id <> uid) then
    raise exception 'pseudo_taken';
  end if;
  if exists (select 1 from public.profiles where friend_code = p_friend_code and id <> uid) then
    raise exception 'friend_code_taken';
  end if;
  select pseudo, pseudo_changed_at into old_pseudo, old_change from public.profiles where id = uid;
  if old_pseudo is not null and lower(old_pseudo) <> lower(trim(p_pseudo)) then
    if old_change is not null and old_change > now() - interval '3 months' then
      raise exception 'pseudo_too_soon';
    end if;
    renamed := true;
  end if;
  insert into public.profiles (id, pseudo, country, friend_code, youtube_url, twitch_url, mkc_url)
  values (uid, trim(p_pseudo), upper(p_country), p_friend_code, nullif(p_youtube, ''), nullif(p_twitch, ''), nullif(p_mkc, ''))
  on conflict (id) do update set
    pseudo = excluded.pseudo, country = excluded.country,
    youtube_url = excluded.youtube_url, twitch_url = excluded.twitch_url, mkc_url = excluded.mkc_url,
    pseudo_changed_at = case when renamed then now() else profiles.pseudo_changed_at end;
end $function$;
