-- Retours des testeurs (bouton « Un souci ? », Nicolas 2026-12-04).
create table if not exists public.feedback (
  id bigint generated always as identity primary key,
  player_id uuid references public.profiles(id) on delete set null,
  kind text not null check (kind in ('bug', 'idee', 'autre')),
  message text not null check (char_length(message) between 3 and 1000),
  page text not null default '' check (char_length(page) <= 200),
  done boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.feedback enable row level security;
revoke all on public.feedback from anon, authenticated;

-- Tout le monde peut envoyer (même sans compte, si l'inscription coince), 30 retours par jour au plus.
create or replace function public.send_feedback(p_kind text, p_message text, p_page text) returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if (select count(*) from public.feedback where created_at > now() - interval '1 day'
      and player_id is not distinct from uid) >= 30 then raise exception 'too_many'; end if;
  insert into public.feedback (player_id, kind, message, page)
  values (case when exists (select 1 from public.profiles where id = uid) then uid end, p_kind, left(trim(p_message), 1000), left(coalesce(p_page, ''), 200));
end $$;

create or replace function public.list_feedback()
returns table (id bigint, kind text, message text, page text, pseudo text, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return query select f.id, f.kind, f.message, f.page, p.pseudo, f.created_at
    from public.feedback f left join public.profiles p on p.id = f.player_id
    where not f.done order by f.created_at desc limit 200;
end $$;

create or replace function public.close_feedback(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  update public.feedback set done = true where id = p_id;
end $$;

revoke execute on function public.send_feedback(text, text, text), public.list_feedback(), public.close_feedback(bigint) from public;
grant execute on function public.send_feedback(text, text, text) to anon, authenticated;
revoke execute on function public.list_feedback(), public.close_feedback(bigint) from anon;
grant execute on function public.list_feedback(), public.close_feedback(bigint) to authenticated;
