-- Bannières CÉLESTES (Nicolas, 2026-12-06) : nouvelle rareté au-dessus de Mythique,
-- la famille « Gloire » (Gloire d'or, Gloire céleste, Gloire blanche).
-- 5 000 jetons, et il faut un temps sur les 48 circuits pour pouvoir l'acheter.
alter table public.banners drop constraint if exists banners_rarity_check;
alter table public.banners add constraint banners_rarity_check
  check (rarity in ('commun', 'rare', 'epique', 'legendaire', 'mythique', 'celeste'));

insert into public.banners (id, rarity, price, min_courses) values
  ('gloire-or', 'celeste', 5000, 48),
  ('gloire-celeste', 'celeste', 5000, 48),
  ('gloire-blanche', 'celeste', 5000, 48)
on conflict (id) do update set rarity = excluded.rarity, price = excluded.price, min_courses = excluded.min_courses;
