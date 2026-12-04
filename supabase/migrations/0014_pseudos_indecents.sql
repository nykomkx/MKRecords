-- Pseudos insultants (Nicolas, 2026-12-04) : filtre de gros mots + bouton « Renommer » en Modération.
-- Liste générée par scripts/build-pseudo-filter.mjs depuis src/lib/pseudoFilter.ts.
create or replace function public.pseudo_is_clean(p text) returns boolean
 language plpgsql immutable set search_path to 'public'
as $f$
declare n text; compact text; piece text;
begin
  n := translate(lower(p), 'àâäáãåçéèêëíìîïñóòôöõúùûüýÿœæ013457!@$8', 'aaaaaaceeeeiiiinooooouuuuyyoaoieastiasb');
  compact := regexp_replace(n, '[^a-z]', '', 'g');
  if compact ~ '(c+o+n+n+a+r+d+|c+o+n+a+r+d+|c+o+n+n+a+s+s+e+|s+a+l+o+p+e+|s+a+l+a+u+d+|e+n+c+u+l+e+|b+a+t+a+r+d+|p+u+t+a+i+n+|p+e+t+a+s+s+e+|p+o+u+f+f+i+a+s+s+e+|p+o+u+f+i+a+s+s+e+|m+e+r+d+e+|c+o+u+i+l+l+e+|n+i+q+u+e+r+|n+i+k+t+a+m+e+r+|t+a+m+e+r+e+|t+a+g+u+e+u+l+e+|f+d+p+|f+i+l+s+d+e+p+u+t+e+|e+n+f+o+i+r+e+|t+r+o+u+d+u+c+|b+o+u+g+n+o+u+l+e+|y+o+u+p+i+n+|n+e+g+r+e+|g+o+u+i+n+e+|t+a+r+l+o+u+z+e+|t+a+f+i+o+l+e+|p+e+d+o+p+h+i+l+e+|s+o+d+o+m+i+|b+r+a+n+l+e+t+t+e+|b+r+a+n+l+e+u+r+|f+e+l+l+a+t+i+o+n+|s+u+c+e+u+r+|s+u+c+e+u+s+e+|z+g+e+g+|t+e+u+b+|n+i+c+h+o+n+|c+l+i+t+o+|p+o+r+n+o+|p+a+r+t+o+u+z+e+|b+u+k+k+a+k+e+|e+j+a+c+u+l+|s+p+e+r+m+e+|f+u+c+k+|b+u+l+l+s+h+i+t+|b+i+t+c+h+|c+u+n+t+|p+u+s+s+y+|n+i+g+g+e+r+|n+i+g+g+a+|f+a+g+g+o+t+|w+h+o+r+e+|s+l+u+t+|a+s+s+h+o+l+e+|m+o+t+h+e+r+f+|b+l+o+w+j+o+b+|d+i+l+d+o+|p+o+r+n+|p+e+n+i+s+|v+a+g+i+n+a+|b+o+o+b+s+|c+u+m+s+h+o+t+|h+i+t+l+e+r+|s+i+e+g+h+e+i+l+|h+e+i+l+h+i+t+|k+u+k+l+u+x+k+l+a+n+)' then return false; end if;
  foreach piece in array array_append(regexp_split_to_array(n, '[^a-z]+'), compact) loop
    if piece ~ '^(c+o+n+|c+o+n+s+|p+u+t+e+|p+u+t+e+s+|p+d+|p+e+d+e+|t+a+p+e+t+t+e+|b+i+t+e+|c+u+l+|a+n+u+s+|c+h+a+t+t+e+|f+o+u+t+r+e+|v+i+o+l+|v+i+o+l+e+u+r+|p+e+d+o+|b+a+i+s+e+|b+a+i+s+e+r+|s+u+c+e+|s+e+x+e+|s+e+x+|n+t+m+|t+g+|n+a+z+i+|n+a+z+i+s+|a+d+o+l+f+|n+i+q+u+e+|s+h+i+t+|k+k+k+|n+e+g+r+o+|f+a+g+|d+i+c+k+|c+o+c+k+|r+a+p+e+|c+u+m+|t+i+t+s+)$' then return false; end if;
  end loop;
  return true;
end $f$;

-- Pseudo à changer de force (posé par la modération).
alter table public.profiles add column if not exists pseudo_must_change boolean not null default false;

create or replace function public.force_rename(p_player uuid)
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  update public.profiles
     set pseudo = 'Pilote-' || upper(substr(replace(id::text, '-', ''), 1, 6)),
         pseudo_must_change = true,
         pseudo_changed_at = null
   where id = p_player;
end $function$;
revoke all on function public.force_rename(uuid) from public, anon;
grant execute on function public.force_rename(uuid) to authenticated;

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
  must boolean := false;
  renamed boolean := false;
begin
  if uid is null then raise exception 'not_logged_in'; end if;
  if not public.pseudo_is_clean(p_pseudo) then raise exception 'pseudo_refused'; end if;
  if exists (select 1 from public.profiles where lower(pseudo) = lower(trim(p_pseudo)) and id <> uid) then
    raise exception 'pseudo_taken';
  end if;
  if exists (select 1 from public.profiles where friend_code = p_friend_code and id <> uid) then
    raise exception 'friend_code_taken';
  end if;
  select pseudo, pseudo_changed_at, pseudo_must_change into old_pseudo, old_change, must from public.profiles where id = uid;
  if old_pseudo is not null and lower(old_pseudo) <> lower(trim(p_pseudo)) then
    if not must and old_change is not null and old_change > now() - interval '3 months' then
      raise exception 'pseudo_too_soon';
    end if;
    renamed := true;
  end if;
  insert into public.profiles (id, pseudo, country, friend_code, youtube_url, twitch_url, mkc_url)
  values (uid, trim(p_pseudo), upper(p_country), p_friend_code, nullif(p_youtube, ''), nullif(p_twitch, ''), nullif(p_mkc, ''))
  on conflict (id) do update set
    pseudo = excluded.pseudo, country = excluded.country,
    youtube_url = excluded.youtube_url, twitch_url = excluded.twitch_url, mkc_url = excluded.mkc_url,
    pseudo_changed_at = case when renamed then now() else profiles.pseudo_changed_at end,
    pseudo_must_change = case when renamed then false else profiles.pseudo_must_change end;
end $function$;
