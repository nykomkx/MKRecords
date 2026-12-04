-- Modérateurs (Nicolas, 2026-12-04) : ils valident photos/vidéos, renomment et bannissent.
-- Un bannissement par un modérateur est PROVISOIRE : le joueur disparaît tout de suite,
-- mais Nicolas (admin) confirme (définitif) ou annule. Seul l'admin nomme les modérateurs.

alter table public.profiles add column if not exists is_moderator boolean not null default false;
alter table public.profiles add column if not exists ban_reason text;
alter table public.profiles add column if not exists banned_by uuid references public.profiles(id) on delete set null;
alter table public.profiles add column if not exists banned_at timestamptz;
alter table public.profiles add column if not exists ban_confirmed boolean not null default false;

create or replace function public.is_staff() returns boolean
 language sql stable security definer set search_path to 'public'
as $$
  select coalesce((select is_admin or is_moderator from public.profiles where id = auth.uid() and not is_banned), false)
$$;
grant execute on function public.is_staff() to authenticated;

-- Le travail de tous les jours passe à l'équipe (admin + modérateurs).
do $$
declare f record; def text;
begin
  for f in select p.oid from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname in ('list_pending', 'list_videos', 'review_time', 'review_video', 'force_rename')
  loop
    def := replace(pg_get_functiondef(f.oid), 'is_admin()', 'is_staff()');
    execute def;
  end loop;
end $$;

drop policy if exists "temps validés ou les miens" on public.times;
create policy "temps validés ou les miens" on public.times for select
  using (status = 'approved' or player_id = auth.uid() or public.is_staff());

-- Bannir : provisoire si c'est un modérateur, définitif si c'est l'admin.
create or replace function public.ban_player(p_player uuid, p_reason text)
 returns void language plpgsql security definer set search_path to 'public'
as $$
begin
  if not public.is_staff() then raise exception 'forbidden'; end if;
  if coalesce(trim(p_reason), '') = '' then raise exception 'ban_reason_required'; end if;
  if exists (select 1 from public.profiles where id = p_player and (is_admin or (is_moderator and not public.is_admin()))) then
    raise exception 'forbidden';
  end if;
  update public.profiles
     set is_banned = true, ban_reason = left(trim(p_reason), 300), banned_by = auth.uid(), banned_at = now(),
         ban_confirmed = public.is_admin(), is_moderator = false
   where id = p_player;
  perform public.recompute_all();
end $$;

-- Décision finale de l'admin : garder le bannissement (définitif) ou l'annuler.
create or replace function public.decide_ban(p_player uuid, p_keep boolean)
 returns void language plpgsql security definer set search_path to 'public'
as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if p_keep then
    update public.profiles set ban_confirmed = true where id = p_player and is_banned;
  else
    update public.profiles
       set is_banned = false, ban_confirmed = false, ban_reason = null, banned_by = null, banned_at = null
     where id = p_player;
  end if;
  perform public.recompute_all();
end $$;

create or replace function public.set_moderator(p_player uuid, p_on boolean)
 returns void language plpgsql security definer set search_path to 'public'
as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  update public.profiles set is_moderator = p_on where id = p_player and not is_banned;
end $$;

create or replace function public.list_bans()
 returns table (id uuid, pseudo text, reason text, by_pseudo text, banned_at timestamptz, confirmed boolean)
 language sql stable security definer set search_path to 'public'
as $$
  select p.id, p.pseudo, p.ban_reason, b.pseudo, p.banned_at, p.ban_confirmed
    from public.profiles p left join public.profiles b on b.id = p.banned_by
   where p.is_banned and public.is_staff()
   order by p.ban_confirmed, p.banned_at desc nulls last
$$;

create or replace function public.list_moderators()
 returns table (id uuid, pseudo text)
 language sql stable security definer set search_path to 'public'
as $$
  select id, pseudo from public.profiles where is_moderator and public.is_staff() order by pseudo
$$;

revoke all on function public.ban_player(uuid, text), public.decide_ban(uuid, boolean), public.set_moderator(uuid, boolean),
  public.list_bans(), public.list_moderators() from public, anon;
grant execute on function public.ban_player(uuid, text), public.decide_ban(uuid, boolean), public.set_moderator(uuid, boolean),
  public.list_bans(), public.list_moderators() to authenticated;
