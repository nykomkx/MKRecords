-- Phase de test (Nicolas, 2026-12-06) : la photo n'est plus obligatoire pour entrer dans le top 10.
-- Une photo peut toujours être envoyée (et rapporte toujours ses jetons).
-- Pendant les tests, tous les temps sont publiés tout de suite (plus d'attente de validation).
--
-- INTERRUPTEUR UNIQUE côté base : public.proof_required().
-- AU LANCEMENT, coller dans l'éditeur SQL de Supabase :
--   create or replace function public.proof_required() returns boolean language sql immutable as $$ select true $$;
-- et remettre PROOF_REQUIRED = true dans src/lib/rules.ts.

create or replace function public.proof_required() returns boolean
language sql immutable as $$ select false $$;

create or replace function public.submit_time(p_course text, p_time_ms int, p_proof_path text, p_video_url text) returns json
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  v_rank int;
  v_status text;
  v_id bigint;
begin
  if uid is null then raise exception 'not_logged_in'; end if;
  if not exists (select 1 from public.profiles where id = uid) then raise exception 'no_profile'; end if;
  if exists (select 1 from public.profiles where id = uid and is_banned) then raise exception 'banned'; end if;
  if not exists (select 1 from public.courses where id = p_course) then raise exception 'unknown_course'; end if;
  if (select count(*) from public.times where player_id = uid and created_at > now() - interval '1 day') >= 40 then
    raise exception 'too_many';
  end if;
  if p_proof_path is not null and p_proof_path not like uid::text || '/%' then raise exception 'bad_proof'; end if;
  if exists (select 1 from public.best_times where player_id = uid and course_id = p_course and time_ms <= p_time_ms) then
    raise exception 'not_a_pb';
  end if;

  v_rank := public.preview_rank(p_course, p_time_ms);
  if v_rank <= 10 and public.proof_required() then
    if p_proof_path is null then raise exception 'proof_required'; end if;
    v_status := 'pending';
  else
    v_status := 'approved';
  end if;

  insert into public.times (player_id, course_id, time_ms, proof_path, video_url, status)
  values (uid, p_course, p_time_ms, p_proof_path, nullif(p_video_url, ''), v_status)
  returning id into v_id;

  if v_status = 'approved' then perform public.recompute_all(); end if;
  return json_build_object('id', v_id, 'status', v_status, 'rank', v_rank);
end $$;
