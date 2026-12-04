-- REMISE À ZÉRO POUR L'OUVERTURE OFFICIELLE (fin de la semaine de test).
-- À lancer UNE seule fois, avec l'accord de Nicolas le jour J. Rien ne peut être récupéré ensuite.
-- Garde : les comptes (pseudo, code ami, liens, avatar, droits du staff), les circuits et les bannières.
-- Efface : temps et photos enregistrés, pièces (visites, achats, exploits payés), secrets, titre porté, exploits sur la bannière.
-- Les retours des testeurs sont gardés pour être lus après l'ouverture.

begin;
delete from public.claimed_successes;
delete from public.owned_titles;
delete from public.owned_banners;
delete from public.daily_visits;
delete from public.player_events;
delete from public.player_badges;
delete from public.times;
update public.profiles set banner_id = 'classique', title_id = null, showcase = '{}', score = 0, level_xp = 0, peak_xp = 0;
select public.recompute_all(); -- remet les scores à zéro
commit;

-- Ensuite : effacer les photos du dossier « proofs » dans Supabase (Storage), puis passer TEST_PHASE à false
-- dans src/lib/config.ts et remettre le site en ligne.
