-- Pseudo : 16 caractères maximum au lieu de 20 (Nicolas, 2026-12-05), pour que tout tienne proprement sur téléphone.
-- Aucun pseudo existant ne dépasse 16 caractères (vérifié le 2026-12-05).
alter table public.profiles drop constraint if exists profiles_pseudo_check;
alter table public.profiles add constraint profiles_pseudo_check
  check (char_length(pseudo) between 2 and 16 and pseudo ~ '^[[:alnum:]_ .-]+$');
