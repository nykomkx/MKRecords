-- Bannières célestes : 3 000 jetons au lieu de 5 000 (Nicolas, 2026-12-06).
update public.banners set price = 3000 where rarity = 'celeste';
